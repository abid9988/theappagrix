import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { LogoIcon, BellIcon, Cog6ToothIcon, CloudIcon, ThermometerIcon, BatteryIcon, PlusIcon, ChipIcon, UserGroupIcon, SunCloudIcon, CameraIcon, TractorIcon, SproutIcon, MapIcon, SparklesIcon } from '../components/icons';
import type { Plant, Land } from '../types';

const Header = () => {
    const { navigate } = useAppContext();
    const { t, language } = useI18n();

    const formattedDate = useMemo(() => {
        const now = new Date();
        const options: Intl.DateTimeFormatOptions = {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            hour12: true,
        };
        try {
          return new Intl.DateTimeFormat(language, options).format(now);
        } catch (e) {
          return new Intl.DateTimeFormat('en', options).format(now);
        }
    }, [language]);

    return (
        <header className="flex items-center justify-between p-6 md:px-8 pt-6 pb-4 bg-slate-50/80 dark:bg-gray-900/80 backdrop-blur-xl sticky top-0 z-20 transition-all">
            <div className="flex items-center gap-4">
                <div className="bg-gradient-to-tr from-agrix-green to-emerald-400 p-2.5 rounded-2xl text-white shadow-glow animate-float">
                     <LogoIcon className="w-7 h-7" />
                </div>
                <div>
                    <h1 className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight tracking-tight">{t('dashboard.title')}</h1>
                    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">{formattedDate}</p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <button className="p-3 rounded-full bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-all shadow-sm border border-gray-100 dark:border-gray-700 group">
                    <BellIcon className="w-6 h-6 group-hover:text-agrix-green transition-colors"/>
                </button>
                <button onClick={() => navigate('settings')} className="p-3 rounded-full bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-all shadow-sm border border-gray-100 dark:border-gray-700 hidden md:block group">
                    <Cog6ToothIcon className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500"/>
                </button>
            </div>
        </header>
    );
};

const MetricCard = ({ icon, label, value, subtext, gradient }: { icon: React.ReactElement<React.ComponentProps<'svg'>>, label: string, value: string, subtext: string, gradient: string }) => (
    <div className={`relative overflow-hidden p-3 rounded-2xl bg-gradient-to-br ${gradient} border border-white/20 shadow-sm hover:shadow-md transition-all duration-300 group`}>
        {/* Background Decorative Icon */}
        <div className="absolute -bottom-2 -right-2 opacity-10 rotate-12 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
             {React.cloneElement(icon, { className: 'w-16 h-16 fill-current' })}
        </div>
        
        <div className="relative z-10 flex items-center gap-3">
            <div className="p-2 bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-xl text-gray-900 dark:text-white shadow-sm ring-1 ring-white/30 shrink-0">
                {React.cloneElement(icon, { className: 'w-5 h-5' })}
            </div>
            
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide opacity-80 truncate">{label}</p>
                <div className="flex items-baseline gap-2">
                    <p className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-none">{value}</p>
                    <span className="text-[9px] font-bold text-gray-800 dark:text-gray-100 bg-white/30 dark:bg-black/20 px-1.5 py-0.5 rounded-full backdrop-blur-sm truncate max-w-full">
                        {subtext}
                    </span>
                </div>
            </div>
        </div>
    </div>
);

const ActionButton = ({ icon, label, onClick, colorClass }: { icon: React.ReactElement<React.ComponentProps<'svg'>>, label: string, onClick: () => void, colorClass: string }) => (
    <button
        onClick={onClick}
        className="group flex flex-col items-center justify-center gap-3 p-4 rounded-3xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-lg hover:border-transparent transition-all duration-300 relative overflow-hidden"
    >
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 ${colorClass} transition-opacity duration-300`}></div>
        <div className={`p-4 rounded-2xl ${colorClass} text-white shadow-lg shadow-current/20 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
            {React.cloneElement(icon, { className: 'w-6 h-6' })}
        </div>
        <p className="font-bold text-xs text-gray-600 dark:text-gray-300 text-center leading-tight group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{label}</p>
    </button>
);


const ActionsBar = () => {
    const { navigate } = useAppContext();
    const { t } = useI18n();
    return (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <ActionButton 
                icon={<PlusIcon />} 
                label={t('dashboard.actionAddPlant')}
                onClick={() => navigate('addPlant')}
                colorClass="bg-gradient-to-tr from-agrix-green to-emerald-500"
            />
            <ActionButton 
                icon={<ChipIcon />} 
                label={t('dashboard.actionSensors')}
                onClick={() => navigate('sensors')}
                colorClass="bg-gradient-to-tr from-blue-500 to-indigo-500"
            />
            <ActionButton 
                icon={<MapIcon />} 
                label={t('explore.title')}
                onClick={() => navigate('explore')}
                colorClass="bg-gradient-to-tr from-indigo-500 to-violet-500"
            />
            <ActionButton 
                icon={<UserGroupIcon />} 
                label={t('dashboard.actionCommunity')}
                onClick={() => navigate('community')}
                colorClass="bg-gradient-to-tr from-purple-500 to-pink-500"
            />
            <ActionButton 
                icon={<SunCloudIcon />} 
                label={t('dashboard.actionWeather')}
                onClick={() => navigate('weather')}
                colorClass="bg-gradient-to-tr from-orange-400 to-amber-500"
            />
        </div>
    );
};


const PlantCard: React.FC<{ plant: Plant }> = ({ plant }) => {
    const { navigate } = useAppContext();
    const { t } = useI18n();
    return (
        <div 
            onClick={() => navigate('plantDetail', { id: plant.id })} 
            className="group relative bg-white dark:bg-gray-800 p-3 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
        >
             {/* Hover gradient border effect */}
            <div className="absolute inset-0 rounded-[2rem] ring-2 ring-transparent group-hover:ring-agrix-green/20 transition-all duration-300 pointer-events-none"></div>

            <div className="flex items-center gap-5 p-2">
                <div className="relative shrink-0">
                     <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-md">
                        <img src={plant.imageUrls[0]} alt={plant.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"/>
                     </div>
                     <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-4 border-white dark:border-gray-800 flex items-center justify-center shadow-sm ${plant.sensorId ? 'bg-agrix-green text-white' : 'bg-amber-400 text-white'}`}>
                        {plant.sensorId ? <ChipIcon className="w-4 h-4"/> : <div className="w-2 h-2 bg-white rounded-full"></div>}
                     </div>
                </div>
                
                <div className="flex-1 min-w-0 py-1">
                    <div className="flex justify-between items-start">
                         <div>
                            <h3 className="font-extrabold text-lg text-gray-900 dark:text-white leading-tight mb-1 truncate group-hover:text-agrix-green transition-colors">{plant.name}</h3>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 italic truncate">{plant.species}</p>
                         </div>
                         <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate('plantDetail', { id: plant.id, action: 'diagnose' });
                            }}
                            className="p-2.5 bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl hover:bg-agrix-green hover:text-white transition-all shadow-sm"
                        >
                            <CameraIcon className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                         <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border ${plant.status === 'Active' ? 'bg-green-50 border-green-100 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400' : 'bg-gray-50 border-gray-100 text-gray-600'}`}>{t(`common.${plant.status.toLowerCase()}`)}</span>
                         <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border ${
                            plant.health === 'Good' ? 'bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400' : 
                            plant.health === 'Needs Attention' ? 'bg-amber-50 border-amber-100 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400' : 
                            'bg-red-50 border-red-100 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
                        }`}>
                            {t(`common.${plant.health.toLowerCase().replace(' ', '')}`)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

const LandCard: React.FC<{ land: Land }> = ({ land }) => {
    const { navigate } = useAppContext();
    const { t } = useI18n();
    return (
        <div 
            onClick={() => navigate('landDetail', { id: land.id })}
            className="relative overflow-hidden bg-white dark:bg-gray-800 rounded-[2rem] p-6 shadow-sm border border-gray-100 dark:border-gray-700 group hover:shadow-xl transition-all duration-300 cursor-pointer"
        >
             {/* Decorative Background */}
             <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100/50 dark:bg-amber-900/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none group-hover:scale-125 transition-transform duration-700"></div>

             <div className="relative z-10">
                 <div className="flex justify-between items-start mb-4">
                     <div>
                         <h3 className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">{land.name}</h3>
                         <span className="inline-block mt-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">
                             {t(`onboarding.${land.cropStrategy.toLowerCase()}`)}
                         </span>
                     </div>
                     <div className="p-3 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-2xl">
                         <TractorIcon className="w-6 h-6" />
                     </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4 mb-4">
                     <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-2xl">
                         <div className="flex items-center gap-2 mb-1">
                             <MapIcon className="w-4 h-4 text-gray-400"/>
                             <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t('dashboard.landSurface')}</p>
                         </div>
                         <p className="text-lg font-bold text-gray-900 dark:text-white">{land.surfaceArea} <span className="text-sm font-medium text-gray-500">{land.unit}</span></p>
                     </div>
                      <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-2xl">
                         <div className="flex items-center gap-2 mb-1">
                             <SproutIcon className="w-4 h-4 text-gray-400"/>
                             <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t('dashboard.landSoil')}</p>
                         </div>
                         <p className="text-lg font-bold text-gray-900 dark:text-white">{t(`onboarding.soil${land.soilType}`)}</p>
                     </div>
                 </div>

                 <div className="space-y-2">
                     <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{t('dashboard.landCrops')}</p>
                     <div className="flex flex-wrap gap-2">
                         {land.crops.map((crop, idx) => (
                             <span key={idx} className="px-3 py-1.5 bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30 text-green-700 dark:text-green-400 text-xs font-bold rounded-xl shadow-sm">
                                 {crop}
                             </span>
                         ))}
                     </div>
                 </div>
             </div>
        </div>
    );
};

const DashboardScreen: React.FC = () => {
    const { plants, lands, sensors, navigate } = useAppContext();
    const { t } = useI18n();
    const [sortOrder, setSortOrder] = useState('name-asc');
    
    // Determine view mode. 
    const isLandMode = lands.length > 0;

    const activeSensors = sensors.filter(s => s.status === 'Active');
    const [selectedSensorId, setSelectedSensorId] = useState(() => activeSensors[0]?.id || '');
    const selectedSensor = sensors.find(s => s.id === selectedSensorId);

    const sortedPlants = useMemo(() => {
        const sorted = [...plants];
        switch (sortOrder) {
            case 'name-asc':
                sorted.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'name-desc':
                sorted.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case 'health':
                const healthOrder = { 'Good': 0, 'Needs Attention': 1, 'Poor': 2 };
                sorted.sort((a, b) => healthOrder[a.health] - healthOrder[b.health]);
                break;
            case 'watered-newest':
                sorted.sort((a, b) => {
                    const dateA = a.lastWatered ? new Date(a.lastWatered).getTime() : 0;
                    const dateB = b.lastWatered ? new Date(b.lastWatered).getTime() : 0;
                    return dateB - dateA;
                });
                break;
            case 'watered-oldest':
                sorted.sort((a, b) => {
                    const dateA = a.lastWatered ? new Date(a.lastWatered).getTime() : Infinity;
                    const dateB = b.lastWatered ? new Date(b.lastWatered).getTime() : Infinity;
                    return dateA - dateB;
                });
                break;
            default:
                break;
        }
        return sorted;
    }, [plants, sortOrder]);

    const totalLandArea = useMemo(() => {
        return lands.reduce((acc, curr) => acc + curr.surfaceArea, 0);
    }, [lands]);
    
    const cropDiversityCount = useMemo(() => {
        const uniqueCrops = new Set<string>();
        lands.forEach(l => l.crops.forEach(c => uniqueCrops.add(c.toLowerCase())));
        return uniqueCrops.size;
    }, [lands]);


    return (
        <div className="flex bg-slate-50 dark:bg-gray-900 min-h-screen">
            <div className="flex-1">
                <Header />
                <main className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
                        {/* Sidebar */}
                        <div className="xl:col-span-1 space-y-8 xl:sticky xl:top-32">
                            <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl p-1 rounded-3xl shadow-sm border border-white/50 dark:border-gray-700">
                                <div className="p-5">
                                    <div className="flex items-center justify-between mb-4 px-1">
                                         <label htmlFor="sensor-select" className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            <ChipIcon className="w-4 h-4" />
                                            {t('dashboard.activeSensor')}
                                         </label>
                                         <div className="flex items-center gap-2">
                                            <span className="relative flex h-2.5 w-2.5">
                                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-agrix-green opacity-75"></span>
                                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-agrix-green"></span>
                                            </span>
                                            <span className="text-xs font-bold text-agrix-green">Live</span>
                                         </div>
                                    </div>
                                    <div className="relative">
                                         <select id="sensor-select" value={selectedSensorId} onChange={e => setSelectedSensorId(e.target.value)} className="w-full pl-5 pr-10 py-4 text-sm font-bold bg-slate-50 dark:bg-gray-900 text-gray-800 dark:text-white rounded-2xl appearance-none focus:outline-none focus:ring-2 focus:ring-agrix-green/50 border border-gray-200 dark:border-gray-700 transition-all cursor-pointer hover:border-agrix-green/30">
                                            {activeSensors.length > 0 ? (
                                                activeSensors.map(s => <option key={s.id} value={s.id}>{s.name} • {s.channel}</option>)
                                            ) : (
                                                <option value="">{t('dashboard.noSensor')}</option>
                                            )}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500">
                                            <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="space-y-3">
                                {isLandMode ? (
                                    <>
                                         <MetricCard 
                                            icon={<MapIcon />} 
                                            label={t('dashboard.totalArea')} 
                                            value={`${totalLandArea}`} 
                                            subtext={lands[0]?.unit || 'm²'} 
                                            gradient="from-emerald-100 to-teal-200 dark:from-emerald-900/40 dark:to-teal-900/40" 
                                        />
                                        <MetricCard 
                                            icon={<SproutIcon />} 
                                            label={t('dashboard.cropDiversity')} 
                                            value={`${cropDiversityCount}`} 
                                            subtext="Types" 
                                            gradient="from-amber-100 to-orange-200 dark:from-amber-900/40 dark:to-orange-900/40" 
                                        />
                                        <MetricCard 
                                            icon={<CloudIcon />} 
                                            label={t('dashboard.metricHumidity')} 
                                            value={`${selectedSensor?.airHumidity.toFixed(1) ?? '--'}%`} 
                                            subtext={`Optimal: 40-60%`} 
                                            gradient="from-cyan-100 to-blue-200 dark:from-cyan-900/40 dark:to-blue-900/40" 
                                        />
                                    </>
                                ) : (
                                    <>
                                        <MetricCard 
                                            icon={<CloudIcon />} 
                                            label={t('dashboard.metricHumidity')} 
                                            value={`${selectedSensor?.airHumidity.toFixed(1) ?? '--'}%`} 
                                            subtext={`Optimal: 40-60%`} 
                                            gradient="from-cyan-100 to-blue-200 dark:from-cyan-900/40 dark:to-blue-900/40" 
                                        />
                                        <MetricCard 
                                            icon={<ThermometerIcon />} 
                                            label={t('dashboard.metricTemp')} 
                                            value={`${selectedSensor?.airTemp.toFixed(1) ?? '--'}°C`} 
                                            subtext={`Optimal: 18-30°C`} 
                                            gradient="from-amber-100 to-orange-200 dark:from-amber-900/40 dark:to-orange-900/40" 
                                        />
                                        <MetricCard 
                                            icon={<BatteryIcon />} 
                                            label={t('dashboard.metricBattery')} 
                                            value={`${Math.round(selectedSensor?.battery ?? 0)}%`} 
                                            subtext={`Min: ${selectedSensor?.alertThresholds.battery ?? 20}%`} 
                                            gradient="from-emerald-100 to-green-200 dark:from-emerald-900/40 dark:to-green-900/40" 
                                        />
                                    </>
                                )}
                            </div>
                            <ActionsBar />
                        </div>
                        
                        {/* Main content */}
                        <div className="xl:col-span-2 space-y-6">
                             <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                                <div>
                                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                                        {isLandMode ? t('dashboard.myLands', { count: lands.length }) : t('dashboard.myPlants', { count: plants.length })}
                                    </h2>
                                    <p className="text-gray-500 dark:text-gray-400 font-medium mt-1">Manage and monitor your garden</p>
                                </div>
                                <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                                    <div className="relative w-full sm:w-auto group">
                                        <input type="text" placeholder={t('dashboard.searchPlaceholder')} className="pl-11 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-agrix-green/50 transition-all shadow-sm group-hover:shadow-md"/>
                                        <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3 transition-colors group-hover:text-agrix-green" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                    </div>
                                    {!isLandMode && (
                                        <div className="relative w-full sm:w-auto">
                                            <select 
                                                value={sortOrder}
                                                onChange={(e) => setSortOrder(e.target.value)}
                                                className="w-full sm:w-auto pl-4 pr-10 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-agrix-green/50 appearance-none cursor-pointer shadow-sm hover:shadow-md transition-all"
                                            >
                                                <option value="name-asc">{t('dashboard.sortNameAsc')}</option>
                                                <option value="name-desc">{t('dashboard.sortNameDesc')}</option>
                                                <option value="health">{t('dashboard.sortHealth')}</option>
                                                <option value="watered-newest">{t('dashboard.sortWateredNewest')}</option>
                                                <option value="watered-oldest">{t('dashboard.sortWateredOldest')}</option>
                                            </select>
                                             <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-gray-500">
                                                <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
                                            </div>
                                        </div>
                                    )}
                                    <button onClick={() => navigate('addPlant')} className="hidden md:flex items-center gap-2 px-6 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl text-sm font-bold hover:scale-105 active:scale-95 transition-all shadow-xl">
                                        <PlusIcon className="w-5 h-5"/> {t('dashboard.actionAddPlant')}
                                    </button>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-4 pb-24 md:pb-0">
                                {isLandMode ? (
                                    lands.length > 0 ? (
                                        lands.map(land => <LandCard key={land.id} land={land} />)
                                    ) : (
                                        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
                                            <p className="text-gray-500">{t('dashboard.noLands')}</p>
                                        </div>
                                    )
                                ) : (
                                    sortedPlants.length > 0 ? (
                                        sortedPlants.map(plant => <PlantCard key={plant.id} plant={plant} />)
                                    ) : (
                                        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
                                             <div className="w-20 h-20 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <SproutIcon className="w-10 h-10 text-gray-400" />
                                             </div>
                                            <p className="text-gray-500 font-medium">Your garden is empty.</p>
                                            <button onClick={() => navigate('addPlant')} className="mt-4 text-agrix-green font-bold hover:underline">Add your first plant</button>
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default DashboardScreen;