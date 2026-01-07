
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { XMarkIcon, MicrophoneIcon, VideoCameraIcon } from '../components/icons';

// Base64 encoding/decoding helpers
function encode(bytes: Uint8Array) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

// Raw PCM audio decoding
async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


type TranscriptItem = {
    speaker: 'user' | 'model';
    text: string;
};

type SessionStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';


const LiveAssistantScreen: React.FC = () => {
    const { navigate } = useAppContext();
    const { t } = useI18n();

    const [status, setStatus] = useState<SessionStatus>('idle');
    const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoActive, setIsVideoActive] = useState(false);

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const outputGainNodeRef = useRef<GainNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const playingSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');
    const transcriptContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (transcriptContainerRef.current) {
            transcriptContainerRef.current.scrollTop = transcriptContainerRef.current.scrollHeight;
        }
    }, [transcript]);

    const stopPlayback = useCallback(() => {
        playingSourcesRef.current.forEach(source => {
            try {
                source.stop();
            } catch (e) {
                // Ignore errors if source is already stopped
            }
        });
        playingSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
    }, []);

    const stopConversation = useCallback(async () => {
        if (sessionPromiseRef.current) {
            try {
                const session = await sessionPromiseRef.current;
                session.close();
            } catch (e) {
                console.error("Error closing session:", e);
            } finally {
                sessionPromiseRef.current = null;
            }
        }
        
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
        }
        
        if (videoRef.current && videoRef.current.srcObject) {
             const stream = videoRef.current.srcObject as MediaStream;
             stream.getTracks().forEach(track => track.stop());
             videoRef.current.srcObject = null;
        }

        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            await inputAudioContextRef.current.close();
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            stopPlayback();
            await outputAudioContextRef.current.close();
        }

        setStatus('idle');
        setIsMuted(false);
        setIsVideoActive(false);
    }, [stopPlayback]);


    const startConversation = useCallback(async () => {
        if (status !== 'idle' && status !== 'error') return;

        setStatus('connecting');
        setTranscript([]);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            // FIX: Cast window to any to support webkitAudioContext for older browsers
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            inputAudioContextRef.current = new AudioContext({ sampleRate: 16000 });
            outputAudioContextRef.current = new AudioContext({ sampleRate: 24000 });
            outputGainNodeRef.current = outputAudioContextRef.current.createGain();
            outputGainNodeRef.current.connect(outputAudioContextRef.current.destination);

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: 'You are a friendly and helpful gardening assistant for the AGRIX app. You can see the user\'s video feed if they enable the camera. Keep your answers concise and helpful.',
                },
                callbacks: {
                    onopen: () => {
                        console.log('Session opened.');
                        setStatus('listening');
                        const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        mediaStreamSourceRef.current = source;

                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        const serverContent = message.serverContent;
                        if (!serverContent) return;

                        // Handle transcription
                        if (serverContent.inputTranscription) {
                            currentInputTranscriptionRef.current += serverContent.inputTranscription.text;
                        }
                        if (serverContent.outputTranscription) {
                            currentOutputTranscriptionRef.current += serverContent.outputTranscription.text;
                        }

                        if (serverContent.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current.trim();
                            const fullOutput = currentOutputTranscriptionRef.current.trim();
                            if (fullInput || fullOutput) {
                                setTranscript(prev => {
                                    const newTranscript = [...prev];
                                    if (fullInput) newTranscript.push({ speaker: 'user', text: fullInput });
                                    if (fullOutput) newTranscript.push({ speaker: 'model', text: fullOutput });
                                    return newTranscript;
                                });
                            }
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                        }
                        
                        // Handle audio playback safely
                        // Check if parts exist and aren't empty before trying to access them
                        const parts = serverContent.modelTurn?.parts;
                        if (parts) {
                            for (const part of parts) {
                                const base64Audio = part.inlineData?.data;
                                if (base64Audio && !isMuted) {
                                    setStatus('speaking');
                                    try {
                                        const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current!, 24000, 1);
                                        const source = outputAudioContextRef.current!.createBufferSource();
                                        source.buffer = audioBuffer;
                                        source.connect(outputGainNodeRef.current!);
                                        
                                        const currentTime = outputAudioContextRef.current!.currentTime;
                                        // Ensure we don't schedule in the past if playback fell behind
                                        if (nextStartTimeRef.current < currentTime) {
                                            nextStartTimeRef.current = currentTime;
                                        }

                                        source.start(nextStartTimeRef.current);
                                        nextStartTimeRef.current += audioBuffer.duration;
                                        playingSourcesRef.current.add(source);

                                        source.addEventListener('ended', () => {
                                            playingSourcesRef.current.delete(source);
                                            // Only set to listening if no other sources are playing and we haven't been stopped
                                            if (playingSourcesRef.current.size === 0) {
                                                // Check if status is still speaking to avoid overwriting error or idle states
                                                setStatus(prev => prev === 'speaking' ? 'listening' : prev);
                                            }
                                        });
                                    } catch (err) {
                                        console.error("Error processing audio chunk", err);
                                    }
                                }
                            }
                        }
                        
                        if (serverContent.interrupted) {
                            stopPlayback();
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        setStatus('error');
                        // Do not automatically stop, let user retry or allow transient errors to resolve if possible,
                        // but usually error event implies disconnection.
                        stopConversation();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log('Session closed.');
                        if (status !== 'error') {
                             setStatus('idle');
                        }
                    },
                },
            });

            await sessionPromiseRef.current;

        } catch (error) {
            console.error('Failed to start conversation:', error);
            setStatus('error');
        }
    }, [status, stopConversation, stopPlayback, isMuted]);

    const toggleVideo = async () => {
        if (isVideoActive) {
            // Stop video
            if (videoRef.current && videoRef.current.srcObject) {
                 const stream = videoRef.current.srcObject as MediaStream;
                 stream.getTracks().forEach(track => track.stop());
                 videoRef.current.srcObject = null;
            }
            setIsVideoActive(false);
        } else {
            // Start video
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: 'environment', width: 640, height: 480 } 
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setIsVideoActive(true);
            } catch (e) {
                console.error("Error accessing camera:", e);
            }
        }
    };

    // Effect to stream video frames
    useEffect(() => {
        let interval: any;
        if (isVideoActive && (status === 'listening' || status === 'speaking')) {
            interval = setInterval(() => {
                if (videoRef.current && canvasRef.current) {
                    const ctx = canvasRef.current.getContext('2d');
                    if (ctx) {
                        canvasRef.current.width = videoRef.current.videoWidth;
                        canvasRef.current.height = videoRef.current.videoHeight;
                        ctx.drawImage(videoRef.current, 0, 0);
                        const base64 = canvasRef.current.toDataURL('image/jpeg', 0.6).split(',')[1];
                        
                        sessionPromiseRef.current?.then(session => {
                             session.sendRealtimeInput({
                                media: { mimeType: 'image/jpeg', data: base64 }
                            });
                        });
                    }
                }
            }, 500); // 2 FPS
        }
        return () => clearInterval(interval);
    }, [isVideoActive, status]);

    useEffect(() => {
        // Cleanup on unmount
        return () => {
            stopConversation();
        };
    }, [stopConversation]);

    const handleMicClick = () => {
        if (status === 'idle' || status === 'error') {
            startConversation();
        } else {
            stopConversation();
        }
    };

    const statusText = {
        idle: t('liveAssistant.statusIdle'),
        connecting: t('liveAssistant.statusConnecting'),
        listening: t('liveAssistant.statusListening'),
        speaking: t('liveAssistant.statusSpeaking'),
        error: t('liveAssistant.statusError'),
    };

    return (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
            {/* Video Layer */}
            <div className="absolute inset-0 z-0">
                <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className={`w-full h-full object-cover transition-opacity duration-300 ${isVideoActive ? 'opacity-100' : 'opacity-0'}`} 
                />
                {!isVideoActive && <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-agrix-green-dark to-agrix-gray-900" />}
            </div>

            <header className="relative z-10 flex items-center justify-between p-4 text-white bg-gradient-to-b from-black/60 to-transparent">
                <div>
                    <h1 className="text-xl font-bold">{t('liveAssistant.title')}</h1>
                    <p className="text-sm opacity-80">{t('liveAssistant.subtitle')}</p>
                </div>
                 <button onClick={() => { stopConversation(); navigate('dashboard'); }} className="p-2 rounded-full hover:bg-white/10">
                    <XMarkIcon className="w-8 h-8"/>
                </button>
            </header>

            <main ref={transcriptContainerRef} className="relative z-10 flex-1 my-4 overflow-y-auto space-y-4 px-4 scrollbar-hide">
                {transcript.map((item, index) => (
                    <div key={index} className={`flex ${item.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-3 rounded-2xl backdrop-blur-md ${item.speaker === 'user' ? 'bg-agrix-blue/80 text-white rounded-br-none' : 'bg-black/50 text-white rounded-bl-none border border-white/10'}`}>
                           <p className="font-bold text-xs mb-1 opacity-70 uppercase tracking-wide">{item.speaker === 'user' ? t('liveAssistant.user') : t('liveAssistant.model')}</p>
                           <p className="text-sm md:text-base leading-relaxed">{item.text}</p>
                        </div>
                    </div>
                ))}
            </main>

            <footer className="relative z-10 p-6 flex flex-col items-center justify-end bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                <p className="h-6 text-white/90 font-semibold mb-6 drop-shadow-md">{statusText[status]}</p>
                
                <div className="flex items-center gap-8">
                     <button 
                        onClick={toggleVideo} 
                        className={`p-4 rounded-full transition-all ${isVideoActive ? 'bg-white text-agrix-gray-900' : 'bg-white/20 text-white hover:bg-white/30'}`}
                        disabled={status === 'idle' || status === 'error'}
                     >
                        <VideoCameraIcon className="w-6 h-6"/>
                    </button>

                    <div className="relative flex items-center justify-center">
                         <button onClick={handleMicClick} className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 z-10">
                             <MicrophoneIcon className={`w-10 h-10 transition-colors ${status === 'listening' || status === 'speaking' ? 'text-red-500' : 'text-agrix-green'}`} />
                         </button>
                        {(status === 'listening' || status === 'speaking') && (
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-4 border-agrix-green/50 rounded-full animate-pulse pointer-events-none"></div>
                        )}
                    </div>

                    <div className="w-14"></div> {/* Spacer to center the mic button */}
                </div>
            </footer>
            
            {/* Hidden Canvas for capture */}
            <canvas ref={canvasRef} className="hidden" />
        </div>
    );
};

export default LiveAssistantScreen;
