import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { MapIcon, PlantIcon, ArrowRightIcon, BeakerIcon } from '../components/icons';
import type { Land } from '../types';

type Step = 'selection' | 'land_details';

const OnboardingScreen: React.FC = () => {
    const { navigate, currentUser, addLand } = useAppContext();
    const { t } = useI18n();
    const [step, setStep] = useState<Step>('selection');
    
    // Land Form State
    const [surfaceArea, setSurfaceArea] = useState('');
    const [unit, setUnit] = useState<Land['unit']>('m2');
    const [soilType, setSoilType] = useState<Land['soilType']>('Loamy');
    const [cropStrategy, setCropStrategy] = useState<Land['cropStrategy']>('Polyculture');
    const [crops, setCrops] = useState('');

    const handlePlantSelection = () => {
        // User chose "Plant/Pot", proceeds to normal dashboard flow
        navigate('dashboard');
    };

    const handleLandSelection = () => {
        setStep('land_details');
    };

    const handleCreateWorkspace = async () => {
        if (!currentUser) return;

        const newLandData: Omit<Land, 'id' | 'userId'> = {
            name: 'My Field',
            surfaceArea: parseFloat(surfaceArea) || 0,
            unit,
            soilType,
            cropStrategy,
            crops: crops.split(',').map(c => c.trim()).filter(c => c.length > 0)
        };

        try {
            await addLand(newLandData);
            // navigate is handled inside addLand
        } catch (error) {
            console.error("Failed to save land details", error);
        }
    };

    const renderSelectionStep = () => (
        <div className="w-full max-w-4xl animate-fade-in">
            <h1 className="text-3xl md:text-4xl font-bold text-center text-agrix-gray-900 dark:text-white mb-4">{t('onboarding.welcome')}</h1>
            <p className="text-center text-agrix-gray-500 dark:text-agrix-gray-400 mb-10 max-w-md mx-auto">{t('onboarding.intro')}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Option 1: Plant */}
                <button 
                    onClick={handlePlantSelection}
                    className="group relative bg-white dark:bg-agrix-gray-800 p-8 rounded-[2rem] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-2 border-transparent hover:border-agrix-green text-left flex flex-col h-full"
                >
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-agrix-green rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <PlantIcon className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-agrix-gray-900 dark:text-white mb-2">{t('onboarding.optionPlantTitle')}</h3>
                    <p className="text-agrix-gray-500 dark:text-agrix-gray-400 font-medium leading-relaxed">{t('onboarding.optionPlantSubtitle')}</p>
                    <div className="mt-auto pt-6 flex items-center text-agrix-green font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                        {t('common.continue')} <ArrowRightIcon className="w-4 h-4 ml-2" />
                    </div>
                </button>

                {/* Option 2: Land */}
                <button 
                    onClick={handleLandSelection}
                    className="group relative bg-white dark:bg-agrix-gray-800 p-8 rounded-[2rem] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-2 border-transparent hover:border-agrix-blue text-left flex flex-col h-full"
                >
                    <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-agrix-blue rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <MapIcon className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-agrix-gray-900 dark:text-white mb-2">{t('onboarding.optionLandTitle')}</h3>
                    <p className="text-agrix-gray-500 dark:text-agrix-gray-400 font-medium leading-relaxed">{t('onboarding.optionLandSubtitle')}</p>
                    <div className="mt-auto pt-6 flex items-center text-agrix-blue font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                        {t('common.continue')} <ArrowRightIcon className="w-4 h-4 ml-2" />
                    </div>
                </button>
            </div>
        </div>
    );

    const renderLandDetailsStep = () => (
        <div className="w-full max-w-2xl bg-white dark:bg-agrix-gray-800 rounded-[2rem] shadow-xl p-8 md:p-10 animate-slide-up">
            <div className="text-center mb-8">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-agrix-blue rounded-full flex items-center justify-center mx-auto mb-4">
                    <MapIcon className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-agrix-gray-900 dark:text-white">{t('onboarding.landDetailsTitle')}</h2>
                <p className="text-agrix-gray-500 dark:text-agrix-gray-400">{t('onboarding.landDetailsSubtitle')}</p>
            </div>

            <div className="space-y-6">
                {/* Surface Area */}
                <div>
                    <label className="block text-sm font-bold text-agrix-gray-700 dark:text-agrix-gray-300 mb-2">{t('onboarding.surfaceArea')}</label>
                    <div className="flex gap-4">
                        <input 
                            type="number" 
                            value={surfaceArea}
                            onChange={(e) => setSurfaceArea(e.target.value)}
                            className="flex-1 px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-700 rounded-xl focus:ring-2 focus:ring-agrix-blue/50 outline-none dark:text-white"
                            placeholder="0"
                        />
                        <select 
                            value={unit}
                            onChange={(e) => setUnit(e.target.value as any)}
                            className="px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-700 rounded-xl font-bold outline-none dark:text-white"
                        >
                            <option value="m2">m²</option>
                            <option value="hectare">Hectare</option>
                            <option value="acre">Acre</option>
                        </select>
                    </div>
                </div>

                {/* Soil Type */}
                <div>
                    <label className="block text-sm font-bold text-agrix-gray-700 dark:text-agrix-gray-300 mb-2">{t('onboarding.soilType')}</label>
                    <div className="grid grid-cols-3 gap-2">
                        {['Clay', 'Sandy', 'Loamy', 'Silt', 'Peat', 'Chalky'].map((type) => (
                            <button
                                key={type}
                                onClick={() => setSoilType(type as any)}
                                className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all ${soilType === type ? 'bg-amber-100 border-amber-500 text-amber-800' : 'bg-white dark:bg-agrix-gray-700 border-agrix-gray-200 dark:border-agrix-gray-600 text-agrix-gray-600 dark:text-agrix-gray-300'}`}
                            >
                                {t(`onboarding.soil${type}`)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Crop Strategy */}
                <div>
                    <label className="block text-sm font-bold text-agrix-gray-700 dark:text-agrix-gray-300 mb-2">{t('onboarding.cropStrategy')}</label>
                    <div className="flex gap-4">
                        <button 
                            onClick={() => setCropStrategy('Monoculture')}
                            className={`flex-1 py-3 px-4 rounded-xl font-semibold border transition-all ${cropStrategy === 'Monoculture' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-agrix-gray-50 dark:bg-agrix-gray-900 border-transparent text-agrix-gray-600 dark:text-agrix-gray-300'}`}
                        >
                            {t('onboarding.monoculture')}
                        </button>
                        <button 
                             onClick={() => setCropStrategy('Polyculture')}
                             className={`flex-1 py-3 px-4 rounded-xl font-semibold border transition-all ${cropStrategy === 'Polyculture' ? 'bg-green-50 border-green-500 text-green-700' : 'bg-agrix-gray-50 dark:bg-agrix-gray-900 border-transparent text-agrix-gray-600 dark:text-agrix-gray-300'}`}
                        >
                            {t('onboarding.polyculture')}
                        </button>
                    </div>
                </div>

                {/* Crops */}
                <div>
                    <label className="block text-sm font-bold text-agrix-gray-700 dark:text-agrix-gray-300 mb-2">{t('onboarding.cropsLabel')}</label>
                    <input 
                        type="text" 
                        value={crops}
                        onChange={(e) => setCrops(e.target.value)}
                        placeholder={t('onboarding.cropsPlaceholder')}
                        className="w-full px-4 py-3 bg-agrix-gray-50 dark:bg-agrix-gray-900 border border-agrix-gray-200 dark:border-agrix-gray-700 rounded-xl focus:ring-2 focus:ring-agrix-blue/50 outline-none dark:text-white"
                    />
                </div>
            </div>

            <button 
                onClick={handleCreateWorkspace}
                disabled={!surfaceArea || !crops}
                className="w-full mt-8 py-4 bg-agrix-blue text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
            >
                {t('onboarding.createWorkspace')}
            </button>
        </div>
    );

    return (
        <div className="min-h-screen flex items-center justify-center bg-agrix-gray-100 dark:bg-agrix-gray-900 p-6">
            {step === 'selection' ? renderSelectionStep() : renderLandDetailsStep()}
        </div>
    );
};

export default OnboardingScreen;