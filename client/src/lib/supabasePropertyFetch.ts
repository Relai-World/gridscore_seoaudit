/**
 * Property detail fetch — direct Supabase only, no Express backend.
 *
 * RLS on unified_data_DataType_Raghu is open (anon can read).
 *
 * Strategy:
 * 1. Primary: fetch from unified_data_DataType_Raghu by id, then aggregate all sibling rows
 *    by rera_number to collect all configurations and brochure.
 * 2. Fallback (id lives in MV but not base table): look up rera_number from MV, then fetch
 *    all matching rows from unified_data_DataType_Raghu by that rera_number.
 */
import { supabaseClient } from './supabaseClient';

const BASE_TABLE = 'unified_data_DataType_Raghu';
const MV_TABLE = 'properties_hyderabad_projects_mvv';

export async function fetchPropertyById(id: string): Promise<{ property: Record<string, any> } | null> {
  if (!id || id.trim() === '') return null;

  const numericId = /^\d+$/.test(id) ? parseInt(id, 10) : id;
  console.log(`[PropertyFetch] Fetching property id=${numericId} from "${BASE_TABLE}"`);

  // --- Attempt 1: base table by id ---
  const { data: row, error } = await supabaseClient
    .from(BASE_TABLE)
    .select('*')
    .eq('id', numericId)
    .maybeSingle();

  if (error) {
    console.warn(`[PropertyFetch] Base table error for id=${numericId}:`, error.message);
  }

  if (row) {
    console.log(`[PropertyFetch] Found in base table: projectname="${row.projectname}", rera="${row.rera_number}"`);
    const allRows = await fetchSiblingsByRera(row.rera_number, row);
    return { property: mapBaseRowsToProperty(row, allRows) };
  }

  // --- Attempt 2: id may be from MV (project_id) — resolve rera_number then fetch base rows ---
  console.log(`[PropertyFetch] Not found by id, trying MV lookup for project_id=${numericId}`);
  const { data: mvRow, error: mvErr } = await supabaseClient
    .from(MV_TABLE)
    .select('rera_number, projectname, areaname')
    .eq('project_id', numericId)
    .maybeSingle();

  if (mvErr) {
    console.warn(`[PropertyFetch] MV lookup error:`, mvErr.message);
  }

  if (mvRow?.rera_number) {
    console.log(`[PropertyFetch] MV gave rera_number="${mvRow.rera_number}" — fetching from base table`);
    const { data: reraRows, error: reraErr } = await supabaseClient
      .from(BASE_TABLE)
      .select('*')
      .eq('rera_number', mvRow.rera_number);

    if (reraErr) {
      console.warn(`[PropertyFetch] Base table rera fetch error:`, reraErr.message);
    }

    if (reraRows && reraRows.length > 0) {
      console.log(`[PropertyFetch] Found ${reraRows.length} base table rows via rera_number`);
      return { property: mapBaseRowsToProperty(reraRows[0], reraRows) };
    }
  }

  // --- Attempt 3: fall back to MV row directly (no brochure data, last resort) ---
  console.warn(`[PropertyFetch] Falling back to MV-only data for project_id=${numericId}`);
  return fetchFromMV(numericId);
}

/** Fetch all rows sharing the same rera_number (the project's unit configurations). */
async function fetchSiblingsByRera(reraNumber: string | null, fallbackRow: any): Promise<any[]> {
  if (!reraNumber) return [fallbackRow];
  const { data: siblings, error } = await supabaseClient
    .from(BASE_TABLE)
    .select('*')
    .eq('rera_number', reraNumber);
  if (error) {
    console.warn(`[PropertyFetch] Sibling fetch error:`, error.message);
    return [fallbackRow];
  }
  if (!siblings || siblings.length === 0) return [fallbackRow];
  console.log(`[PropertyFetch] Found ${siblings.length} sibling rows for rera="${reraNumber}"`);
  return siblings;
}

/** Map rows from unified_data_DataType_Raghu into the shape the detail page expects. */
function mapBaseRowsToProperty(row: any, allRows: any[]): Record<string, any> {
  // Configurations — one entry per unique (bhk, sqfeet, price) combo
  const configKeys = new Set<string>();
  const configurations: any[] = [];
  for (const r of allRows) {
    const key = `${r.bhk}-${r.sqfeet}-${r.baseprojectprice}`;
    if (configKeys.has(key)) continue;
    configKeys.add(key);
    configurations.push({
      type: r.bhk ? `${r.bhk} BHK` : null,
      BHK: r.bhk,
      BaseProjectPrice: r.baseprojectprice,
      PricePerSqft: r.price_per_sft,
      pricePerSqft: r.price_per_sft,
      price_per_sft: r.price_per_sft,
      sizeRange: r.sqfeet,
      size: r.sqfeet,
      sqfeet: r.sqfeet,
      sqyard: r.sqyard,
      facing: r.facing,
      carparkings: r.no_of_car_parkings,
    });
  }

  // Images — deduplicated across all sibling rows
  const imageSet = new Set<string>();
  for (const r of allRows) {
    if (Array.isArray(r.images)) {
      for (const img of r.images) {
        if (typeof img === 'string' && img.startsWith('http')) imageSet.add(img);
      }
    }
  }

  // Price per sqft
  let pricePerSqft = row.price_per_sft || 0;
  if (!pricePerSqft && configurations.length > 0) {
    const valid = configurations.filter((c: any) => c.BaseProjectPrice && c.sizeRange && c.sizeRange > 0);
    if (valid.length > 0) {
      pricePerSqft = Math.round(
        valid.reduce((s: number, c: any) => s + c.BaseProjectPrice / c.sizeRange, 0) / valid.length
      );
    }
  }

  // Coordinates
  let latitude: number | null = null;
  let longitude: number | null = null;
  let gpl = row.google_place_location;
  if (typeof gpl === 'string') { try { gpl = JSON.parse(gpl); } catch { gpl = null; } }
  if (gpl && typeof gpl === 'object') {
    latitude = typeof gpl.lat === 'number' ? gpl.lat : parseFloat(gpl.lat);
    longitude = typeof gpl.lng === 'number' ? gpl.lng : parseFloat(gpl.lng);
    if (isNaN(latitude!) || isNaN(longitude!)) { latitude = null; longitude = null; }
  }

  // Clean location string
  let derivedLocation = '';
  for (const c of [row.areaname, row.projectlocation, row.google_place_address]) {
    if (c && c !== '#N/A' && c !== 'N/A') { derivedLocation = c; break; }
  }
  if (derivedLocation.includes(',')) {
    for (const part of derivedLocation.split(',').map((p: string) => p.trim())) {
      const l = part.toLowerCase();
      if (l.includes('hyderabad') || l.includes('telangana') || l.includes('india') || part.match(/^\d+$/)) continue;
      if (l.includes('survey') || l.includes('road') || l.includes('rd') || l.includes('no:') || l.includes('#')) continue;
      if (part.length > 2 && !part.match(/^\d/)) { derivedLocation = part; break; }
    }
  }

  const bhkSummary = configurations.length > 0
    ? [...new Set(configurations.map((c: any) => c.type).filter(Boolean))].join(', ')
    : row.bhk ?? null;

  // Brochure — first non-empty projectbrochure across all sibling rows
  const brochure =
    allRows.find((r: any) => r.projectbrochure && String(r.projectbrochure).startsWith('http'))?.projectbrochure
    ?? null;

  if (brochure) {
    console.log(`[PropertyFetch] Brochure resolved: ${brochure}`);
  } else {
    console.warn(`[PropertyFetch] No projectbrochure found in any sibling row for rera="${row.rera_number}"`);
  }

  return {
    _id: { $oid: String(row.id) },
    id: row.id,
    RERA_Number: row.rera_number || '',
    ProjectName: row.projectname || '',
    projectName: row.projectname || '',
    BuilderName: row.buildername || '',
    builderName: row.buildername || '',
    Area: derivedLocation,
    AreaName: row.areaname || derivedLocation,
    location: row.projectlocation || derivedLocation,
    Possession_date: row.possession_date || '',
    Possession_Date: row.possession_date || '',
    possessionDate: row.possession_date || '',
    constructionStatus: row.construction_status || '',
    Price_per_sft: pricePerSqft,
    pricePerSqft,
    PriceSheet: pricePerSqft,
    configurations,
    configurationDetails: configurations,
    images: [...imageSet],
    latitude,
    longitude,
    propertyType: row.project_type || '',
    PropertyType: row.project_type || '',
    communityType: row.communitytype || '',
    minimumBudget: configurations.length
      ? Math.min(...configurations.map((c: any) => c.BaseProjectPrice).filter(Boolean), Infinity) || 0
      : 0,
    maximumBudget: configurations.length
      ? Math.max(...configurations.map((c: any) => c.BaseProjectPrice).filter(Boolean), 0) || 0
      : 0,
    GRID_Score: row.GRID_Score ?? null,
    GRID_Score_Breakdown: row.GRID_Score_Breakdown ?? null,
    Gate1: row.Gate1 ?? null,
    Gate2: row.Gate2 ?? null,
    Gate3: row.Gate3 ?? null,
    google_place_id: row.google_place_id ?? null,
    google_place_name: row.google_place_name ?? null,
    google_place_address: row.google_place_address ?? null,
    google_place_location: row.google_place_location ?? null,
    google_place_rating: row.google_place_rating ?? null,
    google_place_user_ratings_total: row.google_place_user_ratings_total ?? null,
    amenities: row.external_amenities ?? null,
    description: row.projectdescription ?? row.remarks ?? null,
    brochure,
    connectivity_score: row.connectivity_score ?? null,
    amenities_score: row.amenities_score ?? null,
    hospitals_count: row.hospitals_count ?? null,
    schools_count: row.schools_count ?? null,
    restaurants_count: row.restaurants_count ?? null,
    shopping_malls_count: row.shopping_malls_count ?? null,
    it_offices_count: row.it_offices_count ?? null,
    metro_stations_count: row.metro_stations_count ?? null,
    railway_stations_count: row.railway_stations_count ?? null,
    nearest_hospitals: row.nearest_hospitals ?? null,
    nearest_schools: row.nearest_schools ?? null,
    nearest_restaurants: row.nearest_restaurants ?? null,
    nearest_shopping_malls: row.nearest_shopping_malls ?? null,
    nearest_it_offices: row.nearest_it_offices ?? null,
    nearest_metro_station: row.nearest_metro_station ?? null,
    nearest_railway_station: row.nearest_railway_station ?? null,
    nearest_orr_access: row.nearest_orr_access ?? null,
    totalUnits: row.total_number_of_units ?? null,
    totalTowers: row.number_of_towers ?? null,
    projectArea: row.total_land_area ?? null,
    specifications: row.specification ?? null,
    BHK: bhkSummary,
  };
}

/** Last-resort fallback: MV-only data (no brochure, no configurations detail). */
async function fetchFromMV(numericId: number | string): Promise<{ property: Record<string, any> } | null> {
  const { data: row, error } = await supabaseClient
    .from(MV_TABLE)
    .select('*')
    .eq('project_id', numericId)
    .maybeSingle();

  if (error) { console.error(`[PropertyFetch] MV final fallback error:`, error.message); return null; }
  if (!row) { console.warn(`[PropertyFetch] No MV row for project_id=${numericId}`); return null; }

  const configurations: any[] = (Array.isArray(row.configurations) ? row.configurations : []).map((c: any) => ({
    type: c.type != null ? (String(c.type).match(/^\d/) ? `${c.type} BHK` : c.type) : null,
    BHK: c.type,
    BaseProjectPrice: c.BaseProjectPrice,
    PricePerSqft: c.PricePerSqft,
    pricePerSqft: c.PricePerSqft,
    price_per_sft: c.PricePerSqft,
    sizeRange: c.sizeRange ?? c.saleable_area,
    size: c.sizeRange ?? c.saleable_area,
    sqfeet: c.sizeRange ?? c.saleable_area,
    facing: c.facing,
  }));

  const images: string[] = Array.isArray(row.images)
    ? row.images.filter((u: any) => typeof u === 'string' && u.startsWith('http'))
    : [];

  let latitude: number | null = null;
  let longitude: number | null = null;
  let gpl = row.google_place_location;
  if (typeof gpl === 'string') { try { gpl = JSON.parse(gpl); } catch { gpl = null; } }
  if (gpl && typeof gpl === 'object') {
    latitude = typeof gpl.lat === 'number' ? gpl.lat : parseFloat(gpl.lat);
    longitude = typeof gpl.lng === 'number' ? gpl.lng : parseFloat(gpl.lng);
    if (isNaN(latitude!) || isNaN(longitude!)) { latitude = null; longitude = null; }
  }

  const derivedLocation = row.areaname || row.projectlocation || row.google_place_address || '';
  const bhkSummary = configurations.length > 0
    ? [...new Set(configurations.map((c: any) => c.type).filter(Boolean))].join(', ')
    : null;
  const pricePerSqft = row.min_price_per_sft ?? configurations[0]?.PricePerSqft ?? 0;

  return {
    property: {
      _id: { $oid: String(row.project_id) },
      id: row.project_id,
      RERA_Number: row.rera_number || '',
      ProjectName: row.projectname || '',
      projectName: row.projectname || '',
      BuilderName: row.buildername || '',
      builderName: row.buildername || '',
      Area: derivedLocation,
      AreaName: row.areaname || derivedLocation,
      location: row.projectlocation || derivedLocation,
      Possession_date: row.possession_date || '',
      Possession_Date: row.possession_date || '',
      possessionDate: row.possession_date || '',
      constructionStatus: row.construction_status || '',
      Price_per_sft: pricePerSqft,
      pricePerSqft,
      PriceSheet: pricePerSqft,
      configurations,
      configurationDetails: configurations,
      images,
      latitude,
      longitude,
      propertyType: row.project_type || '',
      PropertyType: row.project_type || '',
      communityType: row.communitytype || '',
      minimumBudget: row.min_budget ?? 0,
      maximumBudget: row.max_budget ?? 0,
      GRID_Score: row.grid_score ?? null,
      google_place_id: row.google_place_id ?? null,
      google_place_name: row.google_place_name ?? null,
      google_place_address: row.google_place_address ?? null,
      google_place_location: row.google_place_location ?? null,
      google_place_rating: row.google_place_rating ?? null,
      google_place_user_ratings_total: row.google_place_user_ratings_total ?? null,
      amenities: null,
      description: null,
      brochure: row.projectbrochure ?? null,
      connectivity_score: null,
      amenities_score: null,
      hospitals_count: null,
      schools_count: null,
      restaurants_count: null,
      shopping_malls_count: null,
      it_offices_count: null,
      metro_stations_count: null,
      railway_stations_count: null,
      nearest_hospitals: null,
      nearest_schools: null,
      nearest_restaurants: null,
      nearest_shopping_malls: null,
      nearest_it_offices: null,
      nearest_metro_station: null,
      nearest_railway_station: null,
      totalUnits: null,
      totalTowers: null,
      projectArea: null,
      specifications: null,
      BHK: bhkSummary,
    },
  };
}
