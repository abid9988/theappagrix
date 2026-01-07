import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon, CheckCircleIcon, ThermometerIcon, WaterIcon, BatteryIcon, XMarkIcon } from '../components/icons';
import type { Sensor } from '../types';

const SettingsCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm">
        <h2 className="text-lg font-bold text-agrix-gray-800 mb-4">{title}</h2>
        {children}
    </div>
);

const ThresholdSlider: React.FC<{ label: string, value: number, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, unit: string, min: number, max: number }> = ({ label, value, onChange, unit, min, max }) => (
    <div>
        <div className="flex justify-between items-center mb-1">
            <label className="text-sm font-semibold text-agrix-gray-700">{label}</label>
            <span className="text-sm font-bold text-agrix-blue">{value}{unit}</span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            value={value}
            onChange={onChange}
            className="w-full h-2 bg-agrix-gray-200 rounded-lg appearance-none cursor-pointer accent-agrix-green"
        />
    </div>
);


const SensorSettingsScreen: React.FC = () => {
    const { navigate, pageState, sensors, updateSensor } = useAppContext();
    const { t } = useI18n();
    
    const sensor = sensors.find(s => s.id === pageState?.id);

    const [name, setName] = useState(sensor?.name || '');
    const [soilMoisture, setSoilMoisture] = useState(sensor?.alertThresholds.soilMoisture || { min: 30, max: 60 });
    const [soilTemp, setSoilTemp] = useState(sensor?.alertThresholds.soilTemp || { min: 15, max: 30 });
    const [battery, setBattery] = useState(sensor?.alertThresholds.battery || 20);
    
    useEffect(() => {
        if (sensor) {
            setName(sensor.name);
            setSoilMoisture(sensor.alertThresholds.soilMoisture);
            setSoilTemp(sensor.alertThresholds.soilTemp);
            setBattery(sensor.alertThresholds.battery);
        }
    }, [sensor]);

    if (!sensor) {
        return (
            <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
                <p className="text-lg text-agrix-gray-700">{t('sensorSettings.notFound')}</p>
                <button onClick={() => navigate('sensors')} className="mt-4 px-4 py-2 bg-agrix-green text-white rounded-lg">{t('sensorSettings.goToSensors')}</button>
            </div>
        );
    }
    
    const handleSave = () => {
        const updatedSensor: Sensor = {
            ...sensor,
            name,
            alertThresholds: {
                soilMoisture,
                soilTemp,
                battery
            }
        };
        updateSensor(updatedSensor);
        navigate('sensors');
    };

    return (
        <div className="bg-agrix-gray-100 min-h-screen pb-10">
            <header className="bg-white/80 backdrop-blur-sm p-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('sensors')} className="p-2 rounded-full hover:bg-gray-200">
                        <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800" />
                    </button>
                    <h1 className="text-xl font-bold text-agrix-gray-900">{t('sensorSettings.title')}</h1>
                </div>
                <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-agrix-green text-white rounded-lg text-sm font-semibold hover:bg-agrix-green-dark transition-colors">
                    <CheckCircleIcon className="w-5 h-5" />
                    {t('common.save')}
                </button>
            </header>

            <div className="p-6 max-w-2xl mx-auto space-y-6">
                <SettingsCard title={t('sensorSettings.details')}>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="sensorName" className="block text-sm font-medium text-agrix-gray-700 mb-1">{t('addPlant.step2Nickname')}</label>
                            <input
                                id="sensorName"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-4 py-3 bg-agrix-gray-100 border border-agrix-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-agrix-green/50"
                                placeholder={t('sensorSettings.namePlaceholder')}
                            />
                        </div>
                        <div className="text-sm text-agrix-gray-500">
                            <p><strong>{t('sensorSettings.id')}</strong> {sensor.id}</p>
                            <p><strong>{t('sensorSettings.channel')}</strong> {sensor.channel}</p>
                            <p><strong>{t('common.status')}:</strong> <span className={sensor.status === 'Active' ? 'text-green-600' : 'text-red-600'}>{t(`common.${sensor.status.toLowerCase()}`)}</span></p>
                        </div>
                    </div>
                </SettingsCard>

                <SettingsCard title={t('sensorSettings.thresholds')}>
                    <p className="text-sm text-agrix-gray-500 -mt-2 mb-6">{t('sensorSettings.thresholdsSubtitle')}</p>
                    <div className="space-y-6">
                        {/* Soil Moisture */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <WaterIcon className="w-5 h-5 text-agrix-blue"/>
                                <h3 className="font-semibold text-agrix-gray-800">{t('sensorSettings.soilMoisture')}</h3>
                            </div>
                             <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <label className="text-xs text-agrix-gray-500">{t('sensorSettings.min')}</label>
                                    <input type="number" value={soilMoisture.min} onChange={(e) => setSoilMoisture(prev => ({...prev, min: Number(e.target.value)}))} className="w-full p-2 border rounded-md"/>
                                </div>
                                <div className="flex-1">
                                    <label className="text-xs text-agrix-gray-500">{t('sensorSettings.max')}</label>
                                    <input type="number" value={soilMoisture.max} onChange={(e) => setSoilMoisture(prev => ({...prev, max: Number(e.target.value)}))} className="w-full p-2 border rounded-md"/>
                                </div>
                            </div>
                        </div>

                        {/* Soil Temperature */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <ThermometerIcon className="w-5 h-5 text-orange-500"/>
                                <h3 className="font-semibold text-agrix-gray-800">{t('sensorSettings.soilTemp')}</h3>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <label className="text-xs text-agrix-gray-500">{t('sensorSettings.min')}</label>
                                    <input type="number" value={soilTemp.min} onChange={(e) => setSoilTemp(prev => ({...prev, min: Number(e.target.value)}))} className="w-full p-2 border rounded-md"/>
                                </div>
                                <div className="flex-1">
                                    <label className="text-xs text-agrix-gray-500">{t('sensorSettings.max')}</label>
                                    <input type="number" value={soilTemp.max} onChange={(e) => setSoilTemp(prev => ({...prev, max: Number(e.target.value)}))} className="w-full p-2 border rounded-md"/>
                                </div>
                            </div>
                        </div>

                        {/* Battery Level */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <BatteryIcon className="w-5 h-5 text-green-500"/>
                                <h3 className="font-semibold text-agrix-gray-800">{t('sensorSettings.battery')}</h3>
                            </div>
                            <ThresholdSlider 
                                label={t('sensorSettings.notifyBelow')}
                                value={battery}
                                onChange={(e) => setBattery(Number(e.target.value))}
                                unit="%"
                                min={5}
                                max={50}
                            />
                        </div>
                    </div>
                </SettingsCard>
                
                <SettingsCard title={t('sensorSettings.dangerZone')}>
                     <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg font-semibold hover:bg-red-100 border border-red-200">
                        <XMarkIcon className="w-5 h-5"/>
                        {t('sensorSettings.remove')}
                    </button>
                    <p className="text-xs text-agrix-gray-500 mt-2 text-center">{t('sensorSettings.removeWarning')}</p>
                </SettingsCard>
            </div>
        </div>
    );
};

export default SensorSettingsScreen;
