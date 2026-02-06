import axios from 'axios';
import { getAuthHeader, removeToken, isUsingCookieAuth } from '../utils/auth';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: isUsingCookieAuth(),
});

api.interceptors.request.use((config) => {
  const authHeader = getAuthHeader();
  if (authHeader) {
    config.headers.Authorization = authHeader;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      removeToken();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

interface LocationIntelligenceResponse {
  data: {
    transport_accessibility: {
      nearest_metro_station: string;
      metro_distance_meters: number;
      metro_walk_minutes: number;
      bus_stops_within_500m: number;
      highway_access: string;
      score_out_of_5: number;
    };
    essential_amenities: {
      supermarkets_1km: Array<{ name: string; distance_m: number }>;
      schools_2km: Array<{ name: string; type: string; distance_m: number }>;
      hospitals_2km: Array<{ name: string; distance_m: number }>;
      parks_1km: Array<{ name: string; distance_m: number }>;
      score_out_of_5: number;
    };
    neighborhood_quality: {
      safety_rating: string;
      development_stage: string;
      property_value_trend: string;
      expat_friendly: boolean;
      family_oriented: boolean;
      score_out_of_5: number;
    };
    growth_potential: {
      upcoming_infrastructure: string[];
      new_developments_nearby: string[];
      appreciation_forecast: string;
      investment_outlook: string;
      score_out_of_5: number;
    };
    total_location_score: number;
    confidence_percentage: number;
    key_highlights: string[];
    potential_concerns?: string[];
  };
  source: 'cache' | 'ai';
}

export const locationApi = {
  async analyzeProperty(propertyId: string, forceRefresh: boolean = false): Promise<LocationIntelligenceResponse> {
    const response = await api.post<LocationIntelligenceResponse>(
      `/admin/properties/${propertyId}/analyze-location`,
      {},
      {
        params: { force_refresh: forceRefresh }
      }
    );
    return response.data;
  },

  async getStats() {
    const response = await api.get('/admin/location-intelligence/stats');
    return response.data;
  },

  async batchAnalyze(propertyIds: string[], limit: number = 50) {
    const response = await api.post('/admin/batch-analyze-locations', {
      property_ids: propertyIds,
      limit
    });
    return response.data;
  }
};
