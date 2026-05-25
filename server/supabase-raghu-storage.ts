/**
 * Storage for /properties-hyderabad page using materialized view properties_hyderabad_projects_mvv.
 * This MV is the single source of truth for listings and detail pages.
 */
import { supabase } from './supabase-config';

// Use the projects MV (same as frontend listing helpers)
const TABLE_NAME = 'properties_hyderabad_projects_mvv';

// Select all columns from the MV; mapping below will pick what it needs.
const SELECT_COLUMNS = '*';

export type RaghuRow = {
  id: number;
  images?: string[] | null;
  rera_number: string | null;
  projectname: string | null;
  buildername: string | null;
  baseprojectprice: number | null;
  projectlocation: string | null;
  project_type: string | null;
  communitytype: string | null;
  possession_date: string | null;
  construction_status: string | null;
  price_per_sft: number | null;
  bhk: number | string | null;
  sqfeet: number | null;
  facing: string | null;
  areaname: string | null;
  google_place_id: string | null;
  google_place_name: string | null;
  google_place_address: string | null;
  google_place_location: string | null;
  google_place_rating: string | null;
  google_place_user_ratings_total: string | null;
  GRID_Score: number | null;
  GRID_Score_Breakdown: string | Record<string, number> | null;
};

/** Map one Raghu row to the shape expected by simple-properties and the frontend. */
function mapRaghuRowToProperty(r: RaghuRow): Record<string, unknown> {
  const safeNum = (v: number | string | null | undefined): number | undefined => {
    if (v == null) return undefined;
    const n = typeof v === 'string' ? parseFloat(v) : v;
    return isNaN(n) ? undefined : n;
  };
  const safeStr = (v: string | null | undefined): string => (v ?? '') || '';

  // Build single configuration from flat fields (Raghu has one config per row)
  const bhkVal = r.bhk != null ? (typeof r.bhk === 'number' ? r.bhk : parseFloat(String(r.bhk))) : null;
  const typeStr = !isNaN(bhkVal as number) ? `${bhkVal}BHK` : safeStr(r.bhk as string);
  const configurationDetails = [{
    type: typeStr,
    BaseProjectPrice: safeNum(r.baseprojectprice ?? null),
    PricePerSqft: safeNum(r.price_per_sft ?? null),
    sizeRange: safeNum(r.sqfeet ?? null),
    saleable_area: safeNum(r.sqfeet ?? null),
    facing: safeStr(r.facing),
  }];

  let latitude: number | undefined;
  let longitude: number | undefined;
  let google_place_location: { lat: number; lng: number } | undefined;
  if (r.google_place_location) {
    try {
      const parsed = JSON.parse(r.google_place_location);
      if (parsed && typeof parsed === 'object') {
        if ('lat' in parsed && 'lng' in parsed) {
          latitude = safeNum(parsed.lat);
          longitude = safeNum(parsed.lng);
          google_place_location = { lat: latitude!, lng: longitude! };
        }
      }
    } catch {
      // ignore
    }
  }

  const pricePerSqft = safeNum(r.price_per_sft ?? null);
  const minBudget = safeNum(r.baseprojectprice ?? null);

  return {
    _id: String(r.id),
    id: String(r.id),
    ProjectName: safeStr(r.projectname),
    projectName: safeStr(r.projectname),
    BuilderName: safeStr(r.buildername),
    builderName: safeStr(r.buildername),
    AreaName: safeStr(r.areaname) || safeStr(r.projectlocation),
    Area: safeStr(r.areaname) || safeStr(r.projectlocation),
    location: safeStr(r.projectlocation) || safeStr(r.areaname),
    Location: safeStr(r.projectlocation) || safeStr(r.areaname),
    RERA_Number: safeStr(r.rera_number),
    possessionDate: safeStr(r.possession_date),
    Possession_Date: safeStr(r.possession_date),
    Possession_date: safeStr(r.possession_date),
    constructionStatus: safeStr(r.construction_status),
    propertyType: safeStr(r.project_type),
    communityType: safeStr(r.communitytype),
    pricePerSqft,
    PriceSheet: pricePerSqft,
    Price_per_sft: pricePerSqft,
    minimumBudget: minBudget,
    maximumBudget: minBudget,
    configurations: configurationDetails,
    configurationDetails,
    latitude,
    longitude,
    google_place_location,
    google_place_id: r.google_place_id ?? undefined,
    google_place_name: r.google_place_name ?? undefined,
    google_place_address: r.google_place_address ?? undefined,
    google_place_rating: safeNum(r.google_place_rating ?? null),
    google_place_user_ratings_total: safeNum(r.google_place_user_ratings_total ?? null),
    rating: safeNum(r.google_place_rating ?? null),
    totalRatings: safeNum(r.google_place_user_ratings_total ?? null),
    GRID_Score: r.GRID_Score != null
      ? safeNum(r.GRID_Score)
      : r.GRID_Score_Breakdown
        ? (() => {
            try {
              const breakdown = typeof r.GRID_Score_Breakdown === 'string'
                ? JSON.parse(r.GRID_Score_Breakdown)
                : r.GRID_Score_Breakdown;
              const total = Object.values(breakdown as Record<string, number>).reduce((a: number, b: unknown) => a + (typeof b === 'number' ? b : 0), 0);
              return Math.round(total * 100) / 100;
            } catch { return null; }
          })()
        : null,
    // Pass through Supabase image URLs if present; otherwise empty array.
    images: Array.isArray(r.images) ? r.images : [],
  };
}

/**
 * Fetch all rows from unified_data_DataType_Raghu with only listing-needed columns.
 * Returns array of property-shaped objects (grouping by project is done in simple-properties).
 */
export async function getAllPropertiesForListing(filters?: { search?: string }): Promise<Record<string, unknown>[]> {
  const batchSize = 1000;
  let offset = 0;
  const allRows: RaghuRow[] = [];
  let hasMore = true;

  while (hasMore) {
    let query = (supabase as any)
      .from(TABLE_NAME)
      .select(SELECT_COLUMNS)
      .range(offset, offset + batchSize - 1);

    if (filters?.search?.trim()) {
      const term = filters.search.toLowerCase().trim();
      query = query.or(
        `projectname.ilike.%${term}%,buildername.ilike.%${term}%,projectlocation.ilike.%${term}%,areaname.ilike.%${term}%`
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error('[supabase-raghu-storage] Error fetching:', error);
      throw error;
    }

    if (!data?.length) {
      hasMore = false;
      break;
    }

    allRows.push(...(data as RaghuRow[]));
    if (data.length < batchSize) hasMore = false;
    else offset += batchSize;

    if (offset >= 20000) {
      console.warn('[supabase-raghu-storage] Safety limit 20k rows reached');
      hasMore = false;
    }
  }

  return allRows.map(mapRaghuRowToProperty);
}

/**
 * Fetch a single property by id for the detail page. Uses same MV as listing.
 * Aggregates all configurations for the same project (projectname + buildername + google_place_id).
 * Returns null if not found.
 */
export async function getPropertyByIdForListing(id: string): Promise<Record<string, unknown> | null> {
  if (!id || String(id).trim() === '') return null;

  const numericId = /^\d+$/.test(String(id)) ? parseInt(String(id), 10) : id;
  const { data: row, error } = await (supabase as any)
    .from(TABLE_NAME)
    .select(SELECT_COLUMNS)
    .eq('id', numericId)
    .maybeSingle();

  if (error) {
    console.error('[supabase-raghu-storage] getPropertyByIdForListing error:', error);
    return null;
  }
  if (!row) return null;

  const raghuRow = row as RaghuRow;
  const projectName = raghuRow.projectname || '';
  const builderName = raghuRow.buildername || '';
  const placeId = raghuRow.google_place_id || '';

  let allRowsQuery = (supabase as any)
    .from(TABLE_NAME)
    .select(SELECT_COLUMNS)
    .eq('projectname', projectName)
    .eq('buildername', builderName);
  if (placeId) allRowsQuery = allRowsQuery.eq('google_place_id', placeId);

  const { data: projectRows, error: projectError } = await allRowsQuery;

  if (projectError || !projectRows?.length) {
    return mapRaghuRowToProperty(raghuRow) as Record<string, unknown>;
  }

  const allMapped = (projectRows as RaghuRow[]).map(mapRaghuRowToProperty);
  const base = { ...allMapped[0] } as Record<string, unknown>;

  const configKeys = new Set<string>();
  const configurations: any[] = [];
  allMapped.forEach((p: Record<string, unknown>) => {
    const configs = (p.configurations || p.configurationDetails) as any[] | undefined;
    if (Array.isArray(configs)) {
      configs.forEach((c: any) => {
        const key = `${c.type || c.bhk || ''}_${c.sizeRange ?? c.saleable_area ?? ''}_${c.facing || ''}_${c.BaseProjectPrice ?? ''}`;
        if (!configKeys.has(key)) {
          configKeys.add(key);
          configurations.push(c);
        }
      });
    }
  });

  const prices = configurations.map((c: any) => c.BaseProjectPrice).filter((p: any) => p != null && p > 0);
  base.configurations = configurations;
  base.configurationDetails = configurations;
  if (prices.length > 0) {
    base.minimumBudget = Math.min(...prices);
    base.maximumBudget = Math.max(...prices);
  }

  return base;
}
