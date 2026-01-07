import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import type { Language } from '../types';
import { ArrowLeftIcon, UserCircleIcon, ChevronRightIcon } from '../components/icons';

const SettingsCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white dark:bg-agrix-gray-800 p-6 rounded-2xl shadow-sm">
        <h2 className="text-lg font-bold text-agrix-gray-800 dark:text-agrix-gray-200 mb-4">{title}</h2>
        {children}
    </div>
);

const Toggle: React.FC<{ checked: boolean, onChange: () => void }> = ({ checked, onChange }) => (
    <button onClick={onChange} className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${checked ? 'bg-agrix-green' : 'bg-agrix-gray-200 dark:bg-agrix-gray-600'}`}>
        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
);

const SettingsScreen: React.FC = () => {
    const { navigate, logout, sensors, currentUser } = useAppContext();
    const { t, language, setLanguage } = useI18n();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [notifications, setNotifications] = React.useState({
        push: true,
        sound: true,
        connection: true,
        lowBattery: true,
        moisture: true,
    });
    const [careReminders, setCareReminders] = useState(() => localStorage.getItem('careRemindersEnabled') === 'true');

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            setIsDarkMode(savedTheme === 'dark');
        } else {
            setIsDarkMode(window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
    }, []);

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [isDarkMode]);

    useEffect(() => {
        localStorage.setItem('careRemindersEnabled', String(careReminders));
    }, [careReminders]);

    const handleThemeToggle = () => {
        setIsDarkMode(prev => !prev);
    };

    const firstSensor = sensors[0];

    const toggleNotification = (key: keyof typeof notifications) => {
        setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
    }

    const languages = [
        { code: 'en', name: 'English', flag: '🇺🇸' },
        { code: 'fr', name: 'Français', flag: '🇫🇷' },
        { code: 'ar', name: 'العربية', flag: '🇲🇦' },
    ];

    return (
        <div className="bg-agrix-gray-100 dark:bg-agrix-gray-900 min-h-screen pb-10 text-agrix-gray-800 dark:text-agrix-gray-200">
            <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center gap-4 sticky top-0 z-10">
                <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                    <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-agrix-gray-200" />
                </button>
                <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-agrix-gray-100">{t('settings.title')}</h1>
            </header>

            <div className="p-6 max-w-5xl mx-auto">
                <div className="bg-white dark:bg-agrix-gray-800 p-6 rounded-2xl shadow-sm flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <UserCircleIcon className="w-16 h-16 text-agrix-green" />
                        <div>
                            <h2 className="text-xl font-bold">{currentUser?.name || 'User'}</h2>
                            <p className="text-agrix-gray-500 dark:text-agrix-gray-400">{currentUser?.email || 'email@example.com'}</p>
                            <p className="text-sm font-semibold text-green-600 mt-1">{sensors.length > 0 ? t('settings.sensorsConnected', {count: sensors.length}) : t('settings.noSensors')}</p>
                        </div>
                    </div>
                    <button className="px-4 py-2 border border-agrix-gray-300 dark:border-agrix-gray-600 rounded-lg text-sm font-semibold hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700">{t('settings.editProfile')}</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Column 1 */}
                    <div className="space-y-6">
                        <SettingsCard title={t('settings.sensorsTitle')}>
                            {/* Sensor item */}
                            {firstSensor && (
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-semibold">{firstSensor.name}</p>
                                        <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">Tomato Garden</p>
                                        <p className="text-xs text-agrix-gray-400 dark:text-agrix-gray-500 mt-1">Last update: {firstSensor.lastUpdate}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-bold text-green-500">{firstSensor.battery}%</p>
                                        <button onClick={() => navigate('sensorSettings', { id: firstSensor.id })} className="text-sm font-semibold text-agrix-blue">{t('settings.configure')}</button>
                                    </div>
                                </div>
                            )}
                            <button className="w-full mt-4 py-2 border-2 border-dashed border-agrix-gray-300 dark:border-agrix-gray-600 rounded-lg text-agrix-gray-600 dark:text-agrix-gray-300 font-semibold hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700">{t('settings.addSensor')}</button>
                        </SettingsCard>
                        <SettingsCard title={t('settings.language')}>
                            <div className="space-y-2">
                                {languages.map(lang => (
                                    <button
                                        key={lang.code}
                                        onClick={() => setLanguage(lang.code as Language)}
                                        className={`w-full text-left p-3 rounded-lg flex justify-between items-center transition-colors ${language === lang.code ? 'bg-agrix-blue text-white' : 'hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700'}`}
                                    >
                                        <span>{lang.flag} {lang.name}</span>
                                        {language === lang.code && <div className="w-3 h-3 rounded-full bg-white"></div>}
                                    </button>
                                ))}
                            </div>
                        </SettingsCard>
                        <SettingsCard title={t('settings.appearance')}>
                             <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-semibold">{t('settings.darkMode')}</p>
                                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('settings.darkModeSubtitle')}</p>
                                </div>
                                <Toggle checked={isDarkMode} onChange={handleThemeToggle} />
                            </div>
                        </SettingsCard>
                    </div>

                    {/* Column 2 */}
                    <div className="space-y-6">
                        <SettingsCard title={t('settings.notifications')}>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{t('settings.push')}</p>
                                        <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('settings.pushSubtitle')}</p>
                                    </div>
                                    <Toggle checked={notifications.push} onChange={() => toggleNotification('push')} />
                                </div>
                                 <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{t('settings.sound')}</p>
                                        <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('settings.soundSubtitle')}</p>
                                    </div>
                                    <Toggle checked={notifications.sound} onChange={() => toggleNotification('sound')} />
                                </div>
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{t('settings.careReminders')}</p>
                                        <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('settings.careRemindersSubtitle')}</p>
                                    </div>
                                    <Toggle checked={careReminders} onChange={() => setCareReminders(p => !p)} />
                                </div>
                                <hr className="border-agrix-gray-200 dark:border-agrix-gray-700"/>
                                <p className="text-sm font-bold text-agrix-gray-600 dark:text-agrix-gray-300">{t('settings.sensorAlerts')}</p>
                                <div className="flex justify-between items-center">
                                    <p className="text-sm">{t('settings.connectionIssues')}</p>
                                    <Toggle checked={notifications.connection} onChange={() => toggleNotification('connection')} />
                                </div>
                                 <div className="flex justify-between items-center">
                                    <p className="text-sm">{t('settings.lowBattery')}</p>
                                    <Toggle checked={notifications.lowBattery} onChange={() => toggleNotification('lowBattery')} />
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className="text-sm">{t('settings.moistureChanges')}</p>
                                    <Toggle checked={notifications.moisture} onChange={() => toggleNotification('moisture')} />
                                </div>
                            </div>
                        </SettingsCard>
                        <SettingsCard title={t('settings.dataPrivacy')}>
                             <div className="flex items-center justify-between mb-4">
                                <div>
                                    <p className="font-semibold">{t('settings.reports')}</p>
                                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('settings.reportsSubtitle')}</p>
                                </div>
                                <Toggle checked={true} onChange={() => {}} />
                            </div>
                            <button className="w-full text-left p-3 hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700 rounded-lg text-sm font-semibold">{t('settings.privacyPolicy')}</button>
                        </SettingsCard>
                         <SettingsCard title={t('settings.support')}>
                            <div className="space-y-1">
                                <a href="#" className="flex justify-between items-center p-3 hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700 rounded-lg"><span className="text-sm font-semibold">{t('settings.helpCenter')}</span><ChevronRightIcon className="w-5 h-5 text-agrix-gray-400 dark:text-agrix-gray-500"/></a>
                                <a href="#" className="flex justify-between items-center p-3 hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700 rounded-lg"><span className="text-sm font-semibold">{t('settings.appGuide')}</span><ChevronRightIcon className="w-5 h-5 text-agrix-gray-400 dark:text-agrix-gray-500"/></a>
                                <a href="#" className="flex justify-between items-center p-3 hover:bg-agrix-gray-100 dark:hover:bg-agrix-gray-700 rounded-lg"><span className="text-sm font-semibold">{t('settings.gatewaySetup')}</span><ChevronRightIcon className="w-5 h-5 text-agrix-gray-400 dark:text-agrix-gray-500"/></a>
                            </div>
                        </SettingsCard>
                    </div>
                </div>
                 <div className="text-center mt-8">
                     <button onClick={logout} className="px-6 py-2 border border-agrix-gray-300 dark:border-agrix-gray-600 rounded-lg text-sm font-semibold hover:bg-red-50 hover:border-red-500 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:border-red-500/50 dark:hover:text-red-500">{t('settings.signOut')}</button>
                 </div>
            </div>
        </div>
    );
};

export default SettingsScreen;