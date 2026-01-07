

import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon, PlusIcon, WifiIcon, WifiOffIcon, ChevronRightIcon, QrCodeIcon, KeyIcon, XMarkIcon } from '../components/icons';
import type { Sensor } from '../types';

const SensorListItem: React.FC<{ sensor: Sensor }> = ({ sensor }) => {
    const { navigate } = useAppContext();
    const { t } = useI18n();
    const getBatteryColor = (level: number) => {
        if (level > 50) return 'text-green-500';
        if (level > 20) return 'text-yellow-500';
        return 'text-red-500';
    };

    return (
        <button
            onClick={() => navigate('sensorSettings', { id: sensor.id })}
            className="bg-white dark:bg-agrix-gray-800 p-4 rounded-2xl shadow-sm flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer w-full text-left"
        >
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${sensor.status === 'Active' ? 'bg-green-100 text-agrix-green' : 'bg-gray-100 text-gray-400'}`}>
                    {sensor.status === 'Active' ? <WifiIcon className="w-7 h-7"/> : <WifiOffIcon className="w-7 h-7"/>}
                </div>
                <div>
                    <h3 className="font-bold text-agrix-gray-800 dark:text-agrix-gray-200">{sensor.name}</h3>
                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('sensors.channel', { channel: sensor.channel })}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${sensor.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{t(`common.${sensor.status.toLowerCase()}`)}</span>
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${sensor.linked ? 'bg-blue-100 text-blue-800' : 'bg-gray-200 text-gray-700'}`}>{sensor.linked ? t('sensors.linked') : t('sensors.unlinked')}</span>
                        <span className={`font-semibold ${getBatteryColor(sensor.battery)}`}>{sensor.battery}%</span>
                        <span className="text-gray-400">{sensor.lastUpdate}</span>
                    </div>
                </div>
            </div>
            <ChevronRightIcon className="w-6 h-6 text-agrix-gray-400"/>
        </button>
    );
};

const SensorsScreen: React.FC = () => {
    const { navigate, sensors } = useAppContext();
    const { t } = useI18n();
    
    const handleAddSensorClick = () => {
        navigate('addSensor');
    };

    return (
        <div className="bg-agrix-green-light dark:bg-agrix-gray-900 min-h-screen">
            <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                        <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-white" />
                    </button>
                    <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-white">{t('sensors.title')}</h1>
                </div>
                <button onClick={handleAddSensorClick} className="flex items-center gap-2 px-4 py-2 bg-agrix-green text-white rounded-lg text-sm font-semibold hover:bg-agrix-green-dark transition-colors">
                    <PlusIcon className="w-5 h-5" />
                    {t('sensors.add')}
                </button>
            </header>
            
            {sensors.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-10 h-[calc(100vh-80px)] text-center text-agrix-gray-500 dark:text-agrix-gray-400">
                    <WifiIcon className="w-16 h-16 mb-4 opacity-50"/>
                    <p className="text-lg font-semibold mb-2">{t('settings.noSensors')}</p>
                    <button onClick={handleAddSensorClick} className="mt-4 px-6 py-2 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark">{t('sensors.add')}</button>
                </div>
            ) : (
                <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {sensors.map(sensor => (
                        <SensorListItem key={sensor.id} sensor={sensor} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SensorsScreen;