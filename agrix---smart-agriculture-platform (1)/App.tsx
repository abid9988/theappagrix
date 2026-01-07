
import React, { useState, useCallback, useEffect } from 'react';
import { AppContext } from './contexts/AppContext';
import { I18nContext } from './contexts/I18nContext';
import { translations } from './translations';
import type { Page, Plant, Sensor, User, Language, Land } from './types';
import { SENSOR_API_KEY } from './constants';
import { fetchSensorData } from './services/sensorService';
import * as db from './services/dbService';
import { LogoIcon, HomeIcon, ChipIcon, UserGroupIcon, Cog6ToothIcon, MicrophoneIcon, MapIcon } from './components/icons';
import { useAppContext } from './hooks/useAppContext';
import { useI18n } from './hooks/useI18n';

import LoginScreen from './screens/LoginScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import DashboardScreen from './screens/DashboardScreen';
import AddPlantWizard from './screens/AddPlantWizard';
import PlantDetailScreen from './screens/PlantDetailScreen';
import SensorsScreen from './screens/SensorsScreen';
import AddSensorScreen from './screens/AddSensorScreen';
import CommunityScreen from './screens/CommunityScreen';
import SettingsScreen from './screens/SettingsScreen';
import SensorSettingsScreen from './screens/SensorSettingsScreen';
import WeatherScreen from './screens/WeatherScreen';
import LiveAssistantScreen from './screens/LiveAssistantScreen';
import DiagnoseScreen from './screens/DiagnoseScreen';
import LandDetailScreen from './screens/LandDetailScreen';
import ExploreScreen from './screens/ExploreScreen';

// Bottom Navigation Component for Mobile - Floating Dock Style
const BottomNavBar: React.FC = () => {
    const { page, navigate } = useAppContext();
    const { t } = useI18n();

    const NavItem: React.FC<{
        pageName: Page;
        label: string;
        icon: React.ReactElement<React.ComponentProps<'svg'>>;
    }> = ({ pageName, label, icon }) => {
        const isActive = page === pageName;
        return (
            <button
                onClick={() => navigate(pageName)}
                className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-full transition-all duration-300 ${isActive ? 'bg-agrix-green text-white shadow-glow transform -translate-y-2' : 'text-gray-400 hover:text-agrix-green hover:bg-gray-50 dark:hover:bg-white/5'}`}
                aria-current={isActive ? 'page' : undefined}
            >
                {React.cloneElement(icon, { className: `w-5 h-5 ${isActive ? 'fill-current' : 'stroke-current'}` })}
                {isActive && (
                    <span className="absolute -bottom-6 text-[10px] font-bold text-agrix-green dark:text-agrix-green-light whitespace-nowrap animate-modal-fade-in">{label}</span>
                )}
            </button>
        );
    };

    return (
        <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-md h-16 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-white/40 dark:border-white/10 shadow-glass dark:shadow-black/50 rounded-full flex md:hidden z-30 justify-evenly items-center px-1">
            <NavItem pageName="dashboard" label={t('nav.dashboard')} icon={<HomeIcon />} />
            <NavItem pageName="sensors" label={t('nav.sensors')} icon={<ChipIcon />} />
            <NavItem pageName="explore" label={t('explore.title')} icon={<MapIcon />} />
            <NavItem pageName="community" label={t('nav.community')} icon={<UserGroupIcon />} />
            <NavItem pageName="settings" label={t('nav.settings')} icon={<Cog6ToothIcon />} />
        </nav>
    );
};


const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [page, setPage] = useState<Page>('login');
    const [pageState, setPageState] = useState<any>(null);
    const [plants, setPlants] = useState<Plant[]>([]);
    const [lands, setLands] = useState<Land[]>([]);
    const [sensors, setSensors] = useState<Sensor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [language, setLanguage] = useState<Language>(() => {
        const stored = localStorage.getItem('agrix-lang');
        return (stored === 'en' || stored === 'fr' || stored === 'ar') ? stored : 'en';
    });

    useEffect(() => {
        document.documentElement.lang = language;
        if (language === 'ar') {
            document.documentElement.dir = 'rtl';
        } else {
            document.documentElement.dir = 'ltr';
        }
    }, [language]);


    const isLoggedIn = !!currentUser;

    // Effect for DB initialization and session check
    useEffect(() => {
        const init = async () => {
            try {
                await db.initDB();
                const userId = localStorage.getItem('agrix-user-id');
                if (userId) {
                    const user = await db.getUserById(userId);
                    if (user) {
                        // Create a safe user object without password
                        const safeUser = { ...user };
                        delete safeUser.password;
                        setCurrentUser(safeUser);
                        setPage('dashboard');
                    } else {
                        localStorage.removeItem('agrix-user-id');
                    }
                }
            } catch (error) {
                 console.error("Failed to initialize database:", error);
            } finally {
                setIsLoading(false);
            }
        };
        init();
    }, []);

    // Effect to load user-specific data when user logs in
    useEffect(() => {
        if (!isLoggedIn || !currentUser) {
            setPlants([]);
            setLands([]);
            setSensors([]);
            return;
        };

        let isMounted = true;

        const loadData = async () => {
            setIsLoading(true);
            try {
                const [dbPlants, dbSensors, dbLands] = await Promise.all([
                    db.getAllByUser<Plant>('plants', currentUser.id),
                    db.getAllByUser<Sensor>('sensors', currentUser.id),
                    db.getAllByUser<Land>('lands', currentUser.id)
                ]);
                if (isMounted) {
                    setPlants(dbPlants);
                    setSensors(dbSensors);
                    setLands(dbLands);
                }
            } catch (error) {
                console.error("Failed to load user data:", error);
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };
        loadData();
        return () => { isMounted = false; }
    }, [currentUser, isLoggedIn]);


    // Effect for polling sensor data
    useEffect(() => {
        if (!isLoggedIn || isLoading || !currentUser) return;

        let isMounted = true;
        const updateData = async () => {
            try {
                const fetchedSensors = await fetchSensorData(SENSOR_API_KEY);
                if (isMounted) {
                    const userSensors = await db.getAllByUser<Sensor>('sensors', currentUser.id);

                    const sensorsToUpdate = userSensors.map(existingSensor => {
                        const freshData = fetchedSensors.find(s => s.channel === existingSensor.channel);
                        
                        if (freshData) {
                             const updated = {
                                ...existingSensor,
                                battery: freshData.battery,
                                lastUpdate: freshData.lastUpdate,
                                soilMoisture: freshData.soilMoisture,
                                soilTemp: freshData.soilTemp,
                                airHumidity: freshData.airHumidity,
                                airTemp: freshData.airTemp,
                                status: freshData.status,
                            };
                            db.put('sensors', updated).catch(err => console.error("DB update failed for sensor", updated.id, err));
                            return updated;
                        }
                        return existingSensor;
                    });
                    setSensors(sensorsToUpdate);
                }
            } catch (error) {
                console.error("Failed to fetch sensor data:", error);
            }
        };
        
        updateData(); // Initial fetch after login

        const intervalId = setInterval(updateData, 10000); // Poll every 10 seconds

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [isLoggedIn, isLoading, currentUser]);

    // Notification Reminders Effect
    useEffect(() => {
        if (!isLoggedIn) return;
        
        const checkReminders = () => {
            const careRemindersEnabled = localStorage.getItem('careRemindersEnabled') === 'true';
            if (!careRemindersEnabled || !('Notification' in window) || Notification.permission !== 'granted') {
                return;
            }

            const todayStr = new Date().toISOString().split('T')[0];

            plants.forEach(plant => {
                if (plant.reminders?.watering?.enabled && plant.lastWatered) {
                    const lastWateredDate = new Date(plant.lastWatered);
                    const frequency = plant.reminders.watering.frequency;
                    const daysSince = (Date.now() - lastWateredDate.getTime()) / (1000 * 60 * 60 * 24);

                    if (daysSince >= frequency) {
                        const notifKey = `notif_sent_${plant.id}_watering_${todayStr}`;
                        if (!localStorage.getItem(notifKey)) {
                            new Notification('AGRIX Care Reminder', {
                                body: `It's time to water your ${plant.name}!`,
                                icon: plant.imageUrls[0],
                                tag: `${plant.id}_watering`
                            });
                            localStorage.setItem(notifKey, 'true');
                        }
                    }
                }
                
                if (plant.reminders?.fertilizing?.enabled && plant.lastFertilized) {
                    const lastFertilizedDate = new Date(plant.lastFertilized);
                    const frequencyMonths = plant.reminders.fertilizing.frequency;
                    const dueDate = new Date(lastFertilizedDate);
                    dueDate.setMonth(dueDate.getMonth() + frequencyMonths);

                    if (new Date() >= dueDate) {
                        const notifKey = `notif_sent_${plant.id}_fertilizing_${todayStr}`;
                        if (!localStorage.getItem(notifKey)) {
                            new Notification('AGRIX Care Reminder', {
                                body: `It's time to fertilize your ${plant.name}!`,
                                icon: plant.imageUrls[0],
                                tag: `${plant.id}_fertilizing`
                            });
                            localStorage.setItem(notifKey, 'true');
                        }
                    }
                }
            });
        };

        const intervalId = setInterval(checkReminders, 60 * 1000);
        checkReminders(); 

        return () => clearInterval(intervalId);
    }, [plants, isLoggedIn]);


    const login = useCallback(async (email: string, password: string): Promise<boolean> => {
        try {
            const user = await db.getUserByEmail(email);
            if (user && user.password === password) {
                const safeUser = { ...user };
                delete safeUser.password;
                setCurrentUser(safeUser);
                localStorage.setItem('agrix-user-id', user.id);
                setPage('dashboard');
                return true;
            }
            return false;
        } catch (error) {
            console.error("Login failed", error);
            return false;
        }
    }, []);

    const signup = useCallback(async (userData: Omit<User, 'id'>): Promise<boolean> => {
        try {
            const existingUser = await db.getUserByEmail(userData.email);
            if (existingUser) {
                console.error("User already exists");
                return false;
            }

            const newUser: User = { ...userData, id: `U${Date.now()}`};
            await db.add('users', newUser);
            
            await login(newUser.email, newUser.password!);
            setPage('onboarding'); 
            return true;
        } catch (error) {
            console.error("Signup failed", error);
            return false;
        }
    }, [login]);

    const loginWithGoogle = useCallback(async (): Promise<boolean> => {
        const googleEmail = 'google.user@agrix.com';
        const googlePassword = 'password123';
        const googleName = 'Google User';
    
        try {
            const user = await db.getUserByEmail(googleEmail);
            if (user) {
                return await login(googleEmail, googlePassword);
            } else {
                return await signup({ name: googleName, email: googleEmail, password: googlePassword });
            }
        } catch (error) {
            console.error("Google login failed", error);
            return false;
        }
    }, [login, signup]);

    const logout = useCallback(() => {
        setCurrentUser(null);
        localStorage.removeItem('agrix-user-id');
        setPage('login');
        setIsLoading(true);
    }, []);

    const navigate = useCallback((newPage: Page, state: any = null) => {
        setPage(newPage);
        setPageState(state);
    }, []);

    const addPlant = useCallback(async (plant: Omit<Plant, 'id' | 'userId'>) => {
        if (!currentUser) return;
        const newPlant: Plant = {
            ...plant,
            id: `P${Date.now()}`,
            userId: currentUser.id,
        };
        await db.add('plants', newPlant);
        setPlants(prev => [newPlant, ...prev]);
        navigate('dashboard');
    }, [navigate, currentUser]);

    const updatePlant = useCallback(async (updatedPlant: Plant) => {
        if (!currentUser || updatedPlant.userId !== currentUser.id) return;
        await db.put('plants', updatedPlant);
        setPlants(prev => prev.map(p => p.id === updatedPlant.id ? updatedPlant : p));
    }, [currentUser]);

    const addSensor = useCallback(async (sensor: Omit<Sensor, 'id' | 'userId'>) => {
        if (!currentUser) return;
        const newSensor: Sensor = {
            ...sensor,
            id: `S${Date.now()}`,
            userId: currentUser.id,
        }
        await db.add('sensors', newSensor);
        setSensors(prev => [newSensor, ...prev]);
    }, [currentUser]);

    const updateSensor = useCallback(async (updatedSensor: Sensor) => {
        if (!currentUser || updatedSensor.userId !== currentUser.id) return;
        await db.put('sensors', updatedSensor);
        setSensors(prev => prev.map(s => s.id === updatedSensor.id ? updatedSensor : s));
    }, [currentUser]);

    const addLand = useCallback(async (land: Omit<Land, 'id' | 'userId'>) => {
        if (!currentUser) return;
        const newLand: Land = {
            ...land,
            id: `L${Date.now()}`,
            userId: currentUser.id,
        };
        await db.add('lands', newLand);
        setLands(prev => [newLand, ...prev]);
        navigate('dashboard');
    }, [currentUser, navigate]);

    const updateLand = useCallback(async (updatedLand: Land) => {
        if (!currentUser || updatedLand.userId !== currentUser.id) return;
        await db.put('lands', updatedLand);
        setLands(prev => prev.map(l => l.id === updatedLand.id ? updatedLand : l));
    }, [currentUser]);

    // I18n provider logic
    const setLanguageAndStore = (lang: Language) => {
        setLanguage(lang);
        localStorage.setItem('agrix-lang', lang);
    };

    const t = useCallback((key: string, replacements?: { [key: string]: string | number }) => {
        const keys = key.split('.');
        let result = translations[language] || translations.en; // Fallback to EN if lang invalid
        
        try {
            for (const k of keys) {
                if (result) {
                    result = result[k];
                }
            }
        } catch (e) {
            result = undefined;
        }

        if (result === undefined) {
            let fallback = translations.en;
            try {
                for (const k of keys) {
                    if (fallback) {
                        fallback = fallback[k];
                    }
                }
            } catch (e) {
                return key;
            }
            result = fallback;
        }

        let finalString = result || key;

        if (replacements && typeof finalString === 'string') {
            Object.keys(replacements).forEach(rKey => {
                finalString = finalString.replace(new RegExp(`{{${rKey}}}`, 'g'), String(replacements[rKey]));
            });
        }
        return finalString;
    }, [language]);


    const i18nContextValue = {
        language,
        setLanguage: setLanguageAndStore,
        t
    };

    const appContextValue = {
        isLoggedIn,
        currentUser,
        page,
        pageState,
        plants,
        lands,
        sensors,
        login,
        signup,
        loginWithGoogle,
        logout,
        navigate,
        addPlant,
        updatePlant,
        addSensor,
        updateSensor,
        addLand,
        updateLand,
    };

    const LoadingScreen = () => (
        <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-agrix-green/5 blur-[100px] rounded-full transform scale-150"></div>
            <div className="relative z-10 flex flex-col items-center">
                 <div className="relative">
                    <div className="absolute inset-0 bg-agrix-green blur-2xl opacity-20 animate-pulse"></div>
                    <LogoIcon className="w-24 h-24 relative z-10 animate-float text-agrix-green" />
                </div>
                <div className="mt-8 flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-agrix-green animate-bounce delay-0"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-agrix-green animate-bounce delay-150"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-agrix-green animate-bounce delay-300"></div>
                </div>
            </div>
        </div>
    );
    
    const AssistantFAB: React.FC = () => {
        return (
            <button
                onClick={() => navigate('liveAssistant')}
                className="fixed bottom-24 md:bottom-8 right-6 md:right-8 z-40 w-16 h-16 bg-gradient-to-tr from-agrix-green to-emerald-400 rounded-full shadow-glow text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 group"
                aria-label={t('liveAssistant.title')}
            >
                <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 rounded-full transition-opacity"></div>
                <MicrophoneIcon className="w-8 h-8 drop-shadow-md" />
            </button>
        );
    };

    if (isLoading && !isLoggedIn) {
        return <I18nContext.Provider value={i18nContextValue}><LoadingScreen /></I18nContext.Provider>;
    }

    const renderScreen = () => {
        if (!isLoggedIn) return <LoginScreen />;
        // If loading but logged in (loading data), we still show loading to avoid empty screen
        if (isLoading) return <LoadingScreen />;

        switch (page) {
            case 'onboarding': return <OnboardingScreen />;
            case 'dashboard': return <DashboardScreen />;
            case 'addPlant': return <AddPlantWizard />;
            case 'plantDetail': return <PlantDetailScreen />;
            case 'sensors': return <SensorsScreen />;
            case 'addSensor': return <AddSensorScreen />;
            case 'community': return <CommunityScreen />;
            case 'settings': return <SettingsScreen />;
            case 'sensorSettings': return <SensorSettingsScreen />;
            case 'weather': return <WeatherScreen />;
            case 'liveAssistant': return <LiveAssistantScreen />;
            case 'diagnose': return <DiagnoseScreen />;
            case 'landDetail': return <LandDetailScreen />;
            case 'explore': return <ExploreScreen />;
            default: return <LoginScreen />;
        }
    };
    
    const pagesWithNav: Page[] = ['dashboard', 'sensors', 'community', 'settings', 'explore'];
    const pagesWithFab: Page[] = ['dashboard', 'landDetail'];

    return (
        <I18nContext.Provider value={i18nContextValue}>
            <AppContext.Provider value={appContextValue}>
                <div className="pb-28 md:pb-0 font-sans text-gray-900 dark:text-gray-100">
                    {renderScreen()}
                    {isLoggedIn && !isLoading && pagesWithNav.includes(page) && <BottomNavBar />}
                    {isLoggedIn && !isLoading && pagesWithFab.includes(page) && <AssistantFAB />}
                </div>
            </AppContext.Provider>
        </I18nContext.Provider>
    );
};

export default App;
