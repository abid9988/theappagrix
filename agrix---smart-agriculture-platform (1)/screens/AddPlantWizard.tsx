import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, CameraIcon, UploadIcon, PlantIcon, XMarkIcon } from '../components/icons';
import { identifyPlant } from '../services/geminiService';
import type { Plant, Sensor } from '../types';

const plantParts = ['Leaf', 'Flower', 'Fruit', 'Bark'];

const StepIndicator: React.FC<{ currentStep: number }> = ({ currentStep }) => (
    <div className="flex items-center justify-center gap-2 mb-8">
        {[1, 2, 3].map(step => (
            <div key={step} className={`flex items-center justify-center w-8 h-8 rounded-full font-bold ${currentStep >= step ? 'bg-agrix-green text-white' : 'bg-agrix-gray-200 text-agrix-gray-500'}`}>
                {currentStep > step ? '✔' : step}
            </div>
        ))}
    </div>
);

const GardenBlueprintPreview: React.FC<{ plantData: any, sensors: any[], onConnectSensorClick: () => void }> = ({ plantData, sensors, onConnectSensorClick }) => {
    const { t } = useI18n();
    const selectedSensor = sensors.find(s => s.id === plantData.sensorId);
    return (
        <div className="bg-white dark:bg-agrix-gray-800 p-6 rounded-2xl shadow-sm">
            <h3 className="font-bold text-agrix-gray-700 dark:text-agrix-gray-300 mb-4">{t('addPlant.blueprintTitle')}</h3>
            <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mb-4">{t('addPlant.blueprintSubtitle')}</p>
            <div className="bg-agrix-gray-100 dark:bg-agrix-gray-700 p-4 rounded-xl">
                <div className="flex items-start gap-3">
                    {plantData.imageUrls && plantData.imageUrls.length > 0 ?
                        <img src={plantData.imageUrls[0]} alt="Plant" className="w-12 h-12 rounded-lg object-cover" />
                        :
                        <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center"><PlantIcon className="w-8 h-8 text-agrix-green" /></div>
                    }
                    <div>
                        <h4 className="font-semibold dark:text-white">{plantData.nickname || t('addPlant.blueprintNewPlant')}</h4>
                        <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400">{plantData.species || t('addPlant.blueprintSpecies')} - {t(`common.sunlight${plantData.sunlight.replace(' ', '').toLowerCase()}`)}</p>
                        <div className="mt-2 flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${plantData.sensorId ? 'bg-green-500' : 'bg-agrix-gray-400'}`}></span>
                            <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400">{selectedSensor ? selectedSensor.name : t('addPlant.noSensor')}</p>
                        </div>
                    </div>
                </div>
                <button onClick={onConnectSensorClick} className="w-full mt-4 text-sm font-semibold border-2 border-agrix-green text-agrix-green rounded-lg py-2 text-center hover:bg-agrix-green-light dark:hover:bg-agrix-green/10 transition-colors">
                    {plantData.sensorId ? t('addPlant.changeSensor') : t('addPlant.blueprintConnectSensor')}
                </button>
            </div>
        </div>
    );
};

const SensorSelectionModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    sensors: Sensor[];
    onSelect: (sensorId: string) => void;
    currentSensorId: string | null;
}> = ({ isOpen, onClose, sensors, onSelect, currentSensorId }) => {
    const { t } = useI18n();
    const [selectedId, setSelectedId] = useState<string | null>(currentSensorId);

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (selectedId) {
            onSelect(selectedId);
        }
        onClose();
    }
    
    const availableSensors = sensors.filter(s => !s.linked || s.id === currentSensorId);

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" aria-modal="true">
            <div className="bg-white dark:bg-agrix-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6 relative">
                <button onClick={onClose} className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                    <XMarkIcon className="w-6 h-6 text-gray-600 dark:text-agrix-gray-300"/>
                </button>
                <h2 className="text-xl font-bold text-agrix-gray-900 dark:text-white mb-2">{t('addPlant.selectSensorTitle')}</h2>
                <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mb-4">{t('addPlant.selectSensorSubtitle')}</p>
                
                <div className="space-y-2 max-h-60 overflow-y-auto">
                    {availableSensors.length > 0 ? availableSensors.map(sensor => (
                        <div 
                            key={sensor.id}
                            onClick={() => setSelectedId(sensor.id)}
                            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${selectedId === sensor.id ? 'bg-agrix-green-light dark:bg-agrix-green/20 border-agrix-green' : 'border-agrix-gray-200 dark:border-agrix-gray-600'} border-2`}
                        >
                            <div className="dark:text-white">
                                <p className="font-semibold">{sensor.name}</p>
                                <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400">{sensor.channel}</p>
                            </div>
                            {selectedId === sensor.id && <CheckCircleIcon className="w-6 h-6 text-agrix-green" />}
                        </div>
                    )) : (
                        <p className="text-center text-agrix-gray-500 dark:text-agrix-gray-400 py-4">{t('addPlant.noAvailableSensors')}</p>
                    )}
                </div>

                <div className="flex justify-end gap-3 mt-6">
                    <button onClick={onClose} className="px-4 py-2 text-agrix-gray-600 dark:text-agrix-gray-300 font-semibold hover:bg-agrix-gray-200 dark:hover:bg-agrix-gray-700 rounded-lg">{t('common.cancel')}</button>
                    <button onClick={handleConfirm} disabled={!selectedId} className="px-4 py-2 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark disabled:bg-agrix-gray-300">
                        {t('addPlant.connectButton')}
                    </button>
                </div>
            </div>
        </div>
    );
}


const AddPlantWizard: React.FC = () => {
    const { navigate, addPlant, sensors, updateSensor } = useAppContext();
    const { t, language } = useI18n();
    const [step, setStep] = useState(1);
    const [plantData, setPlantData] = useState({
        imageUrls: [] as string[],
        plantPart: 'Leaf',
        nickname: '',
        species: '',
        area: '',
        location: '',
        potSize: 'Medium',
        sunlight: 'Low Light',
        soilType: 'Loamy', // Default soil
        sensorId: null as string | null,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [isSensorModalOpen, setIsSensorModalOpen] = useState(false);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const imageUrl = event.target?.result as string;
                if (!imageUrl) return;

                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    const size = 512;
                    canvas.width = size;
                    canvas.height = size;

                    const sourceX = img.width > img.height ? (img.width - img.height) / 2 : 0;
                    const sourceY = img.height > img.width ? (img.height - img.width) / 2 : 0;
                    const sourceSize = Math.min(img.width, img.height);
                    
                    ctx!.drawImage(img, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size);
                    
                    const finalImageUrl = canvas.toDataURL('image/jpeg', 0.9);

                    const isFirstImage = plantData.imageUrls.length === 0;
                    setPlantData(prev => ({ ...prev, imageUrls: [...prev.imageUrls, finalImageUrl] }));
        
                    if (isFirstImage) {
                        setIsLoading(true);
                        identifyPlant(finalImageUrl, language).then(result => {
                            const suggestedPart = plantParts.find(p => result.plantPart.toLowerCase().includes(p.toLowerCase())) || 'Leaf';
                            setPlantData(prev => ({
                                ...prev,
                                nickname: result.commonName,
                                species: result.species,
                                plantPart: suggestedPart,
                            }));
                        }).finally(() => {
                            setIsLoading(false);
                        });
                    }
                };
                img.src = imageUrl;
            };
            reader.readAsDataURL(e.target.files[0]);
            e.target.value = '';
        }
    };

    const handleRemoveImage = (indexToRemove: number) => {
        setPlantData(prev => ({
            ...prev,
            imageUrls: prev.imageUrls.filter((_, index) => index !== indexToRemove)
        }));
    };
    
    const handleFinish = () => {
        const newPlantData: Omit<Plant, 'id' | 'userId'> = {
            name: plantData.nickname || 'New Plant',
            species: plantData.species,
            sunlight: plantData.sunlight as 'Full Sun' | 'Partial Sun' | 'Low Light',
            soilType: plantData.soilType as any,
            status: 'Active' as 'Active' | 'Inactive',
            sensorId: plantData.sensorId,
            imageUrls: plantData.imageUrls,
            health: 'Good' as 'Good',
            lastWatered: new Date().toISOString(),
            lastFertilized: new Date().toISOString(),
            reminders: {
                watering: { enabled: true, frequency: 7 },
                fertilizing: { enabled: true, frequency: 1 },
            },
        };
        addPlant(newPlantData);

        if (plantData.sensorId) {
            const sensorToUpdate = sensors.find(s => s.id === plantData.sensorId);
            if (sensorToUpdate) {
                updateSensor({ ...sensorToUpdate, linked: true });
            }
        }
    };

    return (
        <div className="bg-agrix-gray-100 dark:bg-agrix-gray-900 min-h-screen">
            <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center gap-4 sticky top-0 z-10">
                 <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                    <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-white" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-white">{t('addPlant.title')}</h1>
                    <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400">{t('addPlant.subtitle')}</p>
                </div>
            </header>

            <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 bg-white dark:bg-agrix-gray-800 p-6 md:p-8 rounded-2xl shadow-sm">
                    <StepIndicator currentStep={step} />
                    
                    {step === 1 && (
                        <div>
                            <h2 className="text-lg font-bold mb-2 dark:text-white">{t('addPlant.step1Title')}</h2>
                            <p className="text-sm text-agrix-gray-500 dark:text-agrix-gray-400 mb-4">{t('addPlant.step1Subtitle')}</p>
                            <div className="border-2 border-dashed border-agrix-gray-300 rounded-xl p-6 text-center min-h-[196px] flex items-center justify-center">
                                {plantData.imageUrls.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center">
                                        <CameraIcon className="w-12 h-12 text-agrix-gray-400" />
                                        <p className="mt-2 text-agrix-gray-600 dark:text-agrix-gray-300">{t('addPlant.dropzoneMessage')}</p>
                                        <p className="text-xs text-agrix-gray-400 dark:text-agrix-gray-500">{t('addPlant.dropzoneHint')}</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-4 w-full">
                                        {plantData.imageUrls.map((url, index) => (
                                            <div key={index} className="relative group aspect-square">
                                                <img src={url} alt={`Plant image ${index + 1}`} className="w-full h-full object-cover rounded-lg" />
                                                <button
                                                    onClick={() => handleRemoveImage(index)}
                                                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    aria-label="Remove image"
                                                >
                                                    <XMarkIcon className="w-4 h-4" />
                                                </button>
                                                {index === 0 && (
                                                     <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs text-center py-0.5 rounded-b-lg">{t('addPlant.primaryPhoto')}</div>
                                                )}
                                                {index === 0 && isLoading && (
                                                    <div className="absolute inset-0 bg-white/80 dark:bg-agrix-gray-800/80 flex flex-col items-center justify-center rounded-lg">
                                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-agrix-green"></div>
                                                        <p className="text-xs mt-2 dark:text-white">{t('addPlant.identifying')}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col sm:flex-row justify-center gap-4 mt-4">
                                <label className="flex items-center justify-center gap-2 px-6 py-2 border-2 border-agrix-green rounded-lg text-agrix-green font-semibold cursor-pointer hover:bg-agrix-green-light dark:hover:bg-agrix-green/10"><CameraIcon className="w-5 h-5"/> {t('addPlant.takePhoto')} <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} /></label>
                                <label className="flex items-center justify-center gap-2 px-6 py-2 border-2 border-agrix-green rounded-lg text-agrix-green font-semibold cursor-pointer hover:bg-agrix-green-light dark:hover:bg-agrix-green/10"><UploadIcon className="w-5 h-5"/> {t('addPlant.upload')} <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} /></label>
                            </div>
                            <div className="mt-6">
                                <h3 className="text-md font-bold mb-2 dark:text-white">{t('addPlant.plantPart')}</h3>
                                <div className="flex flex-wrap gap-2">
                                    {plantParts.map(part => (
                                        <button key={part} onClick={() => setPlantData(p => ({...p, plantPart: part}))} className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${plantData.plantPart === part ? 'bg-agrix-green text-white' : 'bg-agrix-gray-200 text-agrix-gray-700 dark:bg-agrix-gray-700 dark:text-agrix-gray-200'}`}>{t(`addPlant.part${part}`)}</button>
                                    ))}
                                </div>
                            </div>
                            <button onClick={() => setStep(2)} disabled={plantData.imageUrls.length === 0 || isLoading} className="mt-8 float-end flex items-center gap-2 px-6 py-3 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark disabled:bg-agrix-gray-300 disabled:cursor-not-allowed">{t('common.continue')} <ArrowRightIcon className="w-5 h-5" /></button>
                        </div>
                    )}
                    
                    {step === 2 && (
                         <div>
                            <div className="mb-8">
                                <h2 className="text-lg font-bold dark:text-white">{t('addPlant.step2Nickname')}</h2>
                                <p className="text-sm text-agrix-gray-400 dark:text-agrix-gray-500 mb-2">{t('addPlant.step2NicknameHint')}</p>
                                <input type="text" value={plantData.nickname} onChange={e => setPlantData(p => ({...p, nickname: e.target.value}))} placeholder={t('addPlant.step2NicknamePlaceholder')} className="w-full px-4 py-3 bg-agrix-gray-100 dark:bg-agrix-gray-700 dark:text-white border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg"/>
                            </div>
                            <div>
                                <h2 className="text-lg font-bold dark:text-white">{t('addPlant.step2Basics')}</h2>
                                <p className="text-sm text-agrix-gray-400 dark:text-agrix-gray-500 mb-2">{t('addPlant.step2BasicsHint')}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                     <input type="text" placeholder={t('addPlant.areaPlaceholder')} className="w-full px-4 py-3 bg-agrix-gray-100 dark:bg-agrix-gray-700 dark:text-white border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg"/>
                                     <input type="text" placeholder={t('addPlant.locationPlaceholder')} className="w-full px-4 py-3 bg-agrix-gray-100 dark:bg-agrix-gray-700 dark:text-white border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg"/>
                                </div>
                            </div>
                            <div className="mt-6">
                                <h2 className="text-lg font-bold dark:text-white">{t('addPlant.step2Sensor')}</h2>
                                <p className="text-sm text-agrix-gray-400 dark:text-agrix-gray-500 mb-2">{t('addPlant.step2SensorHint')}</p>
                                <select
                                    value={plantData.sensorId ?? ''}
                                    onChange={e => setPlantData(p => ({...p, sensorId: e.target.value || null}))}
                                    className="w-full px-4 py-3 bg-agrix-gray-100 dark:bg-agrix-gray-700 dark:text-white border border-agrix-gray-200 dark:border-agrix-gray-600 rounded-lg"
                                >
                                    <option value="">{t('addPlant.noSensor')}</option>
                                    {sensors.filter(s => !s.linked || s.id === plantData.sensorId).map(s => (
                                        <option key={s.id} value={s.id}>{s.name} - {s.channel}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex justify-between mt-8">
                                <button onClick={() => setStep(1)} className="px-6 py-3 text-agrix-gray-600 dark:text-agrix-gray-300 font-semibold hover:bg-agrix-gray-200 dark:hover:bg-agrix-gray-700 rounded-lg">{t('common.back')}</button>
                                <button onClick={() => setStep(3)} className="flex items-center gap-2 px-6 py-3 bg-agrix-green text-white rounded-lg font-semibold hover:bg-agrix-green-dark">{t('common.continue')} <ArrowRightIcon className="w-5 h-5"/></button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div>
                             <h2 className="text-lg font-bold dark:text-white">{t('addPlant.step3Title')}</h2>
                             <p className="text-sm text-agrix-gray-400 dark:text-agrix-gray-500 mb-4">{t('addPlant.step3Subtitle')}</p>
                             <div className="space-y-4">
                                <div>
                                    <label className="font-semibold block mb-2 dark:text-white">{t('addPlant.sunlightExposure')}</label>
                                    <div className="flex flex-wrap gap-2">
                                        {['Low Light', 'Partial Sun', 'Full Sun'].map(light => (
                                            <button key={light} onClick={() => setPlantData(p => ({...p, sunlight: light as any}))} className={`px-4 py-2 rounded-lg text-sm font-semibold ${plantData.sunlight === light ? 'bg-agrix-green text-white' : 'bg-agrix-gray-200 text-agrix-gray-700 dark:bg-agrix-gray-700 dark:text-agrix-gray-200'}`}>{t(`common.sunlight${light.replace(' ', '').toLowerCase()}`)}</button>
                                        ))}
                                    </div>
                                </div>
                                {/* Soil Type Selection */}
                                <div>
                                    <label className="font-semibold block mb-2 dark:text-white">{t('onboarding.soilType')}</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {['Clay', 'Sandy', 'Loamy', 'Silt', 'Peat', 'Chalky'].map((type) => (
                                            <button
                                                key={type}
                                                onClick={() => setPlantData(p => ({ ...p, soilType: type }))}
                                                className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all ${plantData.soilType === type ? 'bg-amber-100 border-amber-500 text-amber-800' : 'bg-white dark:bg-agrix-gray-700 border-agrix-gray-200 dark:border-agrix-gray-600 text-agrix-gray-600 dark:text-agrix-gray-300'}`}
                                            >
                                                {t(`onboarding.soil${type}`)}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                 <div>
                                    <label className="font-semibold block mb-2 dark:text-white">{t('addPlant.potSize')}</label>
                                    <div className="flex flex-wrap gap-2">
                                        {['Small', 'Medium', 'Large'].map(size => (
                                            <button key={size} onClick={() => setPlantData(p => ({...p, potSize: size}))} className={`px-4 py-2 rounded-lg text-sm font-semibold ${plantData.potSize === size ? 'bg-agrix-green text-white' : 'bg-agrix-gray-200 text-agrix-gray-700 dark:bg-agrix-gray-700 dark:text-agrix-gray-200'}`}>{t(`addPlant.pot${size}`)}</button>
                                        ))}
                                    </div>
                                </div>
                             </div>
                             <div className="flex justify-between mt-8">
                                <button onClick={() => setStep(2)} className="px-6 py-3 text-agrix-gray-600 dark:text-agrix-gray-300 font-semibold hover:bg-agrix-gray-200 dark:hover:bg-agrix-gray-700 rounded-lg">{t('common.back')}</button>
                                <button onClick={handleFinish} className="flex items-center gap-2 px-6 py-3 bg-agrix-blue text-white rounded-lg font-semibold hover:bg-blue-600">
                                    <CheckCircleIcon className="w-5 h-5"/> {t('addPlant.finishButton')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="lg:sticky top-24">
                    <GardenBlueprintPreview 
                        plantData={plantData} 
                        sensors={sensors} 
                        onConnectSensorClick={() => setIsSensorModalOpen(true)}
                    />
                </div>
            </div>
            
            <SensorSelectionModal 
                isOpen={isSensorModalOpen}
                onClose={() => setIsSensorModalOpen(false)}
                sensors={sensors}
                currentSensorId={plantData.sensorId}
                onSelect={(sensorId) => {
                    setPlantData(p => ({ ...p, sensorId }));
                }}
            />
        </div>
    );
};

export default AddPlantWizard;