
import { GoogleGenAI, Type, Modality } from '@google/genai';
import type { Language, WeatherData, Plant } from '../types';

// Safe access to API Key
const getApiKey = () => {
    try {
        // Check if process is defined before accessing .env to avoid ReferenceError
        if (typeof process !== 'undefined' && process.env) {
            return process.env.API_KEY || '';
        }
        return '';
    } catch (e) {
        console.warn("Error accessing process.env, falling back to empty string.");
        return '';
    }
};

const apiKey = getApiKey();

// Helper to parse data URL
const parseDataUrl = (dataUrl: string) => {
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) {
        throw new Error("Invalid base64 image string format");
    }
    const mimeType = match[1];
    const data = match[2];
    return { mimeType, data };
}

// Helper to compress image
export const compressImage = (base64Str: string, maxWidth = 800, maxHeight = 800): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64Str;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > maxWidth) {
                    height *= maxWidth / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width *= maxHeight / height;
                    height = maxHeight;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(img, 0, 0, width, height);
                // Compress to JPEG at 0.7 quality
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            } else {
                // Fallback to original if context fails
                resolve(base64Str);
            }
        };
        img.onerror = () => {
            // Fallback to original if loading fails
            resolve(base64Str);
        };
    });
};

// FIX: Update to 'gemini-3-flash-preview' for plant identification task
export const identifyPlant = async (imageBase64: string, language: Language): Promise<{ commonName: string; species: string; plantPart: string }> => {
    console.log(`Identifying plant from image with Gemini in ${language}...`);
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() }); // Use fresh key
        
        // Compress image to avoid payload limits/timeouts
        const compressedImage = await compressImage(imageBase64);
        const { mimeType, data } = parseDataUrl(compressedImage);

        const langMap: { [key in Language]: string } = {
            en: 'English',
            fr: 'French',
            ar: 'Arabic',
        };
        const targetLanguage = langMap[language] || 'English';

        const imagePart = { inlineData: { mimeType, data } };
        const textPart = { text: `Identify the plant in this image. Provide its common name in ${targetLanguage}, its scientific name (species), and the most prominent plant part visible. The plant part must be one of the following: 'Leaf', 'Flower', 'Fruit', 'Bark'.` };

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        commonName: { type: Type.STRING, description: 'The common name of the plant.' },
                        species: { type: Type.STRING, description: 'The scientific name (species) of the plant.' },
                        plantPart: {
                            type: Type.STRING,
                            description: "The most prominent plant part visible. Choose from 'Leaf', 'Flower', 'Fruit', or 'Bark'."
                        },
                    },
                    required: ['commonName', 'species', 'plantPart'],
                },
            },
        });

        const result = JSON.parse(response.text);
        console.log("Plant identification result:", result);
        return result;
    } catch (error) {
        console.error("Error identifying plant:", error);
        return { commonName: 'Identification Failed', species: 'Please try again', plantPart: 'Leaf' };
    }
};

// FIX: Update to 'gemini-3-flash-preview' for plant diagnosis task
export const diagnosePlantIssue = async (imageBase64: string, language: Language): Promise<{ issue: string; recommendations: string[] }> => {
    console.log(`Diagnosing plant issue from image with Gemini in ${language}...`);
     try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });
        
        // Compress image to avoid payload limits/timeouts
        const compressedImage = await compressImage(imageBase64);
        const { mimeType, data } = parseDataUrl(compressedImage);

        const langMap: { [key in Language]: string } = {
            en: 'English',
            fr: 'French',
            ar: 'Arabic',
        };
        const targetLanguage = langMap[language] || 'English';

        const imagePart = { inlineData: { mimeType, data } };
        const textPart = { text: `Diagnose the issue with the plant in the image. Identify the potential disease or problem and provide a list of actionable recommendations for treatment. Respond entirely in ${targetLanguage}.` };
        
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        issue: { type: Type.STRING, description: 'The name of the plant disease or issue.' },
                        recommendations: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: 'A list of actionable steps for treatment.'
                        },
                    },
                    required: ['issue', 'recommendations'],
                },
            },
        });

        const result = JSON.parse(response.text);
        console.log("Plant diagnosis result:", result);
        return result;
    } catch (error) {
        console.error("Error diagnosing plant issue:", error);
        return {
            issue: 'Diagnosis Failed',
            recommendations: [
                'Could not analyze the image.',
                'Please try again with a clearer picture.',
                'Ensure the affected area is well-lit and in focus.'
            ]
        };
    }
};

// FIX: Update to 'gemini-3-flash-preview' for care recommendations task
export const getCareRecommendations = async (plant: Plant, sensorData: any, weatherData: WeatherData | null, language: Language): Promise<string[]> => {
    console.log(`Getting care recommendations for ${plant.name} with sensor and weather data in ${language}...`);
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });

        const langMap: { [key in Language]: string } = {
            en: 'English',
            fr: 'French',
            ar: 'Arabic',
        };
        const targetLanguage = langMap[language] || 'English';

        const weatherSummary = weatherData 
            ? `The upcoming weather forecast is: ${JSON.stringify({ current: weatherData.current, daily: weatherData.daily.slice(0, 3) })}.`
            : 'No weather data is available.';

        // Enhanced prompt for precise irrigation
        const prompt = `
            Act as an expert agronomist specializing in water conservation and precision irrigation.
            Create a precise irrigation schedule and general care plan for the following plant.
            
            **Context:**
            - Plant: ${plant.name} (${plant.species})
            - Soil Type: ${plant.soilType || 'Unknown (assume Loamy)'}
            - Sunlight: ${plant.sunlight}
            - Current Sensor Readings: ${JSON.stringify(sensorData) || 'None provided'}
            - Weather Forecast: ${weatherSummary}
            
            **Goal:**
            Provide 2-3 specific, actionable recommendations. 
            Critically analyze the Soil Type's water retention (e.g., Clay holds water, Sandy drains fast) combined with the Weather Forecast to save water.
            
            **Requirements:**
            1. CALCULATE a specific irrigation action. If it's going to rain, say "Do not water". If soil is moist and type is Clay, say "Wait X days".
            2. If watering is needed, specify an approximate volume (e.g., "Give 200ml" or "Water deeply until drainage").
            3. Include one general health tip based on the species.
            
            Respond entirely in ${targetLanguage}.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        recommendations: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: 'A list of precise care recommendations.'
                        }
                    },
                    required: ['recommendations'],
                },
            },
        });

        const result = JSON.parse(response.text).recommendations;
        console.log("Care recommendations:", result);
        return result;
    } catch (error) {
        console.error(`Error getting care recommendations for ${plant.name}:`, error);
        return [
            `Could not fetch recommendations for ${plant.name}.`,
            'Check your connection and try again.'
        ];
    }
};

/**
 * Searches for nearby agricultural services using Maps Grounding.
 * FIX: Maintaining 'gemini-2.5-flash' for maps grounding as per instructions.
 */
export const searchNearbyAgriculturalServices = async (
    lat: number, 
    lon: number, 
    language: Language,
    queryOverride?: string
): Promise<{ text: string, links: { title: string, uri: string }[] }> => {
    console.log(`Searching nearby services at ${lat}, ${lon}...`);
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });
        
        const langMap: { [key in Language]: string } = {
            en: 'English',
            fr: 'French',
            ar: 'Arabic',
        };
        const targetLanguage = langMap[language] || 'English';
        
        const prompt = queryOverride || `Find nearby garden centers, nurseries, and agricultural supply stores. Provide a brief summary of what's available nearby in ${targetLanguage}.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: {
                    retrievalConfig: {
                        latLng: {
                            latitude: lat,
                            longitude: lon
                        }
                    }
                }
            },
        });

        const text = response.text || '';
        const links: { title: string, uri: string }[] = [];

        // Extract Map links from grounding chunks
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (groundingChunks) {
            groundingChunks.forEach((chunk: any) => {
                if (chunk.maps?.uri) {
                    links.push({
                        title: chunk.maps.title || 'Location',
                        uri: chunk.maps.uri
                    });
                }
            });
        }

        return { text, links };
    } catch (error) {
        console.error("Maps grounding failed:", error);
        return { 
            text: "Could not find nearby services at this time. Please check your connection and location permissions.", 
            links: [] 
        };
    }
};

// FIX: Update to 'gemini-2.5-flash-preview-tts' for text-to-speech task
export const generatePlantCareAudio = async (text: string): Promise<ArrayBuffer | null> => {
    console.log("Generating audio for care tips...");
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: { parts: [{ text: text }] },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) return null;

        const binaryString = atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};
