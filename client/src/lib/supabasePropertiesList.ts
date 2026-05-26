/**
 * Fetch property list via secure Backend-For-Frontend (BFF) API.
 * Replaces direct Supabase queries to prevent data scraping.
 */

export interface ListProperty {
  id: string;
  _id: string;
  ProjectName: string;
  projectName?: string;
  BuilderName: string;
  builderName?: string;
  AreaName: string;
  Area?: string;
  location?: string;
  minimumBudget: number;
  maximumBudget: number;
  PriceSheet: number;
  pricePerSqft?: number;
  Possession_Date?: string;
  Possession_date?: string;
  RERA_Number?: string;
  propertyType?: string;
  configurations: any[];
  images: string[];
  latitude?: number | null;
  longitude?: number | null;
  constructionStatus?: string;
  [key: string]: any;
}

export interface FetchListResult {
  properties: ListProperty[];
  locations: string[];
  propertyTypes: string[];
  priceRange: { min: number; max: number };
}

/** Fetch all properties securely from the backend API. */
export async function fetchPropertiesListFromSupabase(): Promise<FetchListResult> {
  try {
    console.log('[PropertyFetch] Fetching property list from secure internal API');
    
    // Call the newly created BFF endpoint that strips proprietary data
    const response = await fetch('/api/properties/list/full');
    
    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('[PropertyFetch] Error fetching property list:', error);
    
    // Return empty fallback structure in case of failure
    return {
      properties: [],
      locations: [],
      propertyTypes: [],
      priceRange: { min: 0, max: 20000 }
    };
  }
}
