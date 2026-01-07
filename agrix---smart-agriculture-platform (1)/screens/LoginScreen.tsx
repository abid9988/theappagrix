import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { LogoIcon, IotSensorIcon, AiAnalyticsIcon, SmartCareIcon, GoogleIcon, ArrowRightIcon } from '../components/icons';

const LoginScreen: React.FC = () => {
    const { login, signup, loginWithGoogle } = useAppContext();
    const { t } = useI18n();
    const [isSignIn, setIsSignIn] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        
        let success = false;
        if (isSignIn) {
            success = await login(email, password);
            if (!success) {
                setError(t('login.errorInvalid'));
            }
        } else {
            if (!name || !email || !password) {
                setError(t('login.errorFields'));
                setIsLoading(false);
                return;
            }
            success = await signup({ name, email, password });
            if (!success) {
                setError(t('login.errorExists'));
            }
        }

        setIsLoading(false);
    }

    const handleGoogleLogin = async () => {
        setError('');
        setIsLoading(true);
        const success = await loginWithGoogle();
        if (!success) {
            setError(t('login.errorGoogle'));
            setIsLoading(false);
        }
        // On success, the component will unmount, so no need to setIsLoading(false)
    };
    
    const toggleForm = () => {
        setIsSignIn(!isSignIn);
        setError('');
        setName('');
        setEmail('');
        setPassword('');
    }

    return (
        <div className="flex min-h-screen bg-white dark:bg-gray-900 font-sans">
            {/* Left Panel - Immersive Image */}
            <div className="w-1/2 relative hidden md:flex flex-col justify-between p-12 text-white bg-cover bg-center overflow-hidden" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?q=80&w=2070&auto=format&fit=crop')" }}>
                <div className="absolute inset-0 bg-gradient-to-tr from-green-900/90 to-teal-900/40 mix-blend-multiply"></div>
                <div className="absolute inset-0 bg-black/20"></div>
                
                <div className="relative z-10 animate-fade-in">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="bg-white/20 backdrop-blur-md p-2 rounded-xl">
                             <LogoIcon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">AGRIX</h1>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 space-y-8">
                    <div>
                        <h2 className="text-5xl font-extrabold leading-tight tracking-tight mb-4" dangerouslySetInnerHTML={{ __html: t('login.title').replace(' ', '<br/>') }}></h2>
                        <p className="text-lg text-gray-200 max-w-md font-medium leading-relaxed">{t('login.subtitle')}</p>
                    </div>
                    
                    <div className="flex gap-3">
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 px-4 py-3 rounded-2xl text-sm font-semibold hover:bg-white/20 transition-colors cursor-default"><IotSensorIcon className="w-5 h-5" /> {t('login.featureIot')}</div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 px-4 py-3 rounded-2xl text-sm font-semibold hover:bg-white/20 transition-colors cursor-default"><AiAnalyticsIcon className="w-5 h-5" /> {t('login.featureAi')}</div>
                    </div>
                </div>

                <div className="relative z-10 bg-white/10 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex justify-around shadow-2xl">
                    <div className="text-center">
                        <p className="text-3xl font-bold">15K+</p>
                        <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mt-1">{t('login.statSensors')}</p>
                    </div>
                    <div className="w-px bg-white/20 h-12 self-center"></div>
                    <div className="text-center">
                        <p className="text-3xl font-bold">850K+</p>
                        <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mt-1">{t('login.statPlants')}</p>
                    </div>
                    <div className="w-px bg-white/20 h-12 self-center"></div>
                    <div className="text-center">
                        <p className="text-3xl font-bold text-green-400">99.8%</p>
                        <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mt-1">{t('login.statAccuracy')}</p>
                    </div>
                </div>
            </div>

            {/* Right Panel */}
            <div className="w-full md:w-1/2 flex items-center justify-center p-6 lg:p-12 relative">
                <div className="w-full max-w-md space-y-8">
                    <div className="text-center md:text-left">
                        <div className="md:hidden flex justify-center mb-6">
                            <LogoIcon className="w-12 h-12 text-agrix-green" />
                        </div>
                        <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">{isSignIn ? t('login.welcome') : t('login.createAccount')}</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">{isSignIn ? t('login.accessDashboard') : t('login.startJourney')}</p>
                    </div>
                    
                    <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-xl flex relative">
                        <button onClick={toggleForm} className={`w-1/2 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 relative z-10 ${isSignIn ? 'text-gray-900 dark:text-white shadow-sm bg-white dark:bg-gray-700' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}>
                            {t('login.signIn')}
                        </button>
                        <button onClick={toggleForm} className={`w-1/2 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 relative z-10 ${!isSignIn ? 'text-gray-900 dark:text-white shadow-sm bg-white dark:bg-gray-700' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}>
                            {t('login.signUp')}
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-5">
                            {!isSignIn && (
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder={t('login.namePlaceholder')} 
                                        value={name} 
                                        onChange={e => setName(e.target.value)} 
                                        className="w-full px-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-agrix-green/50 focus:bg-white dark:focus:bg-gray-900 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 font-medium transition-all outline-none" 
                                    />
                                </div>
                            )}
                            <input 
                                type="email" 
                                placeholder={t('login.emailPlaceholder')} 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                className="w-full px-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-agrix-green/50 focus:bg-white dark:focus:bg-gray-900 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 font-medium transition-all outline-none" 
                            />
                            <input 
                                type="password" 
                                placeholder={t('login.passwordPlaceholder')} 
                                value={password} 
                                onChange={e => setPassword(e.target.value)} 
                                required 
                                className="w-full px-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-agrix-green/50 focus:bg-white dark:focus:bg-gray-900 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 font-medium transition-all outline-none" 
                            />
                        </div>
                        
                         {error && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm font-medium rounded-xl text-center">
                                {error}
                            </div>
                         )}

                        <button type="submit" disabled={isLoading} className="w-full flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-agrix-green to-emerald-600 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                             {isLoading ? (
                                <>
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                <span>{t('common.processing')}</span>
                                </>
                            ) : (
                                <>
                                {isSignIn ? t('login.buttonAccess') : t('login.buttonCreate')} <ArrowRightIcon className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </form>
                    
                    <div className="flex items-center gap-4">
                        <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
                        <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">{t('common.or')}</span>
                        <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
                    </div>

                    <button onClick={handleGoogleLogin} disabled={isLoading} className="w-full flex items-center justify-center gap-3 py-3.5 border-2 border-gray-100 dark:border-gray-700 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-70 disabled:cursor-not-allowed group">
                        <GoogleIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{t('login.google')}</span>
                    </button>

                    <p className="text-xs text-center text-gray-400 dark:text-gray-500 leading-relaxed max-w-xs mx-auto">
                        {t('login.terms.part1')}
                        <a href="#" className="font-semibold text-agrix-green hover:underline">{t('login.terms.termsLink')}</a>
                        {t('login.terms.part2')}
                        <a href="#" className="font-semibold text-agrix-green hover:underline">{t('login.terms.privacyLink')}</a>
                        {t('login.terms.part3')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;