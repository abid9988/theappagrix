
// FIX: Created file content to define all necessary types for the application.
export type Language = 'en' | 'fr' | 'ar';

export type Page = 
  | 'login' 
  | 'onboarding' 
  | 'dashboard' 
  | 'addPlant' 
  | 'plantDetail' 
  | 'sensors' 
  | 'addSensor'
  | 'community' 
  | 'settings'
  | 'sensorSettings'
  | 'weather'
  | 'liveAssistant'
  | 'diagnose'
  | 'landDetail'
  | 'explore'; // Added explore

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
}

export interface Land {
  id: string;
  userId: string;
  name: string;
  surfaceArea: number;
  unit: 'm2' | 'hectare' | 'acre';
  soilType: 'Clay' | 'Sandy' | 'Loamy' | 'Silt' | 'Peat' | 'Chalky';
  cropStrategy: 'Monoculture' | 'Polyculture';
  crops: string[];
  sensorIds?: string[]; // IDs of sensors linked to this land
  sensorLocations?: Record<string, string>; // Map sensor ID to location name (e.g., "North Sector")
}

export interface Sensor {
  id: string;
  userId: string;
  name: string;
  channel: string;
  status: 'Active' | 'Inactive';
  linked: boolean;
  battery: number;
  lastUpdate: string;
  soilMoisture: number;
  soilTemp: number;
  airHumidity: number;
  airTemp: number;
  alertThresholds: {
    soilMoisture: { min: number; max: number };
    soilTemp: { min: number; max: number };
    battery: number;
  };
}

export interface Plant {
  id: string;
  userId: string;
  name: string;
  species: string;
  sunlight: 'Low Light' | 'Partial Sun' | 'Full Sun';
  soilType?: 'Clay' | 'Sandy' | 'Loamy' | 'Silt' | 'Peat' | 'Chalky'; // Added soilType
  status: 'Active' | 'Inactive';
  sensorId: string | null;
  imageUrls: string[];
  health: 'Good' | 'Needs Attention' | 'Poor';
  lastWatered?: string;
  lastFertilized?: string;
  careTips?: string[]; // Cached care tips
  lastCareTipsUpdate?: string; // Timestamp of last tip generation
  reminders?: {
    watering: {
      enabled: boolean;
      frequency: number; // in days
    };
    fertilizing: {
      enabled: boolean;
      frequency: number; // in months
    };
  };
}

export interface Diagnosis {
  id: string;
  userId: string;
  date: string;
  imageBase64: string;
  issue: string;
  recommendations: string[];
}

export interface AppContextType {
  isLoggedIn: boolean;
  currentUser: User | null;
  page: Page;
  pageState: any;
  plants: Plant[];
  lands: Land[];
  sensors: Sensor[];
  login: (email: string, password: string) => Promise<boolean>;
  signup: (userData: Omit<User, 'id'>) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => void;
  navigate: (page: Page, state?: any) => void;
  addPlant: (plant: Omit<Plant, 'id' | 'userId'>) => Promise<void>;
  updatePlant: (plant: Plant) => Promise<void>;
  addSensor: (sensor: Omit<Sensor, 'id' | 'userId'>) => Promise<void>;
  updateSensor: (sensor: Sensor) => Promise<void>;
  addLand: (land: Omit<Land, 'id' | 'userId'>) => Promise<void>;
  updateLand: (land: Land) => Promise<void>; // Added updateLand
}

export interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, replacements?: { [key: string]: string | number }) => string;
}

export interface WeatherData {
  current: {
    temp: number;
    feels_like: number;
    humidity: number;
    wind_speed: number;
    weather: {
      main: string;
      description: string;
      icon: string;
    }[];
  };
  hourly: {
    dt: number;
    temp: number;
    weather: {
      main: string;
      icon: string;
    }[];
  }[];
  daily: {
    dt: number;
    temp: {
      day: number;
      min: number;
      max: number;
    };
    weather: {
      main: string;
      icon: string;
    }[];
  }[];
}

export interface WeatherInfo {
  location: string;
  weatherData: WeatherData;
  sources?: { title: string; uri: string }[];
}

export interface ChartData {
  time: string;
  value: number;
}

export interface RealtimeApiResponse {
  code: number;
  msg: string;
  time: string;
  data: {
    indoor?: {
      temperature?: { time: string; unit: string; value: string };
      humidity?: { time: string; unit: string; value: string };
    };
    outdoor?: {
      temperature?: { time: string; unit: string; value: string };
      humidity?: { time: string; unit: string; value: string };
    };
    pressure?: {
      relative?: { time: string; unit: string; value: string };
      absolute?: { time: string; unit: string; value: string };
    };
    // Support generic indexing for dynamic channels like soil_ch1, soil_ch2, etc.
    [key: string]: any; 
  };
}

export interface HistoricalApiResponse {
  code: number;
  msg: string;
  time: string;
  data: {
    indoor?: {
      temperature?: { unit: string; list: { [timestamp: string]: string } };
      humidity?: { unit: string; list: { [timestamp: string]: string } };
    };
    soil_ch2?: {
      soilmoisture?: { unit: string; list: { [timestamp: string]: string } };
    };
    [key: string]: any;
  };
}
