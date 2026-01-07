
import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import type { Sensor } from '../types';
import { 
    ArrowLeftIcon, MapIcon, SproutIcon, TractorIcon, PlusIcon, 
    XMarkIcon, CheckCircleIcon, ThermometerIcon, WaterIcon, ChipIcon, SparklesIcon
} from '../components/icons';
import { GoogleGenAI } from '@google/genai';

const AddZoneModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    sensors: Sensor[];
    onConfirm: (sensorId: string, locationName: string) => void;
}> = ({ isOpen, onClose, sensors, onConfirm }) => {
    const { t } = useI18n();
    const [selectedSensorId, setSelectedSensorId] = useState<string>('');
    const [locationName, setLocationName] = useState('');

    if (!isOpen) return null;

    const availableSensors = sensors.filter(s => !s.linked);

    const handleSubmit = () => {
        if (selectedSensorId && locationName) {
            onConfirm(selectedSensorId, locationName);
            onClose();
            setSelectedSensorId('');
            setLocationName('');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-[2rem] shadow-2xl w-full max-w-md p-8 relative animate-modal-fade-in border border-white/20">
                 <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <XMarkIcon className="w-6 h-6 text-gray-500 dark:text-gray-400"/>
                </button>
                
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t('landDetail.addZone')}</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-6">{t('landDetail.selectSensorSubtitle')}</p>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{t('landDetail.zoneName')}</label>
                        <input 
                            type="text" 
                            value={locationName} 
                            onChange={(e) => setLocationName(e.target.value)}
                            placeholder={t('landDetail.zoneNamePlaceholder')}
                            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-agrix-green/50 outline-none dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{t('landDetail.selectSensorTitle')}</label>
                        <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                            {availableSensors.length > 0 ? availableSensors.map(sensor => (
                                <div 
                                    key={sensor.id}
                                    onClick={() => setSelectedSensorId(sensor.id)}
                                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border-2 transition-all ${selectedSensorId === sensor.id ? 'bg-agrix-green/10 border-agrix-green' : 'border-gray-100 dark:border-gray-700'}`}
                                >
                                    <div>
                                        <p className="font-bold text-gray-800 dark:text-gray-200">{sensor.name}</p>
                                        <p className="text-xs font-mono text-gray-400">{sensor.channel}</p>
                                    </div>
                                    {selectedSensorId === sensor.id && <CheckCircleIcon className="w-5 h-5 text-agrix-green" />}
                                </div>
                            )) : (
                                <p className="text-sm text-gray-500 italic p-4 text-center border-2 border-dashed rounded-xl">{t('addPlant.noAvailableSensors')}</p>
                            )}
                        </div>
                    </div>

                    <button 
                        onClick={handleSubmit} 
                        disabled={!selectedSensorId || !locationName}
                        className="w-full mt-4 py-3 bg-agrix-green text-white rounded-xl font-bold hover:bg-agrix-green-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {t('landDetail.assignSensor')}
                    </button>
                </div>
            </div>
        </div>
    );
};

const LandDetailScreen: React.FC = () => {
    const { navigate, pageState, lands, sensors, updateLand, updateSensor } = useAppContext();
    const { t } = useI18n();
    const landId = pageState?.id;

    const land = useMemo(() => lands.find(l => l.id === landId), [lands, landId]);
    const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    if (!land) {
        return <div className="p-10 text-center">Land not found</div>;
    }

    // Get linked sensors
    const landSensors = useMemo(() => {
        if (!land.sensorIds) return [];
        return sensors.filter(s => land.sensorIds!.includes(s.id));
    }, [sensors, land.sensorIds]);

    // Calculate Averages
    const averages = useMemo(() => {
        if (landSensors.length === 0) return { moisture: 0, temp: 0 };
        const totalMoisture = landSensors.reduce((acc, s) => acc + s.soilMoisture, 0);
        const totalTemp = landSensors.reduce((acc, s) => acc + s.soilTemp, 0);
        return {
            moisture: Math.round(totalMoisture / landSensors.length),
            temp: Math.round((totalTemp / landSensors.length) * 10) / 10
        };
    }, [landSensors]);

    const handleAddZone = (sensorId: string, locationName: string) => {
        // 1. Update Land with new sensor ID and location map
        const updatedLand = { ...land };
        updatedLand.sensorIds = [...(updatedLand.sensorIds || []), sensorId];
        updatedLand.sensorLocations = { ...(updatedLand.sensorLocations || {}), [sensorId]: locationName };
        updateLand(updatedLand);

        // 2. Update Sensor status to linked
        const sensorToLink = sensors.find(s => s.id === sensorId);
        if (sensorToLink) {
            updateSensor({ ...sensorToLink, linked: true });
        }
    };

    // FIX: Update to 'gemini-3-flash-preview' for advanced field analysis task
    const handleGenerateAnalysis = async () => {
        setIsAnalyzing(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `
                Act as an expert agronomist specializing in precision agriculture and water conservation.
                Analyze the following agricultural field data to provide a **precise irrigation strategy**.

                **Field Context:**
                - Crops: ${land.crops.join(', ')}
                - Soil Type: ${land.soilType}
                - Surface Area: ${land.surfaceArea} ${land.unit}
                - Strategy: ${land.cropStrategy}
                
                **Current Data:**
                - Average Soil Moisture: ${averages.moisture}%
                - Average Soil Temperature: ${averages.temp}°C
                - Active Monitoring Zones: ${landSensors.length}

                **Task:**
                Provide a short, 3-point report:
                1. **Precision Irrigation Order:** Calculate exactly how much water is needed based on the Soil Type's retention capacity and current moisture. Be specific (e.g., "Irrigate 15mm/hectare" or "Hold irrigation for 3 days").
                2. **Soil Health Status:** Brief comment on conditions for ${land.soilType} soil.
                3. **Crop Alert:** Any risks based on current temp/moisture (e.g., fungal risk if too wet).
            `;
            
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
            });
            
            setAiAnalysis(response.text);
        } catch (error) {
            console.error("Analysis failed", error);
            setAiAnalysis("Could not generate analysis at this time.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="bg-slate-50 dark:bg-gray-900 min-h-screen flex flex-col font-sans">
             <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md p-4 flex items-center justify-between sticky top-0 z-20 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <ArrowLeftIcon className="w-6 h-6 text-gray-800 dark:text-white" />
                    </button>
                    <div>
                        <h1 className="text-xl font-extrabold text-gray-900 dark:text-white leading-none">{land.name}</h1>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">{land.surfaceArea} {land.unit} • {land.cropStrategy}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                     <button onClick={handleGenerateAnalysis} disabled={isAnalyzing} className="p-2 bg-gradient-to-tr from-amber-400 to-orange-500 text-white rounded-xl shadow-lg shadow-orange-500/30 hover:scale-105 active:scale-95 transition-all">
                        {isAnalyzing ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <SparklesIcon className="w-6 h-6"/>}
                    </button>
                    <button onClick={() => setIsZoneModalOpen(true)} className="p-2 bg-agrix-green text-white rounded-xl shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 transition-colors">
                        <PlusIcon className="w-6 h-6"/>
                    </button>
                </div>
            </header>

            <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
                
                {/* Hero Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center text-center">
                        <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-2xl flex items-center justify-center mb-3">
                            <WaterIcon className="w-6 h-6"/>
                        </div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-wide">{t('landDetail.avgMoisture')}</p>
                        <p className="text-3xl font-black text-gray-900 dark:text-white mt-1">{averages.moisture}<span className="text-lg text-gray-400">%</span></p>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center text-center">
                        <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/20 text-orange-500 rounded-2xl flex items-center justify-center mb-3">
                            <ThermometerIcon className="w-6 h-6"/>
                        </div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-wide">{t('landDetail.avgTemp')}</p>
                        <p className="text-3xl font-black text-gray-900 dark:text-white mt-1">{averages.temp}<span className="text-lg text-gray-400">°C</span></p>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center text-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-agrix-green/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                        <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 text-agrix-green rounded-2xl flex items-center justify-center mb-3 relative z-10">
                            <ChipIcon className="w-6 h-6"/>
                        </div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-wide relative z-10">{t('landDetail.activeSensors')}</p>
                        <p className="text-3xl font-black text-gray-900 dark:text-white mt-1 relative z-10">{landSensors.length}</p>
                    </div>
                </div>

                {/* AI Analysis Result */}
                {aiAnalysis && (
                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 p-8 rounded-[2rem] border border-indigo-100 dark:border-indigo-800/30 shadow-sm animate-slide-up">
                        <div className="flex items-center gap-3 mb-4">
                            <SparklesIcon className="w-6 h-6 text-indigo-500"/>
                            <h2 className="text-lg font-bold text-indigo-900 dark:text-indigo-100">{t('landDetail.aiAnalysis')}</h2>
                        </div>
                        <div className="prose prose-sm dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
                            {aiAnalysis.split('\n').map((line, i) => <p key={i}>{line}</p>)}
                        </div>
                    </div>
                )}

                {/* Zoned Monitoring */}
                <div>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('landDetail.zonedMonitoring')}</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('landDetail.zonedSubtitle')}</p>
                        </div>
                    </div>
                    
                    {landSensors.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {landSensors.map(sensor => (
                                <div key={sensor.id} className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-lg transition-all group">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                                <MapIcon className="w-5 h-5 text-gray-500 dark:text-gray-300"/>
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-900 dark:text-white leading-tight">
                                                    {land.sensorLocations?.[sensor.id] || t('common.unnamed')}
                                                </h3>
                                                <p className="text-xs font-mono text-gray-400 mt-0.5">{sensor.name}</p>
                                            </div>
                                        </div>
                                        <span className="w-2.5 h-2.5 rounded-full bg-agrix-green shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        <div className="bg-blue-50 dark:bg-blue-900/10 p-3 rounded-xl">
                                            <p className="text-xs font-bold text-blue-400 uppercase">{t('plantDetail.soilMoisture')}</p>
                                            <p className="text-lg font-black text-gray-800 dark:text-white">{sensor.soilMoisture}%</p>
                                        </div>
                                        <div className="bg-orange-50 dark:bg-orange-900/10 p-3 rounded-xl">
                                            <p className="text-xs font-bold text-orange-400 uppercase">{t('plantDetail.soilTemp')}</p>
                                            <p className="text-lg font-black text-gray-800 dark:text-white">{sensor.soilTemp}°</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                             {/* Add Zone Card */}
                            <button 
                                onClick={() => setIsZoneModalOpen(true)}
                                className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] p-6 flex flex-col items-center justify-center text-gray-400 hover:border-agrix-green hover:text-agrix-green hover:bg-agrix-green/5 transition-all group min-h-[180px]"
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-gray-800 group-hover:bg-agrix-green/20 flex items-center justify-center mb-3 transition-colors">
                                    <PlusIcon className="w-6 h-6"/>
                                </div>
                                <p className="font-bold">{t('landDetail.addZone')}</p>
                            </button>
                        </div>
                    ) : (
                        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-700">
                             <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                                <TractorIcon className="w-8 h-8 text-gray-400"/>
                             </div>
                             <p className="text-gray-500 dark:text-gray-400 font-medium mb-6">{t('landDetail.noZones')}</p>
                             <button onClick={() => setIsZoneModalOpen(true)} className="px-8 py-3 bg-agrix-green text-white rounded-xl font-bold shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 transition-colors">
                                {t('landDetail.addZone')}
                             </button>
                        </div>
                    )}
                </div>

                {/* Additional Info / Crops List */}
                <div className="bg-white dark:bg-gray-800 p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 rounded-xl">
                            <SproutIcon className="w-6 h-6"/>
                        </div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('landDetail.landCrops')}</h2>
                     </div>
                     <div className="flex flex-wrap gap-3">
                         {land.crops.map((crop, idx) => (
                             <span key={idx} className="px-4 py-2 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-bold border border-gray-200 dark:border-gray-600 shadow-sm">
                                 {crop}
                             </span>
                         ))}
                     </div>
                </div>

            </main>

            <AddZoneModal 
                isOpen={isZoneModalOpen}
                onClose={() => setIsZoneModalOpen(false)}
                sensors={sensors}
                onConfirm={handleAddZone}
            />
        </div>
    );
};

export default LandDetailScreen;
