import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type {
  Developer,
  Listing,
  PaginatedResponse,
  DashboardStats,
  AuthResponse,
  DubaiArea,
  GroupedAreas,
  AreasListResponse
} from '../types';
import { getToken, removeToken, getAuthHeader, isUsingCookieAuth } from '../utils/auth';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: '/api/v1',
      headers: {
        'Content-Type': 'application/json',
      },
      // Enable credentials for httpOnly cookie auth
      withCredentials: isUsingCookieAuth(),
    });

    // Add auth token to requests (localStorage mode only)
    this.api.interceptors.request.use((config) => {
      const authHeader = getAuthHeader();
      if (authHeader) {
        config.headers.Authorization = authHeader;
      }
      return config;
    });

    // Handle 401 errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          removeToken();
          window.location.href = '/admin/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication
  async login(password: string): Promise<AuthResponse> {
    const { data } = await this.api.post<AuthResponse>('/admin/login', { password });
    return data;
  }

  // Dashboard stats with retry logic
  async getDashboardStats(options?: { bypassCache?: boolean }): Promise<DashboardStats> {
    const maxRetries = 3;
    const baseDelay = 1000;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const params = options?.bypassCache ? { bypass_cache: true } : {};
        const { data } = await this.api.get('/admin/dashboard/stats', {
          params,
          timeout: 10000 // 10 second timeout
        });

        // Map the backend response to the frontend format
        return {
          total_developers: data.total_developers || 0,
          total_listings: data.total_properties || 0,
          total_realtors: 0,
          system_health: '100%',
          property_counts: {
            total: data.total_properties || 0,
            available: (data.total_properties || 0) - (data.sold_properties || 0),
            reserved: 0,
            sold: data.sold_properties || 0
          },
          entity_counts: {
            developers: data.total_developers || 0,
            projects: 0,
            buildings: 0
          },
          recent_activity: {
            sales_last_7_days: data.recent_sales || 0,
            sales_value_last_7_days: 0,
            listings_last_7_days: 0
          },
          top_developers: data.top_developers || [],
          average_metrics: {
            avg_price: 0,
            avg_area: 0,
            avg_price_per_sqft: 0
          },
          timestamp: new Date().toISOString(),
          _cached: data._cached || false
        };
      } catch (error: unknown) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if it's a 503 (Service Unavailable) - worth retrying
        const axiosError = error as { response?: { status?: number; data?: { retry_after?: number } } };
        const is503 = axiosError?.response?.status === 503;
        const isTimeout = lastError.message?.includes('timeout');
        const isNetworkError = lastError.message?.includes('Network Error');

        if ((is503 || isTimeout || isNetworkError) && attempt < maxRetries - 1) {
          const retryAfter = axiosError?.response?.data?.retry_after || 3;
          const delay = Math.min(baseDelay * Math.pow(2, attempt), retryAfter * 1000);
          console.warn(`Dashboard stats attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }

        // Don't swallow the error - let the caller handle it
        console.error('Dashboard stats fetch failed after retries:', error);
        throw lastError;
      }
    }

    throw lastError || new Error('Failed to fetch dashboard stats');
  }

  // Developers
  async getDevelopers(): Promise<Developer[]> {
    const { data } = await this.api.get('/admin/developers', {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
    return data.developers || [];
  }

  async getDeveloper(id: number): Promise<Developer> {
    const developers = await this.getDevelopers();
    const developer = developers.find(d => d.id === id);
    if (!developer) throw new Error('Developer not found');
    return developer;
  }

  async getDeveloperListings(
    developerId: number,
    params?: {
      offset?: number;
      limit?: number;
      search?: string;
      location?: string;
      bedrooms?: number;
      min_price?: number;
      max_price?: number;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    }
  ): Promise<PaginatedResponse<Listing>> {
    const { data } = await this.api.get(`/admin/developers/${developerId}/listings`, { params });
    return {
      items: data.listings || [],
      total: data.total || 0,
      offset: data.offset || 0,
      limit: data.limit || 50,
      has_more: data.has_more || false,
    };
  }

  // Listings (global)
  async getListings(params?: {
    offset?: number;
    limit?: number;
    search?: string;
  }): Promise<PaginatedResponse<Listing>> {
    const { data } = await this.api.get('/properties/search', { params });
    return {
      items: data.properties || [],
      total: data.total || 0,
      offset: params?.offset || 0,
      limit: params?.limit || 50,
      has_more: false,
    };
  }

  // Subscription Management
  async getSubscriptionStatus() {
    const { data } = await this.api.get('/subscription/status');
    return data;
  }

  async getSubscriptionPlans() {
    const { data } = await this.api.get('/subscription/plans');
    return data;
  }

  async createCheckoutSession(planId: number) {
    const { data } = await this.api.post('/subscription/create-checkout-session', { plan_id: planId });
    return data;
  }

  async cancelSubscription() {
    const { data } = await this.api.post('/subscription/cancel');
    return data;
  }

  // Dubai Areas
  async getAreas(params?: { tier?: number; category?: string }): Promise<AreasListResponse> {
    const { data } = await this.api.get('/areas', { params });
    return data;
  }

  async getGroupedAreas(): Promise<GroupedAreas> {
    const { data } = await this.api.get('/areas/grouped');
    // Transform API response (snake_case) to frontend format (camelCase for yield fields)
    const transformArea = (area: Record<string, unknown>): DubaiArea => ({
      name: area.name as string,
      abbreviation: area.abbreviation as string | null,
      tier: area.tier as 1 | 2 | 3 | null,
      yieldMin: area.yield_min as number | null,
      yieldMax: area.yield_max as number | null,
      category: area.category as DubaiArea['category'],
      notes: area.notes as string | undefined,
      developer: area.developer as string | undefined,
    });

    return {
      tier1: (data.tier1 || []).map(transformArea),
      tier2: (data.tier2 || []).map(transformArea),
      tier3: (data.tier3 || []).map(transformArea),
      developer_community: (data.developer_community || []).map(transformArea),
      waterfront: (data.waterfront || []).map(transformArea),
      traditional: (data.traditional || []).map(transformArea),
      corridor: (data.corridor || []).map(transformArea),
    };
  }

  async searchAreas(query: string, limit: number = 10): Promise<DubaiArea[]> {
    const { data } = await this.api.get('/areas/search', {
      params: { q: query, limit }
    });
    return (data.areas || []).map((area: Record<string, unknown>) => ({
      name: area.name as string,
      abbreviation: area.abbreviation as string | null,
      tier: area.tier as 1 | 2 | 3 | null,
      yieldMin: area.yield_min as number | null,
      yieldMax: area.yield_max as number | null,
      category: area.category as DubaiArea['category'],
      notes: area.notes as string | undefined,
    }));
  }

  async normalizeArea(name: string): Promise<{ normalized: string; found: boolean; area?: DubaiArea }> {
    const { data } = await this.api.get('/areas/normalize', {
      params: { name }
    });
    return {
      normalized: data.normalized,
      found: data.found,
      area: data.area_info ? {
        name: data.area_info.name,
        abbreviation: data.area_info.abbreviation,
        tier: data.area_info.tier,
        yieldMin: data.area_info.yield_min,
        yieldMax: data.area_info.yield_max,
        category: data.area_info.category,
        notes: data.area_info.notes,
      } : undefined,
    };
  }
}

export const apiService = new ApiService();
