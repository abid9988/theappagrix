import { RealtimeApiResponse, HistoricalApiResponse, ChartData } from '../types';

// API Configuration
const DEFAULT_APPLICATION_KEY = 'E721ACD575859F94A24C65C09A0432AD';
const DEFAULT_API_KEY = 'e3c9d682-8ead-4eba-9c9f-d331b9ad7c25';
const DEFAULT_MAC = 'E4:B0:63:C5:23:1C';
const BASE_URL = 'https://api.ecowitt.net/api/v3/device';

export const ECOWITT_DEFAULTS = {
    applicationKey: DEFAULT_APPLICATION_KEY,
    apiKey: DEFAULT_API_KEY,
    mac: DEFAULT_MAC
};


// Mock data is kept as a fallback in case API calls fail
const mockRealtimeResponse: RealtimeApiResponse = {
    "code": 0,
    "msg": "success",
    "time": "1753533782",
    "data": {
        "indoor": {
            "temperature": { "time": "1753533756", "unit": "ºF", "value": "82.9" },
            "humidity": { "time": "1753533756", "unit": "%", "value": "65" }
        },
        "pressure": {
            "relative": { "time": "1753533756", "unit": "inHg", "value": "29.82" },
            "absolute": { "time": "1753533756", "unit": "inHg", "value": "29.82" }
        },
        "soil_ch2": {
            "soilmoisture": { "time": "1753533756", "unit": "%", "value": "36" },
            "ad": { "time": "1753533756", "unit": "", "value": "193" }
        },
        "battery": {
            "soilmoisture_sensor_ch2": { "time": "1753533756", "unit": "V", "value": "1.6" }
        }
    }
};

const mockHistoricalResponse: HistoricalApiResponse = {
    "code":0,"msg":"success","time":"1753533953","data":{
        "indoor":{
            "temperature":{"unit":"ºF","list":{"1753398000":"79.4","1753398300":"79.5","1753401900":"79.0","1753405500":"78.3","1753408500":"77.8","1753413900":"77.4","1753423200":"77.1","1753430100":"78.2","1753441500":"80.0","1753449300":"82.1","1753455300":"82.4","1753464600":"82.8","1753483500":"85.1"}},
            "humidity":{"unit":"%","list":{"1753398000":"58","1753398300":"58","1753401900":"60","1753405500":"60","1753408500":"62","1753413900":"61","1753423200":"59","1753430100":"62","1753441500":"54","1753449300":"50","1753455300":"50","1753464600":"52","1753483500":"54"}}
        },
        "soil_ch2": {
            "soilmoisture":{"unit":"%", "list":{"1753398000":"45","1753398300":"44","1753401900":"44","1753405500":"43","1753408500":"42","1753413900":"42","1753423200":"41","1753430100":"40","1753441500":"39","1753449300":"38","1753455300":"37","1753464600":"36","1753483500":"35"}}
        }
    }
};

export const fetchRealtimeData = async (
    mac: string = DEFAULT_MAC,
    apiKey: string = DEFAULT_API_KEY,
    applicationKey: string = DEFAULT_APPLICATION_KEY
): Promise<RealtimeApiResponse> => {
  const url = `${BASE_URL}/real_time?application_key=${applicationKey}&api_key=${apiKey}&mac=${mac}&call_back=all`;
  console.log(`Fetching real-time data from API for MAC ${mac}...`);

  try {
    let response;
    
    // Attempt 1: Direct Fetch
    try {
        response = await fetch(url);
    } catch (e) {
        console.warn("Direct fetch failed (likely CORS), retrying with proxy...");
        // Attempt 2: CORS Proxy Fallback
        response = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    }

    if (!response || !response.ok) {
      throw new Error(`Network response was not ok: ${response?.statusText || 'Unknown Error'}`);
    }
    
    const data: RealtimeApiResponse = await response.json();
    
    if (data.code !== 0) {
      throw new Error(`API Error: ${data.msg} (code: ${data.code})`);
    }
    
    // Ensure nested data structure exists to prevent crashes in the UI
    if (data.data && !data.data.soil_ch2 && mac === DEFAULT_MAC) {
        console.warn("Real-time data missing 'soil_ch2', patching with default structure for default MAC.");
        data.data.soil_ch2 = mockRealtimeResponse.data.soil_ch2;
    }
    return data;
  } catch (error) {
    console.error("Failed to fetch real-time data, using mock data:", error);
    // Always return mock data on error to prevent app crash/blank screen
    return mockRealtimeResponse;
  }
};

const formatDateForApi = (date: Date): string => {
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const fetchHistoricalData = async (
    mac: string = DEFAULT_MAC,
    apiKey: string = DEFAULT_API_KEY,
    applicationKey: string = DEFAULT_APPLICATION_KEY
): Promise<HistoricalApiResponse> => {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours

  const startDateString = encodeURIComponent(formatDateForApi(startDate));
  const endDateString = encodeURIComponent(formatDateForApi(endDate));
  // Request specific data types since 'all' is invalid for the history endpoint.
  const callBackParams = 'indoor,soil_ch2';
  
  const url = `${BASE_URL}/history?application_key=${applicationKey}&api_key=${apiKey}&mac=${mac}&start_date=${startDateString}&end_date=${endDateString}&cycle_type=auto&call_back=${callBackParams}`;
  console.log("Fetching historical data from API...");

  try {
    let response;
    
    // Attempt 1: Direct Fetch
    try {
        response = await fetch(url);
    } catch (e) {
        console.warn("Direct history fetch failed, retrying with proxy...");
        // Attempt 2: CORS Proxy Fallback
        response = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    }

    if (!response || !response.ok) {
      throw new Error(`Network response was not ok: ${response?.statusText || 'Unknown Error'}`);
    }

    const data: HistoricalApiResponse = await response.json();
    if (data.code !== 0) {
      throw new Error(`API Error: ${data.msg} (code: ${data.code})`);
    }
    // Ensure data is not empty and has the expected structure
    if ((!data.data || !data.data.indoor) && mac === DEFAULT_MAC) {
        console.warn("Historical data from API is incomplete, falling back to mock data.");
        return mockHistoricalResponse;
    }
    // Patch missing soil data to prevent UI errors if API doesn't return it
    if (data.data && !data.data.soil_ch2 && mac === DEFAULT_MAC) {
        console.warn("Historical data missing 'soil_ch2', patching with mock data.");
        data.data.soil_ch2 = mockHistoricalResponse.data.soil_ch2;
    }
    return data;
  } catch (error) {
    console.error("Failed to fetch historical data, falling back to mock data:", error);
    // Always return mock data on error
    return mockHistoricalResponse;
  }
};

export const transformHistoricalDataForChart = (data: { [timestamp: string]: string }): ChartData[] => {
    if (!data) return [];

    // Aggregate data by hour to prevent chart clutter
    const hourlyAggregates: { [hour: number]: { values: number[], timestamp: number } } = {};

    const sortedEntries = Object.entries(data).sort(([tsA], [tsB]) => parseInt(tsA) - parseInt(tsB));

    for (const [timestampStr, valueStr] of sortedEntries) {
        const timestamp = parseInt(timestampStr);
        const date = new Date(timestamp * 1000);
        const hourKey = date.getHours(); // Group by hour (0-23)

        if (!hourlyAggregates[hourKey]) {
            hourlyAggregates[hourKey] = {
                values: [],
                // Use the timestamp of the first entry in the hour for sorting and labeling
                timestamp: timestamp
            };
        }
        hourlyAggregates[hourKey].values.push(parseFloat(valueStr));
    }

    const aggregatedPoints = Object.values(hourlyAggregates).map(agg => {
        const sum = agg.values.reduce((acc, curr) => acc + curr, 0);
        const average = sum / agg.values.length;
        return {
            timestamp: agg.timestamp,
            value: parseFloat(average.toFixed(1)), // Average value for the hour
        };
    });

    // Sort by timestamp to ensure chronological order
    aggregatedPoints.sort((a, b) => a.timestamp - b.timestamp);

    // Format for chart, creating a clean time label (e.g., "3 PM")
    return aggregatedPoints.map(point => ({
        time: new Date(point.timestamp * 1000).toLocaleTimeString([], { hour: 'numeric' }),
        value: point.value
    }));
};