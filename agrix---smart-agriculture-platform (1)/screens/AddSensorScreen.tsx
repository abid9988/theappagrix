
import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon, ChipIcon, CheckCircleIcon, WifiIcon, ChevronRightIcon, PlusIcon } from '../components/icons';
import { fetchRealtimeData, ECOWITT_DEFAULTS } from '../services/ecowittService';
import type { Sensor } from '../types';

const AddSensorScreen: React.FC = () => {
    const { navigate, addSensor } = useAppContext();
    const { t } = useI18n();
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    
    // Config State
    const [macAddress, setMacAddress] = useState(ECOWITT_DEFAULTS.mac);
    const [apiKey, setApiKey] = useState(ECOWITT_DEFAULTS.apiKey);
    const [appKey, setAppKey] = useState(ECOWITT_DEFAULTS.applicationKey);
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Discovery State
    const [foundSensors, setFoundSensors] = useState<Omit<Sensor, 'id' | 'userId'>[]>([]);
    const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

    const handleSearch = async () => {
        setIsLoading(true);
        try {
            // Fetch raw data using custom or default credentials
            const response = await fetchRealtimeData(macAddress, apiKey, appKey);
            const data = response.data;
            const discovered: Omit<Sensor, 'id' | 'userId'>[] = [];

            // Helper to parse value
            const val = (obj: any) => obj && obj.value ? parseFloat(obj.value) : 0;
            // Indoor Temp for defaults
            const indoorTempF = data.indoor?.temperature ? val(data.indoor.temperature) : 77;
            const indoorTempC = parseFloat(((indoorTempF - 32) * 5 / 9).toFixed(1));

            // 1. Indoor
            if (data.indoor) {
                discovered.push({
                    name: 'Indoor Sensor',
                    channel: 'CH_IN',
                    status: 'Active',
                    linked: false,
                    battery: 100,
                    lastUpdate: 'Just now',
                    soilMoisture: 0,
                    soilTemp: 0,
                    airHumidity: val(data.indoor.humidity),
                    airTemp: indoorTempC,
                    alertThresholds: { soilMoisture: { min: 0, max: 100 }, soilTemp: { min: 0, max: 100 }, battery: 20 },
                });
            }

            // 2. Outdoor
            if (data.outdoor) {
                const outdoorTempF = val(data.outdoor.temperature);
                const outdoorTempC = parseFloat(((outdoorTempF - 32) * 5 / 9).toFixed(1));
                discovered.push({
                    name: 'Outdoor Sensor',
                    channel: 'CH_OUT',
                    status: 'Active',
                    linked: false,
                    battery: 100,
                    lastUpdate: 'Just now',
                    soilMoisture: 0,
                    soilTemp: 0,
                    airHumidity: val(data.outdoor.humidity),
                    airTemp: outdoorTempC,
                    alertThresholds: { soilMoisture: { min: 0, max: 100 }, soilTemp: { min: 0, max: 100 }, battery: 20 },
                });
            }

            // 3. Soil Sensors
            for (let i = 1; i <= 8; i++) {
                const key = `soil_ch${i}`;
                if (data[key]) {
                    const batKey = `soilmoisture_sensor_ch${i}`;
                    const voltage = data.battery && data.battery[batKey] ? val(data.battery[batKey]) : 1.5;
                    const batteryPct = Math.min(100, Math.max(0, ((voltage - 1.1) / 0.5) * 100));

                    discovered.push({
                        name: `Soil Moisture CH${i}`,
                        channel: `CH${i}`,
                        status: 'Active',
                        linked: false,
                        battery: Math.round(batteryPct),
                        lastUpdate: 'Just now',
                        soilMoisture: val(data[key].soilmoisture),
                        soilTemp: indoorTempC,
                        airHumidity: 0,
                        airTemp: 0,
                        alertThresholds: { soilMoisture: { min: 30, max: 60 }, soilTemp: { min: 18, max: 28 }, battery: 20 },
                    });
                }
            }

             // 4. Temp/Hum Sensors
             for (let i = 1; i <= 8; i++) {
                const key = `temp_and_humidity_ch${i}`;
                if (data[key]) {
                    const tempF = val(data[key].temperature);
                    const tempC = parseFloat(((tempF - 32) * 5 / 9).toFixed(1));
                    discovered.push({
                        name: `Temp/Hum CH${i}`,
                        channel: `TH${i}`,
                        status: 'Active',
                        linked: false,
                        battery: 100,
                        lastUpdate: 'Just now',
                        soilMoisture: 0,
                        soilTemp: 0,
                        airHumidity: val(data[key].humidity),
                        airTemp: tempC,
                        alertThresholds: { soilMoisture: { min: 0, max: 100 }, soilTemp: { min: 15, max: 30 }, battery: 20 },
                    });
                }
            }

            setFoundSensors(discovered);
            // Select all by default
            setSelectedIndices(new Set(discovered.map((_, i) => i)));
            setStep(2);

        } catch (error) {
            console.error("Discovery failed", error);
            // Stay on step 1 but maybe show error
            alert("Failed to connect to gateway. Please check MAC address.");
        } finally {
            setIsLoading(false);
        }
    };

    const toggleSelection = (index: number) => {
        const newSet = new Set(selectedIndices);
        if (newSet.has(index)) {
            newSet.delete(index);
        } else {
            newSet.add(index);
        }
        setSelectedIndices(newSet);
    };

    const handleAddSelected = async () => {
        setIsLoading(true);
        const sensorsToAdd = foundSensors.filter((_, i) => selectedIndices.has(i));
        
        for (const s of sensorsToAdd) {
            await addSensor(s);
        }
        
        setIsLoading(false);
        navigate('sensors');
    };

    return (
        <div className="bg-agrix-gray-100 dark:bg-agrix-gray-900 min-h-screen">
             <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center gap-4 sticky top-0 z-10">
                <button onClick={() => navigate('sensors')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                    <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-white" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-white">{t('addSensor.title')}</h1>
                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('addSensor.subtitle')}</p>
                </div>
            </header>

            <main className="p-6 max-w-2xl mx-auto">
                {step === 1 && (
                    <div className="bg-white dark:bg-agrix-gray-800 rounded-2xl shadow-sm p-6 space-y-6">
                        <div>
                             <h2 className="text-lg font-bold text-agrix-gray-900 dark:text-white mb-2">{t('addSensor.step1Title')}</h2>
                             <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mb-6">{t('addSensor.step1Subtitle')}</p>
                             
                             <div className="bg-agrix-gray-100 dark:bg-agrix-gray-700 p-6 rounded-xl flex justify-center mb-6">
                                <img src="https://m.media-amazon.com/images/I/51+t-j-D+BL._AC_UF1000,1000_QL80_.jpg" alt="Gateway" className="h-32 object-contain mix-blend-multiply dark:mix-blend-normal rounded-lg"/>
                             </div>

                             <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-agrix-gray-700 dark:text-agrix-gray-300 mb-1">{t('addSensor.macLabel')}</label>
                                    <input 
                                        type="text" 
                                        value={macAddress} 
                                        onChange={(e) => setMacAddress(e.target.value)} 
                                        placeholder="XX:XX:XX:XX:XX:XX"
                                        className="w-full px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg font-mono"
                                    />
                                </div>
                                
                                <button onClick={() => setShowAdvanced(!showAdvanced)} className="text-sm text-agrix-blue hover:underline flex items-center gap-1">
                                    {t('addSensor.advancedOptions')} <ChevronRightIcon className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
                                </button>

                                {showAdvanced && (
                                    <div className="space-y-4 pt-2 animate-modal-fade-in">
                                         <div>
                                            <label className="block text-sm font-semibold text-agrix-gray-700 dark:text-agrix-gray-300 mb-1">{t('addSensor.apiKeyLabel')}</label>
                                            <input 
                                                type="text" 
                                                value={apiKey} 
                                                onChange={(e) => setApiKey(e.target.value)} 
                                                className="w-full px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg font-mono text-sm"
                                            />
                                        </div>
                                         <div>
                                            <label className="block text-sm font-semibold text-agrix-gray-700 dark:text-agrix-gray-300 mb-1">{t('addSensor.appKeyLabel')}</label>
                                            <input 
                                                type="text" 
                                                value={appKey} 
                                                onChange={(e) => setAppKey(e.target.value)} 
                                                className="w-full px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg font-mono text-sm"
                                            />
                                        </div>
                                    </div>
                                )}
                             </div>
                        </div>
                        <button 
                            onClick={handleSearch} 
                            disabled={isLoading || !macAddress} 
                            className="w-full py-3 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark disabled:bg-agrix-gray-300 transition-colors flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> {t('common.processing')}</>
                            ) : (
                                <>{t('addSensor.searchButton')}</>
                            )}
                        </button>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-agrix-gray-800 rounded-2xl shadow-sm p-6">
                            <h2 className="text-lg font-bold text-agrix-gray-900 dark:text-white mb-2">{t('addSensor.step2Title')}</h2>
                            <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mb-6">{t('addSensor.step2Subtitle')}</p>

                            {foundSensors.length === 0 ? (
                                <div className="text-center py-8 text-agrix-gray-500 dark:text-agrix-gray-400">
                                    <WifiIcon className="w-12 h-12 mx-auto mb-3 opacity-50"/>
                                    <p>{t('addSensor.noSensorsFound')}</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {foundSensors.map((sensor, idx) => (
                                        <div 
                                            key={idx} 
                                            onClick={() => toggleSelection(idx)}
                                            className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-colors ${selectedIndices.has(idx) ? 'border-agrix-green bg-agrix-green-light dark:bg-agrix-green/20' : 'border-agrix-gray-200 dark:border-agrix-gray-700'}`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-full ${selectedIndices.has(idx) ? 'bg-agrix-green text-white' : 'bg-agrix-gray-200 text-agrix-gray-500'}`}>
                                                    <ChipIcon className="w-6 h-6"/>
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-agrix-gray-900 dark:text-white">{sensor.name}</h3>
                                                    <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400 font-mono">{sensor.channel}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full font-semibold">{t('addSensor.online')}</span>
                                                {selectedIndices.has(idx) ? <CheckCircleIcon className="w-6 h-6 text-agrix-green"/> : <div className="w-6 h-6 rounded-full border-2 border-agrix-gray-300"></div>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-4">
                            <button onClick={() => setStep(1)} className="flex-1 py-3 bg-agrix-gray-200 dark:bg-agrix-gray-700 text-agrix-gray-800 dark:text-white rounded-lg font-semibold hover:bg-agrix-gray-300 dark:hover:bg-agrix-gray-600">
                                {t('common.back')}
                            </button>
                            <button 
                                onClick={handleAddSelected} 
                                disabled={selectedIndices.size === 0 || isLoading}
                                className="flex-[2] py-3 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark disabled:bg-agrix-gray-300 flex items-center justify-center gap-2"
                            >
                                {isLoading ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                ) : (
                                    <PlusIcon className="w-5 h-5"/>
                                )}
                                {t('addSensor.addSelected')}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AddSensorScreen;
