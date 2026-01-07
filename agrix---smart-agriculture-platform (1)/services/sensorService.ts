

import { fetchRealtimeData } from './ecowittService';
import type { Sensor } from '../types';

// The mock API returns sensor templates, not fully-formed Sensor objects with user IDs.
// So we'll use a type that omits the userId.
type SensorTemplate = Omit<Sensor, 'userId'>;

const toCelsius = (f: number) => (f - 32) * 5 / 9;

export const fetchSensorData = async (apiKey: string): Promise<SensorTemplate[]> => {
    try {
        // NOTE: In a multi-gateway setup, we might need to iterate over user's configured gateways.
        // For this implementation, we rely on the default/configured keys in ecowittService.
        const response = await fetchRealtimeData();
        const data = response.data;
        const sensors: SensorTemplate[] = [];

        // Helper to extract value safely
        const val = (obj: any) => obj && obj.value ? parseFloat(obj.value) : 0;
        
        // Helper to get indoor temp in Celsius (used as fallback for soil temp if missing)
        const indoorTempF = data.indoor?.temperature ? val(data.indoor.temperature) : 77;
        const indoorTempC = parseFloat(toCelsius(indoorTempF).toFixed(1));
        const indoorHumidity = data.indoor?.humidity ? val(data.indoor.humidity) : 50;

        // 1. Map Indoor Data
        if (data.indoor) {
            sensors.push({
                id: 'ECOWITT_INDOOR',
                name: 'Indoor Environment',
                channel: 'CH_IN',
                status: 'Active',
                linked: true,
                battery: 100, // Main powered usually
                lastUpdate: 'Just now',
                soilMoisture: 0,
                soilTemp: 0,
                airHumidity: indoorHumidity,
                airTemp: indoorTempC,
                alertThresholds: {
                    soilMoisture: { min: 0, max: 100 },
                    soilTemp: { min: 0, max: 100 },
                    battery: 20,
                },
            });
        }

        // 2. Map Outdoor Data
         if (data.outdoor) {
             const outdoorTempF = val(data.outdoor.temperature);
             const outdoorTempC = parseFloat(toCelsius(outdoorTempF).toFixed(1));
             
            sensors.push({
                id: 'ECOWITT_OUTDOOR',
                name: 'Outdoor Environment',
                channel: 'CH_OUT',
                status: 'Active',
                linked: true,
                battery: 100,
                lastUpdate: 'Just now',
                soilMoisture: 0,
                soilTemp: 0,
                airHumidity: val(data.outdoor.humidity),
                airTemp: outdoorTempC,
                alertThresholds: {
                    soilMoisture: { min: 0, max: 100 },
                    soilTemp: { min: 0, max: 100 },
                    battery: 20,
                },
            });
        }

        // 3. Map Soil Moisture Sensors (soil_ch1 to soil_ch8)
        for (let i = 1; i <= 8; i++) {
            const key = `soil_ch${i}`;
            const sensorData = data[key];
            if (sensorData) {
                // WH51 sends voltage in battery.soilmoisture_sensor_chX
                const batKey = `soilmoisture_sensor_ch${i}`;
                const voltage = data.battery && data.battery[batKey] ? val(data.battery[batKey]) : 1.5;
                const batteryPct = Math.min(100, Math.max(0, ((voltage - 1.1) / 0.5) * 100));

                sensors.push({
                    id: `ECOWITT_WH51_CH${i}`,
                    name: `Soil Sensor CH${i}`,
                    channel: `CH${i}`,
                    status: 'Active',
                    linked: true,
                    battery: Math.round(batteryPct),
                    lastUpdate: 'Just now',
                    soilMoisture: val(sensorData.soilmoisture),
                    // WH51 does not provide temperature, using indoor air temp as proxy or 0
                    soilTemp: indoorTempC, 
                    airHumidity: indoorHumidity,
                    airTemp: indoorTempC,
                    alertThresholds: {
                        soilMoisture: { min: 30, max: 60 },
                        soilTemp: { min: 18, max: 28 },
                        battery: 20,
                    },
                });
            }
        }

        // 4. Map Multi-Channel Temp/Hum Sensors (temp_and_humidity_ch1 to ch8)
        for (let i = 1; i <= 8; i++) {
            const key = `temp_and_humidity_ch${i}`;
            const sensorData = data[key];
            if (sensorData) {
                 const tempF = val(sensorData.temperature);
                 const tempC = parseFloat(toCelsius(tempF).toFixed(1));
                 
                 sensors.push({
                    id: `ECOWITT_TH_CH${i}`,
                    name: `Temp/Hum CH${i}`,
                    channel: `TH${i}`,
                    status: 'Active',
                    linked: true,
                    battery: 100, // Assuming good battery or map specific battery key if available
                    lastUpdate: 'Just now',
                    soilMoisture: 0,
                    soilTemp: 0,
                    airHumidity: val(sensorData.humidity),
                    airTemp: tempC,
                    alertThresholds: {
                        soilMoisture: { min: 0, max: 100 },
                        soilTemp: { min: 15, max: 30 },
                        battery: 20,
                    },
                });
            }
        }

        return sensors;
    } catch (error) {
        console.error("Error fetching Ecowitt data:", error);
        // Return empty array to avoid overwriting with static mock data if API fails
        return [];
    }
};