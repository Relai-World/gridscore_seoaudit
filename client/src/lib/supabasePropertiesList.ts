/**
 * Fetch property list from Supabase MV and map to frontend shape.
 * Used by ResidentialPage, SecondOpinionPage, PropertyWizardPage, etc. (no Express).
 */
import { supabaseClient } from './supabaseClient';

const MV_TABLE = 'properties_hyderabad_projects_mvv';
const BATCH_SIZE = 1000;
const MAX_ROWS = 5000;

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

/** Map one MV row to ListProperty shape (same as AllPropertiesPage / getPropertyLinkUrl). */
export function mapMvRowToProperty(row: any): ListProperty {
  const id = String(row.project_id ?? row.id ?? '');
  const configurations = Array.isArray(row.configurations) ? row.configurations : [];
  const images = Array.isArray(row.images)
    ? row.images.filter((u: any) => typeof u === 'string' && u.length > 0)
    : [];
  let minBudget = 0,
    maxBudget = 0;
  const prices = configurations
    .map((c: any) => c.BaseProjectPrice ?? c.baseprojectprice)
    .filter((v: any) => typeof v === 'number' && v > 0);
  if (prices.length) {
    minBudget = Math.min(...prices);
    maxBudget = Math.max(...prices);
  }
  const sqftPrices = configurations
    .map((c: any) => c.PricePerSqft ?? c.price_per_sft)
    .filter((v: any) => typeof v === 'number' && v > 0);
  const lowestPricePerSqft = sqftPrices.length ? Math.min(...sqftPrices) : (row.min_price_per_sft ?? 0);

  let latitude: number | null = null;
  let longitude: number | null = null;
  const gpl = row.google_place_location;
  if (gpl && typeof gpl === 'object') {
    latitude = typeof gpl.lat === 'number' ? gpl.lat : parseFloat(gpl.lat);
    longitude = typeof gpl.lng === 'number' ? gpl.lng : parseFloat(gpl.lng);
  }
  if (typeof gpl === 'string') {
    try {
      const parsed = JSON.parse(gpl);
      if (parsed?.lat != null && parsed?.lng != null) {
        latitude = Number(parsed.lat);
        longitude = Number(parsed.lng);
      }
    } catch {}
  }
  if (latitude != null && (isNaN(latitude) || isNaN(longitude!))) {
    latitude = null;
    longitude = null;
  }

  const areaName = row.areaname ?? row.projectlocation ?? row.google_place_address ?? 'Unknown Area';
  return {
    ...row,
    id,
    _id: id,
    ProjectName: row.projectname ?? 'Unknown Project',
    projectName: row.projectname,
    BuilderName: row.buildername ?? 'Unknown Builder',
    builderName: row.buildername,
    AreaName: areaName,
    Area: areaName,
    location: areaName,
    PriceSheet: lowestPricePerSqft,
    pricePerSqft: lowestPricePerSqft,
    Possession_Date: row.possession_date ?? '',
    Possession_date: row.possession_date ?? '',
    RERA_Number: row.rera_number ?? '',
    propertyType: row.project_type ?? '',
    constructionStatus: row.construction_status ?? '',
    configurations,
    images,
    minimumBudget: minBudget,
    maximumBudget: maxBudget,
    latitude,
    longitude,
  };
}

export interface FetchListResult {
  properties: ListProperty[];
  locations: string[];
  propertyTypes: string[];
  priceRange: { min: number; max: number };
}

/** Fetch all properties from MV in batches and derive filter options. */
export async function fetchPropertiesListFromSupabase(): Promise<FetchListResult> {
  let allRows: any[] = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data: rows, error } = await supabaseClient
      .from(MV_TABLE)
      .select('*')
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) throw error;
    if (!rows?.length) break;
    allRows.push(...rows);
    if (rows.length < BATCH_SIZE) break;
    offset += BATCH_SIZE;
    if (offset >= MAX_ROWS) break;
  }

  const properties = allRows.map(mapMvRowToProperty);

  const locationSet = new Set<string>();
  const propertyTypeSet = new Set<string>();
  let minPrice = Infinity;
  let maxPrice = 0;
  for (const p of properties) {
    const loc = p.AreaName || p.Area || p.location;
    if (loc && loc !== 'Unknown Area') locationSet.add(loc);
    if (p.propertyType) propertyTypeSet.add(p.propertyType);
    if (p.PriceSheet > 0) {
      minPrice = Math.min(minPrice, p.PriceSheet);
      maxPrice = Math.max(maxPrice, p.PriceSheet);
    }
  }

  return {
    properties,
    locations: [...locationSet].sort(),
    propertyTypes: [...propertyTypeSet].sort(),
    priceRange: {
      min: minPrice === Infinity ? 0 : minPrice,
      max: maxPrice || 20000,
    },
  };
}
