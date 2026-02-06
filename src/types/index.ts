// Developer types
export interface Developer {
  id: number;
  name: string;
  tier: 1 | 2 | 3;
  category: string;
  status?: number;
  active?: number;
  contact?: string;
  company?: string;
  trust_score?: number;
  rera_registration?: string;
  listing_count?: number;
  created_at?: string;
}

// Property/Listing types
export interface Listing {
  id: string;
  building_name?: string;
  location?: string;
  property_type?: string;
  bedrooms?: number;
  bathrooms?: number;
  area_sqft?: number;
  price_aed?: number;
  price_per_sqft?: number;
  developer?: string;
  developer_id?: number;
  handover_date?: string;
  payment_plan?: string;
  furnishing_status?: 'Furnished' | 'Unfurnished' | 'Semi-Furnished';
  features?: string;
  source?: string;
  status?: 'Ready' | 'Off-Plan';
  created_at?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
  has_more: boolean;
}

// Dashboard stats
export interface DashboardStats {
  property_counts: {
    total: number;
    available: number;
    reserved: number;
    sold: number;
  };
  entity_counts: {
    developers: number;
    projects: number;
    buildings: number;
  };
  recent_activity: {
    sales_last_7_days: number;
    sales_value_last_7_days: number;
    listings_last_7_days: number;
  };
  top_developers: Array<{
    name: string;
    property_count: number;
    sold_count: number;
  }>;
  average_metrics: {
    avg_price: number;
    avg_area: number;
    avg_price_per_sqft: number;
  };
  timestamp: string;
  
  // Legacy fields for backward compatibility
  total_developers?: number;
  total_listings?: number;
  total_realtors?: number;
  system_health?: string;
  _cached?: boolean;
}

// Auth types
export interface LoginRequest {
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  email: string;
  is_admin: boolean;
}

// API Error
export interface ApiError {
  detail: string;
}

// Dubai Areas Classification
export type AreaCategory =
  | 'premium'
  | 'high_demand'
  | 'emerging'
  | 'developer_community'
  | 'waterfront'
  | 'traditional'
  | 'corridor';

export interface DubaiArea {
  name: string;
  abbreviation: string | null;
  tier: 1 | 2 | 3 | null;
  yieldMin: number | null;
  yieldMax: number | null;
  category: AreaCategory;
  notes?: string;
  developer?: string;
}

export interface GroupedAreas {
  tier1: DubaiArea[];
  tier2: DubaiArea[];
  tier3: DubaiArea[];
  developer_community: DubaiArea[];
  waterfront: DubaiArea[];
  traditional: DubaiArea[];
  corridor: DubaiArea[];
}

export interface AreasListResponse {
  areas: DubaiArea[];
  total: number;
  by_tier: Record<string, number>;
  by_category: Record<string, number>;
}
