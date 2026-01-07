
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import type { WeatherInfo } from '../types';
import { getWeatherInfo } from '../services/weatherService';
import { searchNearbyAgriculturalServices } from '../services/geminiService';
import { ArrowLeftIcon, CloudyIcon, RainIcon, SnowIcon, SunCloudIcon, SunIcon, ThunderstormIcon, MapIcon, SparklesIcon, ChevronRightIcon } from '../components/icons';

const weatherStyles: { [key: string]: { icon: React.ReactElement<React.ComponentProps<'svg'>>; bg: string; text: string } } = {
    'Clear': { icon: <SunIcon />, bg: 'from-yellow-300/80 to-orange-400/80', text: 'text-yellow-800' },
    'Clouds': { icon: <CloudyIcon />, bg: 'from-gray-300/80 to-gray-400/80', text: 'text-gray-800' },
    'Rain': { icon: <RainIcon />, bg: 'from-blue-300/80 to-indigo-400/80', text: 'text-blue-800' },
    'Drizzle': { icon: <RainIcon />, bg: 'from-blue-200/80 to-blue-300/80', text: 'text-blue-700' },
    'Snow': { icon: <SnowIcon />, bg: 'from-blue-100/80 to-gray-200/80', text: 'text-blue-700' },
    'Thunderstorm': { icon: <ThunderstormIcon />, bg: 'from-gray-500/80 to-indigo-600/80', text: 'text-gray-800' },
    'default': { icon: <CloudyIcon />, bg: 'from-gray-300/80 to-gray-400/80', text: 'text-gray-800' },
};

const WeatherScreen: React.FC = () => {
    const { navigate } = useAppContext();
    const { t, language } = useI18n();
    const [weatherInfo, setWeatherInfo] = useState<WeatherInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // Maps Grounding State
    const [nearbyServices, setNearbyServices] = useState<{ text: string, links: { title: string, uri: string }[] } | null>(null);
    const [isSearchingServices, setIsSearchingServices] = useState(false);

    useEffect(() => {
        const fetchWeather = (lat: number, lon: number) => {
            setIsLoading(true);
            getWeatherInfo(lat, lon).then(data => {
                setWeatherInfo(data);
                fetchServices(lat, lon);
            }).catch((err) => {
                console.error("Weather fetch failed", err);
                setError(t('weather.error'));
            }).finally(() => {
                setIsLoading(false);
            });
        };

        const fetchServices = async (lat: number, lon: number) => {
            setIsSearchingServices(true);
            try {
                const results = await searchNearbyAgriculturalServices(lat, lon, language);
                setNearbyServices(results);
            } catch (err) {
                console.error(err);
            } finally {
                setIsSearchingServices(false);
            }
        };

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    fetchWeather(position.coords.latitude, position.coords.longitude);
                },
                () => {
                    console.warn("Geolocation failed. Using default location.");
                    fetchWeather(36.8065, 10.1815); // Tunis as requested by persona context often
                }
            );
        } else {
             console.warn("Geolocation not supported. Using default location.");
             fetchWeather(36.8065, 10.1815);
        }
    }, [t, language]);

    const formatHour = (dt: number) => {
        return new Date(dt * 1000).toLocaleTimeString(language, { hour: 'numeric', hour12: true });
    };

    const formatDay = (dt: number) => {
        return new Date(dt * 1000).toLocaleDateString(language, { weekday: 'short' });
    };

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="text-center p-10 h-screen flex flex-col justify-center bg-white dark:bg-gray-900">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-agrix-blue mx-auto"></div>
                    <p className="mt-4 text-agrix-gray-600 dark:text-agrix-gray-300 font-bold">{t('weather.loading')}</p>
                </div>
            );
        }

        if (error || !weatherInfo) {
            return <div className="text-center p-10 h-screen flex flex-col justify-center bg-white dark:bg-gray-900"><p className="text-red-500 font-bold">{error || t('weather.error')}</p></div>;
        }

        const { weatherData, location, sources } = weatherInfo;
        const { current, hourly, daily } = weatherData;
        const currentStyle = weatherStyles[current.weather[0].main] || weatherStyles.default;

        return (
            <div className="pb-20">
                <div className={`p-6 space-y-8 bg-gradient-to-br ${currentStyle.bg} rounded-b-[3rem] shadow-lg`}>
                    {/* Current Weather */}
                    <div className="text-center text-white dark:text-gray-900 pt-4">
                        <h2 className="text-2xl font-black tracking-tight">{location}</h2>
                        <p className="font-bold opacity-80 uppercase tracking-widest text-xs mt-1">{t('weather.subtitle')}</p>
                        <div className="w-32 h-32 mx-auto my-6 filter drop-shadow-lg flex items-center justify-center">
                            {React.cloneElement(currentStyle.icon, { className: 'w-full h-full' })}
                        </div>
                        <p className="text-8xl font-black leading-none">{Math.round(current.temp)}°</p>
                        <p className="text-xl font-bold capitalize mt-2">{current.weather[0].description}</p>
                        <p className="text-sm font-bold opacity-80 mt-1">{t('weather.feelsLike', { temp: Math.round(current.feels_like) })}</p>
                        
                        <div className="mt-8 flex justify-center gap-12 text-sm bg-white/20 backdrop-blur-md rounded-2xl p-4 max-w-xs mx-auto">
                            <div>
                                <p className="font-black text-lg">{Math.round(current.humidity)}%</p>
                                <p className="font-bold text-[10px] uppercase opacity-80">{t('weather.humidity')}</p>
                            </div>
                            <div className="w-px bg-white/20 h-8 self-center"></div>
                            <div>
                                <p className="font-black text-lg">{current.wind_speed.toFixed(1)} <span className="text-xs">km/h</span></p>
                                <p className="font-bold text-[10px] uppercase opacity-80">{t('weather.wind')}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-6 space-y-8 -mt-4">
                    {/* Grounding Sources Info */}
                    {sources && sources.length > 0 && (
                        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-sm flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <SparklesIcon className="w-4 h-4 text-agrix-green" />
                                <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Verified data from {sources.length} sources</span>
                            </div>
                            <div className="flex -space-x-2">
                                {sources.slice(0, 3).map((s, i) => (
                                    <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="w-6 h-6 rounded-full bg-agrix-green border-2 border-white dark:border-gray-800 flex items-center justify-center text-[10px] font-bold text-white shadow-sm hover:z-10 transition-transform hover:scale-110">
                                        {i + 1}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Hourly Forecast */}
                    <div className="bg-white dark:bg-agrix-gray-800 p-5 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700">
                        <h3 className="font-black text-gray-800 dark:text-gray-200 mb-4 px-2 uppercase tracking-wide text-xs">{t('weather.hourly')}</h3>
                        <div className="flex overflow-x-auto gap-4 pb-2 scrollbar-hide">
                            {hourly.map((hour, index) => {
                                const hourStyle = weatherStyles[hour.weather[0].main] || weatherStyles.default;
                                return (
                                    <div key={hour.dt} className="flex-shrink-0 flex flex-col items-center gap-2 p-3 w-20 rounded-2xl bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                                        <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase">{index === 0 ? t('weather.now') : formatHour(hour.dt)}</p>
                                        <div className={`w-10 h-10 ${hourStyle.text}`}>{React.cloneElement(hourStyle.icon, { className: 'w-full h-full' })}</div>
                                        <p className="text-lg font-black text-gray-800 dark:text-gray-200">{Math.round(hour.temp)}°</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Maps Grounding Section: Local Agricultural Services */}
                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 p-6 rounded-[2rem] shadow-soft border border-indigo-100 dark:border-indigo-800/30 overflow-hidden relative">
                         <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                         
                         <div className="flex items-center justify-between mb-4 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-500/30">
                                    <MapIcon className="w-6 h-6"/>
                                </div>
                                <h3 className="font-black text-gray-900 dark:text-white">{t('weather.nearbyServices')}</h3>
                            </div>
                            <button 
                                onClick={() => navigate('explore')}
                                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline"
                            >
                                Explore More <ChevronRightIcon className="w-4 h-4"/>
                            </button>
                         </div>

                         {isSearchingServices ? (
                            <div className="py-6 flex flex-col items-center justify-center">
                                <div className="animate-pulse flex space-x-2 mb-2">
                                    <div className="h-2 w-2 bg-indigo-400 rounded-full"></div>
                                    <div className="h-2 w-2 bg-indigo-400 rounded-full"></div>
                                    <div className="h-2 w-2 bg-indigo-400 rounded-full"></div>
                                </div>
                                <p className="text-sm font-bold text-indigo-400 animate-pulse">{t('weather.findingServices')}</p>
                            </div>
                         ) : nearbyServices ? (
                            <div className="space-y-4 relative z-10">
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed italic border-l-4 border-indigo-400 pl-4 py-1">
                                    {nearbyServices.text}
                                </p>
                                
                                {nearbyServices.links.length > 0 && (
                                    <div className="grid grid-cols-1 gap-2 mt-4">
                                        {nearbyServices.links.slice(0, 3).map((link, idx) => (
                                            <a 
                                                key={idx} 
                                                href={link.uri} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between p-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl border border-white dark:border-gray-700 hover:shadow-md transition-all group"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-lg group-hover:scale-110 transition-transform">
                                                        <MapIcon className="w-4 h-4"/>
                                                    </div>
                                                    <span className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[200px]">{link.title}</span>
                                                </div>
                                                <ChevronRightIcon className="w-4 h-4 text-gray-400"/>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                         ) : null}
                    </div>

                    {/* Daily Forecast */}
                    <div className="bg-white dark:bg-agrix-gray-800 p-5 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700">
                        <h3 className="font-black text-gray-800 dark:text-gray-200 mb-4 px-2 uppercase tracking-wide text-xs">{t('weather.daily')}</h3>
                        <div className="space-y-2">
                            {daily.map(day => {
                                 const dayStyle = weatherStyles[day.weather[0].main] || weatherStyles.default;
                                 return(
                                    <div key={day.dt} className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <p className="font-bold text-gray-700 dark:text-gray-300 w-1/4 text-sm">{formatDay(day.dt)}</p>
                                        <div className={`w-8 h-8 mx-4 ${dayStyle.text}`}>{React.cloneElement(dayStyle.icon, { className: 'w-full h-full' })}</div>
                                        <div className="flex items-center gap-3 w-1/2">
                                            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 w-6">{Math.round(day.temp.min)}°</p>
                                            <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                                <div className="h-full bg-gradient-to-r from-blue-400 to-orange-500 rounded-full w-full opacity-60"></div>
                                            </div>
                                            <p className="font-black text-gray-800 dark:text-gray-200 w-6 text-right text-sm">{Math.round(day.temp.max)}°</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="bg-agrix-gray-50 dark:bg-gray-900 min-h-screen">
            <header className="bg-white/40 dark:bg-agrix-gray-800/40 backdrop-blur-xl p-4 flex items-center gap-4 sticky top-0 z-30 border-b border-white/20">
                <button onClick={() => navigate('dashboard')} className="p-2.5 rounded-full bg-white dark:bg-gray-800 text-gray-800 dark:text-white shadow-sm hover:bg-gray-100 transition-all">
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-agrix-gray-900 dark:text-white tracking-tight">{t('weather.title')}</h1>
            </header>
            <div className="bg-transparent">
                {renderContent()}
            </div>
        </div>
    );
};

export default WeatherScreen;
