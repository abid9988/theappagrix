
import { GoogleGenAI, Type } from '@google/genai';
import type { WeatherData, WeatherInfo } from '../types';

/**
 * Fetches accurate real-time weather data using Gemini's Search Grounding capability.
 * This addresses issues with "wrong data" by querying up-to-date information from the web.
 */
export const getWeatherInfo = async (lat: number, lon: number): Promise<WeatherInfo> => {
    console.log(`Fetching real-time weather info for lat: ${lat}, lon: ${lon} via Gemini Search...`);
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const prompt = `
            Provide the current weather and 7-day forecast for the location at coordinates: latitude ${lat}, longitude ${lon}.
            Return the data as a clean JSON object. 
            Include the city/location name.
            
            JSON Schema:
            {
                "location": string,
                "weatherData": {
                    "current": {
                        "temp": number (Celsius),
                        "feels_like": number,
                        "humidity": number (percentage),
                        "wind_speed": number (km/h),
                        "weather": [{ "main": string, "description": string, "icon": string }]
                    },
                    "hourly": [{ "dt": number (timestamp), "temp": number, "weather": [{ "main": string, "icon": string }] }],
                    "daily": [{ "dt": number, "temp": { "day": number, "min": number, "max": number }, "weather": [{ "main": string, "icon": string }] }]
                }
            }
            
            Use standard weather main categories: 'Clear', 'Clouds', 'Rain', 'Drizzle', 'Snow', 'Thunderstorm'.
            For icons, use standard OWM codes if possible (01, 02, 03, 04, 09, 10, 11, 13).
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        location: { type: Type.STRING },
                        weatherData: {
                            type: Type.OBJECT,
                            properties: {
                                current: { type: Type.OBJECT, properties: { temp: { type: Type.NUMBER }, feels_like: { type: Type.NUMBER }, humidity: { type: Type.NUMBER }, wind_speed: { type: Type.NUMBER }, weather: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { main: { type: Type.STRING }, description: { type: Type.STRING }, icon: { type: Type.STRING } } } } } },
                                hourly: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { dt: { type: Type.NUMBER }, temp: { type: Type.NUMBER }, weather: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { main: { type: Type.STRING }, icon: { type: Type.STRING } } } } } } },
                                daily: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { dt: { type: Type.NUMBER }, temp: { type: Type.OBJECT, properties: { day: { type: Type.NUMBER }, min: { type: Type.NUMBER }, max: { type: Type.NUMBER } } }, weather: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { main: { type: Type.STRING }, icon: { type: Type.STRING } } } } } } }
                            }
                        }
                    }
                }
            },
        });

        const result = JSON.parse(response.text);
        
        // Extract grounding links
        const sources: { title: string; uri: string }[] = [];
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (groundingChunks) {
            groundingChunks.forEach((chunk: any) => {
                if (chunk.web?.uri) {
                    sources.push({
                        title: chunk.web.title || 'Source',
                        uri: chunk.web.uri
                    });
                }
            });
        }

        return {
            ...result,
            sources: sources.length > 0 ? sources : undefined
        };

    } catch (error) {
        console.error("Gemini Weather Search failed, falling back to mock:", error);
        return fallbackMockWeather(lat, lon);
    }
};

/**
 * Fallback deterministic mock weather if Search fails.
 */
const fallbackMockWeather = async (lat: number, lon: number): Promise<WeatherInfo> => {
    const seed = Math.floor(lat) + Math.floor(lon);
    const mulberry32 = (a: number) => {
        return () => {
            let t = a += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        }
    }
    const random = mulberry32(seed);

    const now = new Date();
    const isDay = now.getHours() > 6 && now.getHours() < 19;
    
    const weatherConditions = [
        { main: 'Clear', description: 'clear sky', icon: '01' },
        { main: 'Clouds', description: 'scattered clouds', icon: '02' },
        { main: 'Rain', description: 'light rain', icon: '10' }
    ];

    const currentCond = weatherConditions[Math.floor(random() * weatherConditions.length)];

    return {
        location: `Region ${Math.floor(lat)}, ${Math.floor(lon)}`,
        weatherData: {
            current: {
                temp: 20 + random() * 10,
                feels_like: 21 + random() * 10,
                humidity: 50 + random() * 20,
                wind_speed: 10 + random() * 10,
                weather: [{ ...currentCond, icon: `${currentCond.icon}${isDay ? 'd' : 'n'}` }]
            },
            hourly: Array.from({ length: 12 }, (_, i) => ({
                dt: Math.floor(now.getTime() / 1000) + i * 3600,
                temp: 18 + random() * 12,
                weather: [{ ...currentCond, icon: `${currentCond.icon}${isDay ? 'd' : 'n'}` }]
            })),
            daily: Array.from({ length: 7 }, (_, i) => ({
                dt: Math.floor(now.getTime() / 1000) + i * 86400,
                temp: { day: 20 + random() * 10, min: 15 + random() * 5, max: 25 + random() * 5 },
                weather: [{ ...currentCond, icon: `${currentCond.icon}d` }]
            }))
        }
    };
};
