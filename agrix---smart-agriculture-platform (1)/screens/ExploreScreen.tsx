
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { searchNearbyAgriculturalServices } from '../services/geminiService';
// FIX: Removed non-existent Search icon from imports as it was not defined in icons.tsx
import { ArrowLeftIcon, MapIcon, SparklesIcon, ChevronRightIcon, TractorIcon, SproutIcon, BeakerIcon } from '../components/icons';

const ExploreScreen: React.FC = () => {
    const { navigate } = useAppContext();
    const { t, language } = useI18n();
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<{ text: string, links: { title: string, uri: string }[] } | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [location, setLocation] = useState<{ lat: number, lon: number } | null>(null);

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const loc = { lat: position.coords.latitude, lon: position.coords.longitude };
                    setLocation(loc);
                    handleSearch(loc, "garden centers and nurseries nearby");
                },
                () => {
                    const loc = { lat: 34.0522, lon: -118.2437 }; // Default LA
                    setLocation(loc);
                    handleSearch(loc, "garden centers and nurseries nearby");
                }
            );
        }
    }, []);

    const handleSearch = async (loc: { lat: number, lon: number }, query: string) => {
        setIsLoading(true);
        try {
            const data = await searchNearbyAgriculturalServices(loc.lat, loc.lon, language, query);
            setResults(data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleQuickSearch = (query: string) => {
        setSearchQuery(query);
        if (location) handleSearch(location, query);
    };

    const handleManualSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (location && searchQuery) handleSearch(location, searchQuery);
    };

    return (
        <div className="bg-slate-50 dark:bg-gray-900 min-h-screen font-sans">
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-4 flex items-center gap-4 sticky top-0 z-30 border-b border-gray-100 dark:border-gray-700">
                <button onClick={() => navigate('dashboard')} className="p-2.5 rounded-full bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white hover:bg-gray-100 transition-all">
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{t('explore.title')}</h1>
            </header>

            <main className="p-6 max-w-4xl mx-auto space-y-8 pb-24">
                {/* Search Bar */}
                <form onSubmit={handleManualSearch} className="relative group">
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('explore.searchPlaceholder')}
                        className="w-full pl-14 pr-6 py-5 bg-white dark:bg-gray-800 rounded-3xl border-2 border-transparent focus:border-indigo-400 dark:focus:border-indigo-500 shadow-soft focus:shadow-xl transition-all outline-none text-lg font-medium dark:text-white"
                    />
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 p-2 bg-indigo-500 text-white rounded-2xl shadow-lg shadow-indigo-500/30">
                        <MapIcon className="w-6 h-6" />
                    </div>
                </form>

                {/* Quick Filters */}
                <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-hide">
                    {[
                        { icon: <SproutIcon />, label: t('explore.nurseries'), query: "nurseries and garden centers nearby" },
                        { icon: <TractorIcon />, label: t('explore.supply'), query: "agricultural supply stores and farm equipment stores nearby" },
                        { icon: <BeakerIcon />, label: t('explore.labs'), query: "soil testing labs and agronomy services nearby" },
                        { icon: <SparklesIcon />, label: t('explore.specialists'), query: "irrigation specialists and landscaping services nearby" }
                    ].map((item, idx) => (
                        <button 
                            key={idx}
                            onClick={() => handleQuickSearch(item.query)}
                            className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 transition-all shrink-0 group"
                        >
                            <div className="text-indigo-500 group-hover:scale-110 transition-transform">{item.icon}</div>
                            <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{item.label}</span>
                        </button>
                    ))}
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                    {isLoading ? (
                        <div className="py-20 flex flex-col items-center">
                            <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-6"></div>
                            <p className="text-xl font-black text-gray-900 dark:text-white animate-pulse">{t('explore.searching')}</p>
                            <p className="text-gray-500 dark:text-gray-400 font-medium mt-2">{t('explore.searchingHint')}</p>
                        </div>
                    ) : results ? (
                        <div className="animate-fade-in space-y-8">
                             {/* AI Text Box */}
                             <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 p-8 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-800/30 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl -mr-10 -mt-10"></div>
                                <div className="flex items-center gap-3 mb-6">
                                    <SparklesIcon className="w-7 h-7 text-indigo-500"/>
                                    <h2 className="text-xl font-black text-indigo-950 dark:text-indigo-100 tracking-tight">{t('explore.aiInsights')}</h2>
                                </div>
                                <p className="text-lg font-medium text-gray-700 dark:text-gray-200 leading-relaxed">
                                    {results.text}
                                </p>
                             </div>

                             {/* Location Cards */}
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {results.links.map((link, idx) => (
                                    <a 
                                        key={idx} 
                                        href={link.uri} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700 hover:shadow-xl hover:-translate-y-1 transition-all group flex items-start gap-4"
                                    >
                                        <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-2xl group-hover:scale-110 group-hover:rotate-6 transition-transform shadow-sm">
                                            <MapIcon className="w-8 h-8"/>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-xl font-black text-gray-900 dark:text-white leading-tight mb-2 truncate group-hover:text-indigo-600 transition-colors">{link.title}</h3>
                                            <div className="flex items-center gap-2 text-indigo-500 font-bold text-xs uppercase tracking-widest">
                                                <span>View on Maps</span>
                                                <ChevronRightIcon className="w-4 h-4"/>
                                            </div>
                                        </div>
                                    </a>
                                ))}
                             </div>
                        </div>
                    ) : (
                        <div className="py-20 text-center opacity-50">
                            <MapIcon className="w-20 h-20 mx-auto text-gray-400 mb-4"/>
                            <p className="text-xl font-bold text-gray-500">{t('explore.idleState')}</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default ExploreScreen;
