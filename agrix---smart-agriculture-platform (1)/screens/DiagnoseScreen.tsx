

import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon, CameraIcon, ClockIcon, SpeakerWaveIcon, TrashIcon } from '../components/icons';
import { diagnosePlantIssue, generatePlantCareAudio, compressImage } from '../services/geminiService';
import * as db from '../services/dbService';
import type { Diagnosis } from '../types';

const DiagnoseScreen: React.FC = () => {
    const { navigate, currentUser } = useAppContext();
    const { t, language } = useI18n();
    const [isDiagnosing, setIsDiagnosing] = useState(false);
    const [diagnosisResult, setDiagnosisResult] = useState<{ issue: string; recommendations: string[] } | null>(null);
    const [imageBase64, setImageBase64] = useState<string | null>(null);
    const [historyMode, setHistoryMode] = useState(false);
    const [history, setHistory] = useState<Diagnosis[]>([]);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

    useEffect(() => {
        if (currentUser) {
            loadHistory();
        }
    }, [currentUser, historyMode]);

    const loadHistory = async () => {
        if (!currentUser) return;
        try {
            const data = await db.getAllByUser<Diagnosis>('diagnoses', currentUser.id);
            // Sort by date desc
            data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            setHistory(data);
        } catch (error) {
            console.error("Failed to load history", error);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const base64 = event.target?.result as string;
                if (base64) {
                    // Compress image before setting state or sending to API
                    const compressedBase64 = await compressImage(base64);
                    setImageBase64(compressedBase64);
                    
                    setIsDiagnosing(true);
                    setDiagnosisResult(null);
                    setHistoryMode(false);
                    
                    try {
                        const result = await diagnosePlantIssue(compressedBase64, language);
                        setDiagnosisResult(result);
                        
                        // Auto-save to history using the compressed image
                        if (currentUser && result.issue !== 'Diagnosis Failed') {
                            const newRecord: Diagnosis = {
                                id: `D${Date.now()}`,
                                userId: currentUser.id,
                                date: new Date().toISOString(),
                                imageBase64: compressedBase64,
                                issue: result.issue,
                                recommendations: result.recommendations
                            };
                            await db.add('diagnoses', newRecord);
                            loadHistory(); // Refresh background list
                        }
                    } catch (e) {
                        console.error(e);
                    } finally {
                        setIsDiagnosing(false);
                    }
                }
            };
            reader.readAsDataURL(e.target.files[0]);
            e.target.value = ''; // Reset file input
        }
    };

    const handlePlayAudio = async (text: string) => {
        if (isPlayingAudio) {
            if (currentAudioSourceRef.current) {
                try { currentAudioSourceRef.current.stop(); } catch(e) {}
                currentAudioSourceRef.current = null;
            }
            setIsPlayingAudio(false);
            return;
        }

        setIsPlayingAudio(true);
        try {
            const audioData = await generatePlantCareAudio(text);
            if (audioData) {
                const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
                if (!audioContextRef.current) {
                    audioContextRef.current = new AudioContext({ sampleRate: 24000 });
                }
                const ctx = audioContextRef.current;
                if (ctx.state === 'suspended') await ctx.resume();

                // Decode raw PCM data (16-bit little endian)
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
            } else {
                setIsPlayingAudio(false);
            }
        } catch (e) {
            console.error("Audio playback failed", e);
            setIsPlayingAudio(false);
        }
    };

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this record?')) {
            await db.deleteItem('diagnoses', id);
            loadHistory();
            if (history.length <= 1) {
                // If we deleted the last item and were viewing it, go back to reset
                handleReset();
            }
        }
    }

    const handleSelectHistoryItem = (item: Diagnosis) => {
        setImageBase64(item.imageBase64);
        setDiagnosisResult({ issue: item.issue, recommendations: item.recommendations });
        setHistoryMode(false);
    };

    const handleReset = () => {
        setImageBase64(null);
        setDiagnosisResult(null);
        setIsPlayingAudio(false);
        if(currentAudioSourceRef.current) {
            try { currentAudioSourceRef.current.stop(); } catch(e) {}
        }
    };

    const formatDate = (isoString: string) => {
        return new Date(isoString).toLocaleDateString(language, {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    }

    return (
        <div className="bg-agrix-gray-100 dark:bg-agrix-gray-900 min-h-screen">
            <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                        <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-white" />
                    </button>
                    <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-white">{t('diagnose.title')}</h1>
                </div>
                <button 
                    onClick={() => {
                        setHistoryMode(!historyMode);
                        handleReset();
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${historyMode ? 'bg-agrix-green text-white' : 'bg-white text-agrix-gray-600 border border-agrix-gray-300 hover:bg-agrix-gray-100 dark:bg-agrix-gray-700 dark:text-agrix-gray-200 dark:border-agrix-gray-600'}`}
                >
                    <ClockIcon className="w-5 h-5" />
                    {historyMode ? t('diagnose.diagnoseAnother') : t('diagnose.viewHistory')}
                </button>
            </header>

            <main className="p-6 max-w-2xl mx-auto pb-24">
                {historyMode ? (
                    <div className="space-y-4">
                        <h2 className="text-lg font-bold text-agrix-gray-800 dark:text-white mb-4">{t('diagnose.history')}</h2>
                        {history.length === 0 ? (
                            <p className="text-center text-agrix-gray-500 dark:text-agrix-gray-400 py-10">{t('diagnose.noHistory')}</p>
                        ) : (
                            history.map(item => (
                                <div 
                                    key={item.id} 
                                    onClick={() => handleSelectHistoryItem(item)}
                                    className="bg-white dark:bg-agrix-gray-800 rounded-xl p-4 flex items-center gap-4 shadow-sm hover:shadow-md cursor-pointer transition-shadow"
                                >
                                    <img src={item.imageBase64} alt="Diagnosis thumbnail" className="w-16 h-16 rounded-lg object-cover bg-gray-200" />
                                    <div className="flex-1">
                                        <p className="font-bold text-agrix-gray-900 dark:text-white truncate">{item.issue}</p>
                                        <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400">{formatDate(item.date)}</p>
                                    </div>
                                    <button 
                                        onClick={(e) => handleDelete(e, item.id)}
                                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                        title={t('diagnose.delete')}
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-agrix-gray-800 rounded-2xl shadow-sm p-8">
                        {!imageBase64 ? (
                            <>
                                <h2 className="text-2xl font-bold text-center text-agrix-gray-900 dark:text-white">{t('diagnose.title')}</h2>
                                <p className="text-agrix-gray-500 dark:text-agrix-gray-400 mt-2 text-center mb-6">{t('diagnose.subtitle')}</p>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-agrix-gray-300 rounded-xl p-10 text-center cursor-pointer hover:border-agrix-green hover:bg-agrix-green-light dark:hover:bg-agrix-green/10 transition-colors"
                                >
                                    <CameraIcon className="w-16 h-16 text-agrix-gray-400 mx-auto" />
                                    <p className="mt-4 font-semibold text-agrix-gray-700 dark:text-agrix-gray-300">{t('diagnose.modalUpload')}</p>
                                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mt-1">{t('diagnose.modalUploadHint')}</p>
                                    <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                                </div>
                            </>
                        ) : (
                            <div>
                                <div className="mb-6">
                                    <img src={imageBase64} alt="Plant for diagnosis" className="rounded-xl max-h-80 mx-auto" />
                                </div>

                                {isDiagnosing && (
                                    <div className="text-center py-8">
                                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-agrix-blue mx-auto"></div>
                                        <p className="text-md mt-4 text-agrix-gray-600 dark:text-agrix-gray-300">{t('diagnose.analyzing')}</p>
                                    </div>
                                )}

                                {diagnosisResult && (
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                             <h3 className="text-lg font-bold text-agrix-blue text-left rtl:text-right">{t('diagnose.issueFound')} {diagnosisResult.issue}</h3>
                                             <button 
                                                onClick={() => handlePlayAudio(`${diagnosisResult.issue}. ${diagnosisResult.recommendations.join('. ')}`)}
                                                className={`p-2 rounded-full transition-colors ${isPlayingAudio ? 'bg-agrix-green text-white' : 'bg-agrix-gray-100 text-agrix-gray-600 hover:bg-agrix-gray-200 dark:bg-agrix-gray-700 dark:text-agrix-gray-300'}`}
                                                title="Read Aloud"
                                            >
                                                <SpeakerWaveIcon className={`w-5 h-5 ${isPlayingAudio ? 'animate-pulse' : ''}`} />
                                            </button>
                                        </div>
                                       
                                        <p className="font-semibold mt-4 mb-2 dark:text-white text-left rtl:text-right">{t('diagnose.recommendations')}</p>
                                        <ul className="list-disc list-inside space-y-2 text-agrix-gray-700 dark:text-agrix-gray-300 text-left rtl:text-right mb-6">
                                            {diagnosisResult.recommendations.map((rec, index) => (
                                                <li key={index}>{rec}</li>
                                            ))}
                                        </ul>
                                        
                                        {!historyMode && diagnosisResult && (
                                             <p className="text-xs text-center text-agrix-green mt-6 font-semibold flex items-center justify-center gap-1">
                                                <ClockIcon className="w-4 h-4" /> {t('diagnose.saved')}
                                             </p>
                                        )}

                                        <button onClick={handleReset} className="w-full mt-4 py-3 border-2 border-agrix-green text-agrix-green rounded-lg font-semibold hover:bg-agrix-green-light dark:hover:bg-agrix-green/20">
                                            {t('diagnose.diagnoseAnother')}
                                        </button>
                                        <button onClick={() => navigate('dashboard')} className="w-full mt-3 py-3 text-agrix-gray-500 hover:text-agrix-gray-800 dark:text-agrix-gray-400 dark:hover:text-white font-semibold transition-colors">
                                            {t('diagnose.backToDashboard')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
};

export default DiagnoseScreen;