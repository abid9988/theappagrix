import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import type { Plant, Sensor, WeatherInfo, Diagnosis } from '../types';
import { ArrowLeftIcon, CheckCircleIcon, ThermometerIcon, WaterIcon, XMarkIcon, UploadIcon, PlusIcon, SparklesIcon, CameraIcon, SpeakerWaveIcon, RotateCwIcon } from '../components/icons';
import { getCareRecommendations, diagnosePlantIssue, generatePlantCareAudio, compressImage } from '../services/geminiService';
import { getWeatherInfo } from '../services/weatherService';
import * as db from '../services/dbService';

const ReusableSensorSelectionModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    sensors: Sensor[];
    onSelect: (sensorId: string) => void;
    currentSensorId: string | null;
}> = ({ isOpen, onClose, sensors, onSelect, currentSensorId }) => {
    const { t } = useI18n();
    const [selectedId, setSelectedId] = useState<string | null>(currentSensorId);

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (selectedId) {
            onSelect(selectedId);
        }
        onClose();
    }
    
    const availableSensors = sensors.filter(s => !s.linked || s.id === currentSensorId);

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4" aria-modal="true">
            <div className="bg-white dark:bg-gray-800 rounded-[2rem] shadow-2xl w-full max-w-md p-8 relative animate-modal-fade-in border border-white/20">
                <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <XMarkIcon className="w-6 h-6 text-gray-500 dark:text-gray-400"/>
                </button>
                <div className="mb-6">
                    <div className="w-12 h-12 bg-agrix-green/10 rounded-2xl flex items-center justify-center mb-4">
                        <PlusIcon className="w-6 h-6 text-agrix-green"/>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t('addPlant.selectSensorTitle')}</h2>
                    <p className="text-gray-500 dark:text-gray-400">{t('addPlant.selectSensorSubtitle')}</p>
                </div>
                
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 mb-8 custom-scrollbar">
                    {availableSensors.length > 0 ? availableSensors.map(sensor => (
                        <div 
                            key={sensor.id}
                            onClick={() => setSelectedId(sensor.id)}
                            className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border-2 ${selectedId === sensor.id ? 'bg-agrix-green/5 border-agrix-green shadow-sm' : 'border-gray-100 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}
                        >
                            <div className="dark:text-white">
                                <p className="font-bold text-gray-900 dark:text-white">{sensor.name}</p>
                                <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-wide bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-md inline-block">{sensor.channel}</p>
                            </div>
                            {selectedId === sensor.id && (
                                <div className="w-6 h-6 bg-agrix-green rounded-full flex items-center justify-center text-white">
                                    <CheckCircleIcon className="w-4 h-4" />
                                </div>
                            )}
                        </div>
                    )) : (
                        <p className="text-center text-gray-500 dark:text-gray-400 py-8 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">{t('addPlant.noAvailableSensors')}</p>
                    )}
                </div>

                <div className="flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-3 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors">{t('common.cancel')}</button>
                    <button onClick={handleConfirm} disabled={!selectedId} className="px-8 py-3 bg-agrix-green text-white rounded-xl font-bold hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/30 transition-all">
                        {t('addPlant.connectButton')}
                    </button>
                </div>
            </div>
        </div>
    );
}


const PlantDetailScreen: React.FC = () => {
    const { navigate, pageState, plants, sensors, updatePlant, updateSensor, currentUser } = useAppContext();
    const { t, language } = useI18n();
    const plantId = pageState?.id;

    const plant = useMemo(() => plants.find(p => p.id === plantId), [plants, plantId]);
    const sensor = useMemo(() => sensors.find(s => s.id === plant?.sensorId), [sensors, plant]);

    const [recommendations, setRecommendations] = useState<string[]>([]);
    const [isLoadingTips, setIsLoadingTips] = useState(false);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
    const [feedback, setFeedback] = useState<'none' | 'watering' | 'fertilizing'>('none');
    
    const [isDiagnoseModalOpen, setIsDiagnoseModalOpen] = useState(false);
    const [isDiagnosing, setIsDiagnosing] = useState(false);
    const [diagnosisResult, setDiagnosisResult] = useState<{ issue: string; recommendations: string[] } | null>(null);
    const [diagnosisImage, setDiagnosisImage] = useState<string | null>(null);
    const [isSaved, setIsSaved] = useState(false);

    const [isSensorModalOpen, setIsSensorModalOpen] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    
    // Check if we should open diagnosis modal from navigation action
    useEffect(() => {
        if (pageState?.action === 'diagnose') {
            setIsDiagnoseModalOpen(true);
        }
    }, [pageState]);

    const fetchTips = async (forceUpdate = false) => {
        if (!plant) return;

        // Use cached tips if available and not forced
        if (!forceUpdate && plant.careTips && plant.careTips.length > 0) {
            setRecommendations(plant.careTips);
            return;
        }

        const sensorDataForApi = sensor ? {
            soilMoisture: Math.round(sensor.soilMoisture),
            soilTemp: Math.round(sensor.soilTemp),
        } : null;

        setIsLoadingTips(true);
        try {
            let weatherInfo: WeatherInfo | null = null;
                try {
                const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                    if (!navigator.geolocation) return reject(new Error("Geolocation not supported"));
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
                });
                weatherInfo = await getWeatherInfo(position.coords.latitude, position.coords.longitude);
            } catch (geoError) {
                console.warn("Geolocation failed, using default.", geoError);
                weatherInfo = await getWeatherInfo(34.0522, -118.2437);
            }
            
            // Pass the entire plant object to the service to access soilType
            const tips = await getCareRecommendations(plant, sensorDataForApi, weatherInfo?.weatherData ?? null, language);
            setRecommendations(tips);
            
            updatePlant({ 
                ...plant, 
                careTips: tips, 
                lastCareTipsUpdate: new Date().toISOString() 
            });

        } catch (error) {
            console.error("Failed to get care recommendations:", error);
            if (!plant.careTips) {
                setRecommendations([t('plantDetail.errorGeneratingTips')]);
            }
        } finally {
            setIsLoadingTips(false);
        }
    };

    useEffect(() => {
        fetchTips(false);
    }, [plant?.id, language]);


    const handlePlayTips = async () => {
        if (isPlayingAudio) {
            if (currentAudioSourceRef.current) {
                try {
                    currentAudioSourceRef.current.stop();
                } catch (e) {
                }
                currentAudioSourceRef.current = null;
            }
            setIsPlayingAudio(false);
            return;
        }

        if (recommendations.length === 0) return;

        setIsGeneratingAudio(true);
        try {
            const textToSpeak = recommendations.join(". ");
            const audioData = await generatePlantCareAudio(textToSpeak);
            setIsGeneratingAudio(false);
            
            if (audioData) {
                const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
                if (!audioContextRef.current) {
                    audioContextRef.current = new AudioContext({ sampleRate: 24000 });
                }
                const ctx = audioContextRef.current;
                
                if (ctx.state === 'suspended') {
                    await ctx.resume();
                }

                const dataInt16 = new Int16Array(audioData);
                const frameCount = dataInt16.length;
                const buffer = ctx.createBuffer(1, frameCount, 24000);
                const channelData = buffer.getChannelData(0);
                for (let i = 0; i < frameCount; i++) {
                    channelData[i] = dataInt16[i] / 32768.0;
                }

                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.onended = () => {
                    setIsPlayingAudio(false);
                    currentAudioSourceRef.current = null;
                };
                source.start();
                currentAudioSourceRef.current = source;
                setIsPlayingAudio(true);
            }
        } catch (e) {
            console.error("Audio playback failed", e);
            setIsGeneratingAudio(false);
            setIsPlayingAudio(false);
        }
    };


    if (!plant) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center dark:bg-gray-900">
                <p className="dark:text-white font-semibold text-lg">{t('plantDetail.notFound')}</p>
            </div>
        );
    }
    
    const handleWatering = () => {
        updatePlant({ ...plant, lastWatered: new Date().toISOString() });
        setFeedback('watering');
        setTimeout(() => setFeedback('none'), 2000);
    };

    const handleFertilizing = () => {
        updatePlant({ ...plant, lastFertilized: new Date().toISOString() });
        setFeedback('fertilizing');
        setTimeout(() => setFeedback('none'), 2000);
    };

    const handleDiagnoseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const base64 = event.target?.result as string;
                if (base64) {
                    // Compress image before setting state
                    const compressedBase64 = await compressImage(base64);
                    setDiagnosisImage(compressedBase64);
                    
                    setIsDiagnosing(true);
                    setDiagnosisResult(null);
                    setIsSaved(false);
                    
                    const result = await diagnosePlantIssue(compressedBase64, language);
                    setDiagnosisResult(result);
                    setIsDiagnosing(false);
                }
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    const handleSaveDiagnosis = async () => {
        if (!diagnosisResult || !diagnosisImage || !currentUser) return;
        
        try {
            const newRecord: Diagnosis = {
                id: `D${Date.now()}`,
                userId: currentUser.id,
                date: new Date().toISOString(),
                imageBase64: diagnosisImage,
                issue: diagnosisResult.issue,
                recommendations: diagnosisResult.recommendations
            };
            await db.add('diagnoses', newRecord);
            setIsSaved(true);
        } catch (e) {
            console.error("Failed to save diagnosis", e);
        }
    };
    
    const handleSensorSelect = (newSensorId: string) => {
        if (plant.sensorId) {
            const oldSensor = sensors.find(s => s.id === plant.sensorId);
            if (oldSensor) updateSensor({ ...oldSensor, linked: false });
        }
        const newSensor = sensors.find(s => s.id === newSensorId);
        if (newSensor) updateSensor({ ...newSensor, linked: true });
        updatePlant({ ...plant, sensorId: newSensorId });
        setIsSensorModalOpen(false);
    };
    
    const formatDate = (dateString?: string) => {
        if (!dateString) return t('common.notAvailable');
        return new Date(dateString).toLocaleDateString(language, { month: 'long', day: 'numeric' });
    }

    return (
        <div className="bg-slate-50 dark:bg-gray-900 min-h-screen flex flex-col font-sans">
            {/* Immersive Hero Section */}
            <div className="relative h-[45vh] lg:h-[50vh] w-full shrink-0 overflow-hidden">
                <img src={plant.imageUrls[0]} alt={plant.name} className="w-full h-full object-cover animate-fade-in-out scale-105"/>
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent"></div>
                
                {/* Navigation */}
                <header className="absolute top-0 left-0 right-0 z-10 p-6 flex justify-between items-start">
                    <button onClick={() => navigate('dashboard')} className="p-3.5 rounded-full bg-white/10 text-white backdrop-blur-md hover:bg-white/20 transition-all border border-white/10 shadow-lg">
                        <ArrowLeftIcon className="w-6 h-6" />
                    </button>
                    <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest backdrop-blur-md border border-white/20 shadow-lg ${
                        plant.health === 'Good' ? 'bg-green-500/80 text-white' : 
                        plant.health === 'Needs Attention' ? 'bg-amber-500/80 text-white' : 
                        'bg-red-500/80 text-white'
                    }`}>
                        {t(`common.${plant.health.toLowerCase().replace(' ', '')}`)}
                    </span>
                </header>

                {/* Plant Title Overlay */}
                <div className="absolute bottom-16 left-6 right-6">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-2 leading-tight drop-shadow-md tracking-tight">{plant.name}</h1>
                    <p className="text-lg md:text-xl text-gray-200 font-medium tracking-wide opacity-90">{plant.species}</p>
                </div>
            </div>

            {/* Content Sheet - Overlapping the Hero */}
            <main className="-mt-10 rounded-t-[2.5rem] bg-slate-50 dark:bg-gray-900 flex-1 relative z-10 px-6 py-10 overflow-visible pb-32 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Left Column (Main Info) */}
                    <div className="lg:col-span-2 space-y-8">
                        
                        {/* AI Care Tips Card - Magical Look */}
                        <div className="group relative bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 p-8 rounded-[2rem] shadow-glow border border-amber-100 dark:border-amber-800/30 overflow-hidden">
                             {/* Decorative Elements */}
                            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-yellow-400/20 to-orange-500/20 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:scale-125 transition-transform duration-1000"></div>
                            <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-400/10 rounded-full blur-3xl -ml-10 -mb-10 pointer-events-none"></div>

                            <div className="flex items-center justify-between mb-6 relative z-10">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-gradient-to-tr from-yellow-400 to-orange-500 text-white rounded-2xl shadow-lg shadow-orange-500/30 animate-float">
                                        <SparklesIcon className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">{t('plantDetail.aiCare')}</h2>
                                        <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide opacity-80">Powered by Gemini AI</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                     <button 
                                        onClick={handlePlayTips}
                                        disabled={isLoadingTips || isGeneratingAudio || recommendations.length === 0}
                                        className={`p-3 rounded-full transition-all border border-amber-200 dark:border-amber-800/50 ${isPlayingAudio ? 'bg-agrix-green text-white shadow-lg shadow-emerald-500/40 scale-110' : 'bg-white/60 dark:bg-black/20 text-gray-700 hover:bg-white dark:hover:bg-gray-800 dark:text-gray-300'}`}
                                    >
                                        {isGeneratingAudio ? (
                                            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <SpeakerWaveIcon className={`w-5 h-5 ${isPlayingAudio ? 'animate-pulse' : ''}`} />
                                        )}
                                    </button>
                                    <button 
                                        onClick={() => fetchTips(true)}
                                        disabled={isLoadingTips}
                                        className="p-3 rounded-full bg-white/60 dark:bg-black/20 text-gray-700 hover:bg-white dark:hover:bg-gray-800 dark:text-gray-300 border border-amber-200 dark:border-amber-800/50"
                                    >
                                        <RotateCwIcon className={`w-5 h-5 ${isLoadingTips ? 'animate-spin' : ''}`} />
                                    </button>
                                </div>
                            </div>
                            
                            {isLoadingTips && recommendations.length === 0 ? (
                                <div className="space-y-4 animate-pulse p-2">
                                    <div className="h-4 bg-amber-200/50 dark:bg-amber-900/30 rounded w-3/4"></div>
                                    <div className="h-4 bg-amber-200/50 dark:bg-amber-900/30 rounded w-full"></div>
                                    <div className="h-4 bg-amber-200/50 dark:bg-amber-900/30 rounded w-5/6"></div>
                                </div>
                            ) : (
                                <ul className="space-y-4 text-gray-800 dark:text-gray-200 relative z-10">
                                    {recommendations.map((tip, i) => (
                                        <li key={i} className="flex items-start gap-4 bg-white/60 dark:bg-black/20 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/20 backdrop-blur-sm transition-transform hover:scale-[1.01]">
                                            <span className="flex-shrink-0 w-2 h-2 mt-2.5 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.6)]"></span>
                                            <span className="text-sm font-medium leading-relaxed">{tip}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Reminders Grid */}
                        <div className="bg-white dark:bg-gray-800 p-8 rounded-[2rem] shadow-soft border border-gray-100 dark:border-gray-700">
                             <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                <CheckCircleIcon className="w-6 h-6 text-agrix-green"/>
                                {t('plantDetail.careReminders')}
                             </h2>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                {/* Watering Card */}
                                <div className="bg-blue-50/50 dark:bg-blue-900/10 p-6 rounded-[1.5rem] border border-blue-100 dark:border-blue-800/30 relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-blue-400/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-blue-400/20 transition-colors"></div>
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="p-3 bg-white dark:bg-blue-900 text-blue-500 rounded-2xl shadow-sm">
                                            <WaterIcon className="w-6 h-6"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 dark:text-white text-lg">{t('plantDetail.watering')}</h3>
                                            <p className="text-xs font-bold text-blue-500 uppercase tracking-wide">{t('plantDetail.remindMeEvery')} {plant.reminders?.watering.frequency} {t('common.days')}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4">
                                        {feedback === 'watering' ? (
                                            <div className="flex items-center justify-center py-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-xl animate-modal-fade-in">
                                                <CheckCircleIcon className="w-5 h-5 mr-2" />
                                                <span className="font-bold">{t('plantDetail.wateredRecorded')}</span>
                                            </div>
                                        ) : (
                                            <button onClick={handleWatering} className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex justify-center items-center gap-2">
                                                {t('plantDetail.markWatered')}
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-center text-gray-400 dark:text-gray-500 mt-3 font-bold uppercase tracking-wide">{t('plantDetail.lastWateredOn')} {feedback === 'watering' ? t('common.justNow') : formatDate(plant.lastWatered)}</p>
                                </div>

                                {/* Fertilizing Card */}
                                <div className="bg-purple-50/50 dark:bg-purple-900/10 p-6 rounded-[1.5rem] border border-purple-100 dark:border-purple-800/30 relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                                     <div className="absolute top-0 right-0 w-24 h-24 bg-purple-400/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-purple-400/20 transition-colors"></div>
                                     <div className="flex items-center gap-4 mb-4">
                                        <div className="p-3 bg-white dark:bg-purple-900 text-purple-500 rounded-2xl shadow-sm">
                                            <SparklesIcon className="w-6 h-6"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 dark:text-white text-lg">{t('plantDetail.fertilizing')}</h3>
                                            <p className="text-xs font-bold text-purple-500 uppercase tracking-wide">{t('plantDetail.remindMeEvery')} {plant.reminders?.fertilizing.frequency} {t('common.months')}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4">
                                        {feedback === 'fertilizing' ? (
                                            <div className="flex items-center justify-center py-3 bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 rounded-xl animate-modal-fade-in">
                                                <CheckCircleIcon className="w-5 h-5 mr-2" />
                                                <span className="font-bold">{t('plantDetail.fertilizedRecorded')}</span>
                                            </div>
                                        ) : (
                                            <button onClick={handleFertilizing} className="w-full py-3.5 bg-purple-500 hover:bg-purple-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-purple-500/20 transition-all active:scale-95 flex justify-center items-center gap-2">
                                                {t('plantDetail.markFertilized')}
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-center text-gray-400 dark:text-gray-500 mt-3 font-bold uppercase tracking-wide">{t('plantDetail.lastFertilizedOn')} {feedback === 'fertilizing' ? t('common.justNow') : formatDate(plant.lastFertilized)}</p>
                                </div>
                             </div>
                        </div>
                    </div>
                    
                    {/* Right Column (Health & Sensor) */}
                    <div className="space-y-8">
                        {/* Health Card */}
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-soft border border-gray-100 dark:border-gray-700">
                             <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                 <div className="w-2 h-6 bg-agrix-green rounded-full"></div>
                                 {t('plantDetail.plantHealth')}
                             </h2>
                             
                             <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl mb-6">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{t('common.status')}</span>
                                    <span className={`w-3 h-3 rounded-full ${
                                        plant.health === 'Good' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.6)]' : 
                                        plant.health === 'Needs Attention' ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.6)]' : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)]'
                                    }`}></span>
                                </div>
                                <p className={`text-2xl font-black ${
                                    plant.health === 'Good' ? 'text-green-600 dark:text-green-400' : 
                                    plant.health === 'Needs Attention' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'
                                }`}>
                                    {t(`common.${plant.health.toLowerCase().replace(' ', '')}`)}
                                </p>
                            </div>
                            
                            <button 
                                onClick={() => setIsDiagnoseModalOpen(true)}
                                className="w-full flex items-center justify-center gap-3 py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-bold hover:scale-105 transition-all shadow-xl active:scale-95"
                            >
                                <CameraIcon className="w-5 h-5" />
                                {t('plantDetail.diagnoseIssue')}
                            </button>
                        </div>

                        {/* Sensor Card */}
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-soft border border-gray-100 dark:border-gray-700">
                             <div className="flex justify-between items-center mb-6">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <div className="w-2 h-6 bg-blue-500 rounded-full"></div>
                                    {t('plantDetail.sensorData')}
                                </h2>
                                {sensor && <span className="flex h-3 w-3 relative">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                </span>}
                             </div>
                             
                             {sensor ? (
                                 <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="flex flex-col p-3 rounded-2xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/20 hover:scale-105 transition-transform duration-300">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="p-1.5 bg-white dark:bg-blue-800 rounded-lg shadow-sm text-blue-500"><WaterIcon className="w-4 h-4"/></div>
                                                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wide">{t('plantDetail.soilMoisture')}</p>
                                            </div>
                                            <p className="text-xl font-black text-gray-800 dark:text-white mt-1">{sensor.soilMoisture.toFixed(0)}<span className="text-sm font-bold text-gray-400">%</span></p>
                                        </div>
                                         <div className="flex flex-col p-3 rounded-2xl bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/20 hover:scale-105 transition-transform duration-300">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="p-1.5 bg-white dark:bg-orange-800 rounded-lg shadow-sm text-orange-500"><ThermometerIcon className="w-4 h-4"/></div>
                                                <p className="text-[10px] font-bold text-orange-400 uppercase tracking-wide">{t('plantDetail.soilTemp')}</p>
                                            </div>
                                            <p className="text-xl font-black text-gray-800 dark:text-white mt-1">{sensor.soilTemp.toFixed(1)}<span className="text-sm font-bold text-gray-400">°C</span></p>
                                        </div>
                                    </div>
                                     <button onClick={() => setIsSensorModalOpen(true)} className="w-full py-2 text-xs font-bold text-gray-400 hover:text-agrix-green transition-colors bg-gray-50 dark:bg-gray-700/50 rounded-lg">{t('plantDetail.changeSensor')}</button>
                                 </div>
                             ) : (
                                <div className="text-center py-8 px-4 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-3xl">
                                    <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                                        <PlusIcon className="w-8 h-8 text-gray-400"/>
                                    </div>
                                    <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-6">{t('plantDetail.noSensor')}</p>
                                    <button onClick={() => setIsSensorModalOpen(true)} className="w-full py-3 bg-agrix-green text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/30">
                                        {t('plantDetail.connectSensor')}
                                    </button>
                                </div>
                             )}
                        </div>
                    </div>
                </div>
            </main>
            
            {/* Diagnosis Modal */}
            {isDiagnoseModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl w-full max-w-lg relative animate-modal-fade-in border border-white/10 max-h-[90vh] flex flex-col">
                        <div className="p-8 pb-0">
                             <button onClick={() => setIsDiagnoseModalOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10">
                                 <XMarkIcon className="w-6 h-6 text-gray-500 dark:text-gray-400"/>
                             </button>
                            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3 tracking-tight">{t('plantDetail.modalDiagnoseTitle')}</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6 leading-relaxed font-medium">{t('plantDetail.modalDiagnoseSubtitle')}</p>
                        </div>
                        
                        <div className="p-8 pt-0 overflow-y-auto custom-scrollbar flex-1">
                        {!diagnosisImage ? (
                             <div onClick={() => fileInputRef.current?.click()} className="border-3 border-dashed border-gray-200 dark:border-gray-600 rounded-[2rem] p-12 text-center cursor-pointer hover:border-agrix-green hover:bg-agrix-green/5 dark:hover:bg-agrix-green/5 transition-all group">
                                 <div className="w-24 h-24 bg-agrix-green/10 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                                    <UploadIcon className="w-10 h-10 text-agrix-green"/>
                                 </div>
                                 <p className="font-bold text-xl text-gray-900 dark:text-white mb-2">{t('plantDetail.modalUpload')}</p>
                                 <p className="text-sm text-gray-400 font-semibold uppercase tracking-wider">{t('plantDetail.modalUploadHint')}</p>
                                 <input type="file" ref={fileInputRef} onChange={handleDiagnoseFileChange} accept="image/*" className="hidden" />
                             </div>
                        ) : (
                            <div>
                                <div className="rounded-3xl overflow-hidden mb-8 shadow-lg ring-4 ring-white dark:ring-gray-700">
                                    <img src={diagnosisImage} alt="Diagnosis" className="w-full max-h-72 object-cover"/>
                                </div>
                                {isDiagnosing && (
                                    <div className="text-center py-6">
                                        <div className="animate-spin rounded-full h-10 w-10 border-4 border-agrix-green border-t-transparent mx-auto mb-4"></div>
                                        <p className="font-bold text-lg text-gray-600 dark:text-gray-300 animate-pulse">{t('plantDetail.analyzing')}</p>
                                    </div>
                                )}
                                {diagnosisResult && (
                                    <div className="bg-gray-50 dark:bg-gray-700/30 p-6 rounded-3xl border border-gray-100 dark:border-gray-600">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                                                <XMarkIcon className="w-6 h-6" />
                                            </div>
                                            <h3 className="font-bold text-gray-900 dark:text-white text-xl">
                                                {diagnosisResult.issue}
                                            </h3>
                                        </div>
                                        <p className="font-bold text-xs text-gray-400 uppercase tracking-widest mb-3 pl-1">{t('plantDetail.recommendations')}</p>
                                        <ul className="space-y-3 mb-6">
                                            {diagnosisResult.recommendations.map((rec, i) => (
                                                <li key={i} className="flex items-start gap-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    <span className="w-1.5 h-1.5 mt-1.5 rounded-full bg-agrix-green shrink-0"></span>
                                                    {rec}
                                                </li>
                                            ))}
                                        </ul>
                                        
                                        <div className="flex gap-3 mt-6">
                                             <button 
                                                onClick={handleSaveDiagnosis}
                                                disabled={isSaved}
                                                className={`flex-1 py-4 border rounded-2xl text-sm font-bold transition-colors shadow-sm ${isSaved ? 'bg-green-100 text-green-700 border-green-200' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                            >
                                                {isSaved ? t('plantDetail.savedToHistory') : t('plantDetail.saveToHistory')}
                                            </button>
                                            <button 
                                                onClick={() => { setDiagnosisImage(null); setDiagnosisResult(null); setIsSaved(false); }} 
                                                className="flex-1 py-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white rounded-2xl text-sm font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
                                            >
                                                {t('plantDetail.diagnoseAnother')}
                                            </button>
                                        </div>
                                        <button onClick={() => setIsDiagnoseModalOpen(false)} className="w-full mt-3 py-3 text-sm font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors">
                                            {t('common.done')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                        </div>
                    </div>
                </div>
            )}

            <ReusableSensorSelectionModal
                isOpen={isSensorModalOpen}
                onClose={() => setIsSensorModalOpen(false)}
                sensors={sensors}
                currentSensorId={plant.sensorId}
                onSelect={handleSensorSelect}
            />
        </div>
    );
};

export default PlantDetailScreen;