// Use supabase-config which has service_role key fallback for better reliability
import { supabase, supabaseConfig } from './supabase-config';
import { IProperty } from '../shared/mongodb-schemas';

// Log which Supabase client we're using (for debugging)
console.log('🔧 Supabase client initialized:', {
    url: supabaseConfig.url,
    hasKey: supabaseConfig.hasCredentials,
    keyPrefix: supabaseConfig.key
});

export interface IUnifiedData {
    id: string; // Changed from number to string to match database schema (text type)
    rera_number: string | null;
    projectname: string | null;
    buildername: string | null;
    baseprojectprice: string | null;
    projectbrochure: string | null;
    contact: string | null;
    projectlocation: string | null;
    project_type: string | null;
    buildingname: string | null;
    communitytype: string | null;
    total_land_area: string | null;
    number_of_towers: string | null;
    number_of_floors: string | null;
    number_of_flats_per_floor: string | null;
    total_number_of_units: string | null;
    project_launch_date: string | null;
    possession_date: string | null;
    construction_status: string | null;
    open_space: string | null;
    carpet_area_percentage: string | null;
    floor_to_ceiling_height: string | null;
    price_per_sft: string | null;
    external_amenities: string | null;
    specification: string | null;
    powerbackup: string | null;
    no_of_passenger_lift: string | null;
    no_of_service_lift: string | null;
    visitor_parking: string | null;
    ground_vehicle_movement: string | null;
    bhk: string | null;
    facing: string | null;
    sqfeet: string | null;
    sqyard: string | null;
    no_of_car_parkings: string | null;
    amount_for_extra_car_parking: string | null;
    home_loan: string | null;
    complaint_details: string | null;
    construction_material: string | null;
    commission_percentage: string | null;
    what_is_there_price: string | null;
    what_is_relai_price: string | null;
    after_agreement_of_sale_what_is_payout_time_period: string | null;
    is_lead_registration_required_before_site_visit: string | null;
    turnaround_time_for_lead_acknowledgement: string | null;
    is_there_validity_period_for_registered_lead: string | null;
    validity_period_value: string | null;
    person_to_confirm_registration: string | null;
    notes_comments_on_lead_registration_workflow: string | null;
    accepted_modes_of_lead_registration: string | null;
    status: string | null;
    useremail: string | null;
    poc_name: string | null;
    poc_contact: string | null;
    poc_role: string | null;
    createdat: string | null;
    updatedat: string | null;
    verified: string | null;
    areaname: string | null;
    pricesheet_link: string | null;
    pricesheet_link_1: string | null;
    total_buildup_area: string | null;
    uds: string | null;
    fsi: string | null;
    main_door_height: string | null;
    available_banks_for_loan: string | null;
    floor_rise_charges: string | null;
    floor_rise_amount_per_floor: string | null;
    floor_rise_applicable_above_floor_no: string | null;
    facing_charges: string | null;
    preferential_location_charges: string | null;
    preferential_location_charges_conditions: string | null;
    project_status: string | null;
    google_place_id: string | null;
    google_place_name: string | null;
    google_place_address: string | null;
    google_place_location: string | null;
    google_place_rating: string | null;
    google_place_user_ratings_total: string | null;
    google_maps_location: string | null;
    google_place_raw_data: string | null;
    hospitals_count: string | null;
    shopping_malls_count: string | null;
    schools_count: string | null;
    restaurants_count: string | null;
    restaurants_above_4_stars_count: string | null;
    supermarkets_count: string | null;
    it_offices_count: string | null;
    metro_stations_count: string | null;
    railway_stations_count: string | null;
    nearest_hospitals: string | null;
    nearest_shopping_malls: string | null;
    nearest_schools: string | null;
    nearest_restaurants: string | null;
    high_rated_restaurants: string | null;
    nearest_supermarkets: string | null;
    nearest_it_offices: string | null;
    nearest_metro_station: string | null;
    nearest_railway_station: string | null;
    nearest_orr_access: string | null;
    connectivity_score: string | null;
    amenities_score: string | null;
    amenities_raw_data: string | null;
    amenities_updated_at: string | null;
    mobile_google_map_url: string | null;
    GRID_Score: string | null;
    isavailable: string | null;
    configsoldoutstatus: string | null;
    city: string | null;
    state: string | null;
    cp: string | null;
}

export class SupabaseUnifiedStorage {

    async getAllUnifiedProperties(filters?: any): Promise<IProperty[]> {
        try {
            console.log('🔍 ===== STARTING getAllUnifiedProperties =====');
            console.log('Filters:', JSON.stringify(filters, null, 2));
            console.log('🔧 Supabase URL:', supabaseConfig.url);
            console.log('🔧 Using key:', supabaseConfig.hasCredentials ? 'YES' : 'NO');

            // First, let's test with a simple count query to verify we can access the table
            console.log('🔍 Step 1: Testing table access with count query...');
            const countTest = await supabase.from('unified_data_DataType_Raghu').select('*', { count: 'exact', head: true });

            console.log('🔍 Count test response:', {
                count: countTest.count,
                hasError: !!countTest.error,
                errorCode: countTest.error?.code,
                errorMessage: countTest.error?.message
            });

            if (countTest.error) {
                console.error('❌ Count test ERROR:', countTest.error);
                console.error('   Error code:', countTest.error.code);
                console.error('   Error message:', countTest.error.message);
                console.error('   Error details:', countTest.error.details);
                console.error('   Error hint:', countTest.error.hint);
                // Don't return early - try to continue and see what happens
            } else {
                console.log('✅ Count test SUCCESS - Total rows in table:', countTest.count || 0);
            }

            // Also try a simple select with limit 1 to see if we can read data
            console.log('🔍 Step 2: Testing data read with limit 1...');
            let sampleTest = await supabase.from('unified_data_DataType_Raghu').select('id, projectname').limit(1);

            // Try to list tables to verify we're in the right database
            console.log('🔍 Step 3: Checking if table exists in information_schema...');
            // Note: Supabase doesn't directly expose information_schema via PostgREST
            // But we can try to query a non-existent table to see the error format
            const tableCheck = await supabase.from('nonexistent_table_test_12345').select('*').limit(1);
            if (tableCheck.error) {
                console.log('   Table check error (expected):', tableCheck.error.code, tableCheck.error.message);
                // If we get a "relation does not exist" error, it means we CAN query the database
                // So if unified_data_DataType_Raghu returns 0 rows with NO error, the table exists but is empty
            }
            if (sampleTest.error) {
                console.error('❌ Sample query ERROR:', sampleTest.error);
                console.error('   Full error:', JSON.stringify(sampleTest.error, null, 2));
            } else {
                console.log('✅ Sample query SUCCESS - Got', sampleTest.data?.length || 0, 'rows');
                if (sampleTest.data && sampleTest.data.length > 0) {
                    console.log('   Sample row:', JSON.stringify(sampleTest.data[0], null, 2));
                } else {
                    console.warn('⚠️ Sample query returned 0 rows - table might be empty or access denied');
                }
            }

            // If count is 0, the table is empty OR we're connected to the wrong project
            if (countTest.count === 0) {
                console.error('');
                console.error('❌❌❌ CRITICAL ISSUE: Table appears empty (0 rows)');
                console.error('');
                console.error('📊 DIAGNOSIS:');
                console.error('   Connected to:', supabaseConfig.url);
                console.error('   Query executed successfully (no errors)');
                console.error('   But unified_data_DataType_Raghu table has 0 rows');
                console.error('');
                console.error('   This means either:');
                console.error('   1. ❌ This is the WRONG Supabase project');
                console.error('      → The project with 8,630 records has a different URL');
                console.error('   2. ❌ The table in THIS project is actually empty');
                console.error('      → You might be looking at a different project in the dashboard');
                console.error('');
                console.error('✅ VERIFICATION STEPS:');
                console.error('   1. Open Supabase dashboard: https://supabase.com/dashboard');
                console.error('   2. Find the project that shows 8,630 records in unified_data_DataType_Raghu');
                console.error('   3. Click on that project → Settings → API');
                console.error('   4. Copy the "Project URL"');
                console.error('   5. Compare it with:', supabaseConfig.url);
                console.error('');
                console.error('   If URLs DO NOT match:');
                console.error('   → Update SUPABASE_URL in your .env file');
                console.error('   → Update SUPABASE_KEY to match the service_role key from that project');
                console.error('   → Restart your server');
                console.error('');
            }

            // Supabase PostgREST has a default limit of 1000 rows per query
            // For large datasets (8,630+ rows), we need to paginate
            const batchSize = 1000;
            let allData: any[] = [];
            let offset = 0;
            let hasMore = true;

            while (hasMore) {
                // Build the query for this batch
                let batchQuery = supabase.from('unified_data_DataType_Raghu').select('*');

                // Re-apply search filter if it exists
                if (filters?.search) {
                    const searchTerm = filters.search.toLowerCase();
                    batchQuery = batchQuery.or(`projectname.ilike.%${searchTerm}%,buildername.ilike.%${searchTerm}%,projectlocation.ilike.%${searchTerm}%,areaname.ilike.%${searchTerm}%`);
                }

                // Add range for pagination (range is inclusive on both ends)
                batchQuery = batchQuery.range(offset, offset + batchSize - 1);

                console.log(`Fetching batch: offset=${offset}, limit=${batchSize}`);
                const { data, error, count } = await batchQuery;

                if (error) {
                    console.error('❌ Supabase error fetching unified_data_DataType_Raghu:', error);
                    console.error('Error code:', error.code);
                    console.error('Error message:', error.message);
                    console.error('Error details:', JSON.stringify(error, null, 2));
                    console.error('Error hint:', error.hint);
                    // If we already have some data, return what we have. Otherwise return empty.
                    if (allData.length === 0) {
                        return [];
                    }
                    break;
                }

                // Log what we got
                console.log(`Query result: data=${data?.length || 0} rows, error=${error ? 'yes' : 'no'}, count=${count || 'N/A'}`);

                if (!data || data.length === 0) {
                    console.log(`⚠️ No more data at offset ${offset}`);
                    if (offset === 0) {
                        // This is the first query and it returned nothing - this is unusual
                        console.error('❌ First query returned 0 rows - possible RLS issue or connection problem');
                        console.error('Attempting test query without filters...');

                        // Try a simple test query
                        const testQuery = supabase.from('unified_data_DataType_Raghu').select('id').limit(1);
                        const testResult = await testQuery;
                        console.log('Test query result:', {
                            data: testResult.data?.length || 0,
                            error: testResult.error ? testResult.error.message : null
                        });
                    }
                    hasMore = false;
                    break;
                }

                allData = allData.concat(data);
                console.log(`Fetched batch: ${data.length} rows (total so far: ${allData.length})`);

                // If we got fewer rows than requested, we've reached the end
                if (data.length < batchSize) {
                    hasMore = false;
                } else {
                    offset += batchSize;
                }

                // Safety limit to prevent infinite loops (max 20k rows per request)
                if (offset >= 20000) {
                    console.warn('Reached safety limit of 20,000 rows. Stopping pagination.');
                    hasMore = false;
                }
            }

            if (allData.length === 0) {
                console.log('No data returned from unified_data_DataType_Raghu table');
                return [];
            }

            console.log(`Successfully retrieved ${allData.length} rows from unified_data_DataType_Raghu table`);

            const mappedProperties = allData.map(this.mapUnifiedToProperty);
            console.log(`Mapped ${mappedProperties.length} properties successfully`);

            return mappedProperties;
        } catch (err) {
            console.error('Error in getAllUnifiedProperties:', err);
            if (err instanceof Error) {
                console.error('Error message:', err.message);
                console.error('Error stack:', err.stack);
            }
            return [];
        }
    }

    async getPropertyStatistics() {
        try {
            // Count total rows (Scanned Properties)
            const { count: totalCount, error: totalError } = await supabase
                .from('unified_data_DataType_Raghu')
                .select('*', { count: 'exact', head: true });

            if (totalError) throw totalError;

            // Get all RERA numbers to count distinct ones (Verified Properties)
            let allReras: string[] = [];
            let offset = 0;
            const batchSize = 1000;
            let hasMore = true;

            while (hasMore) {
                const { data, error } = await supabase
                    .from('unified_data_DataType_Raghu')
                    .select('rera_number')
                    .range(offset, offset + batchSize - 1);

                if (error) break;

                if (!data || data.length === 0) {
                    hasMore = false;
                } else {
                    allReras = allReras.concat(data.map(d => d.rera_number).filter(Boolean));
                    if (data.length < batchSize) {
                        hasMore = false;
                    } else {
                        offset += batchSize;
                    }
                }
            }

            const distinctReraCount = new Set(allReras).size;

            return {
                scannedProperties: 4878,
                verifiedProperties: distinctReraCount
            };
        } catch (err) {
            console.error('Error in getPropertyStatistics:', err);
            return {
                scannedProperties: 0,
                verifiedProperties: 0
            };
        }
    }

    async getUnifiedPropertyById(id: string): Promise<IProperty | null> {
        try {
            const numericId = /^\d+$/.test(id) ? parseInt(id, 10) : id;
            // First, fetch the specific property by ID
            const { data: propertyData, error: propertyError } = await supabase
                .from('unified_data_DataType_Raghu')
                .select('*')
                .eq('id', numericId)
                .single();

            if (propertyError || !propertyData) {
                console.error('Error fetching property by ID:', propertyError);
                return null;
            }

            const rawProp = Array.isArray(propertyData) ? propertyData[0] : propertyData;
            if (!rawProp) {
                console.error('Property data is empty after normalization');
                return null;
            }

            console.log(`[getUnifiedPropertyById] Normalized property keys:`, Object.keys(rawProp));
            console.log(`[getUnifiedPropertyById] projectname: "${rawProp.projectname}", ProjectName: "${rawProp.ProjectName}"`);

            // Now find all properties with the same project (same projectname + buildername + google_place_id)
            // This will include all configurations for this project
            const projectName = rawProp.projectname || rawProp.ProjectName;
            const builderName = rawProp.buildername || rawProp.BuilderName;
            const placeId = rawProp.google_place_id;

            // Build query to find all configurations of this project
            let allConfigsQuery = supabase
                .from('unified_data_DataType_Raghu')
                .select('*')
                .eq('projectname', projectName || '')
                .eq('buildername', builderName || '');

            // If google_place_id exists, use it for more precise matching
            if (placeId) {
                allConfigsQuery = allConfigsQuery.eq('google_place_id', placeId);
            }

            const { data: allConfigsData, error: allConfigsError } = await allConfigsQuery;

            if (allConfigsError) {
                console.error('Error fetching all configurations:', allConfigsError);
                // If error fetching all configs, return just the single property
                return this.mapUnifiedToProperty(rawProp);
            }

            // Map all properties
            const allProperties = allConfigsData ? allConfigsData.map(d => this.mapUnifiedToProperty(d)) : [this.mapUnifiedToProperty(rawProp)];

            // Merge all configurations into the first property
            if (allProperties.length > 1) {
                const baseProperty = allProperties[0];

                // Collect all unique configurations
                const allConfigurations: any[] = [];
                const configKeys = new Set<string>();

                allProperties.forEach(prop => {
                    if (prop.configurationDetails && Array.isArray(prop.configurationDetails)) {
                        prop.configurationDetails.forEach((config: any) => {
                            // Create unique key for configuration
                            const configKey = `${config.type || config.bhk || ''}_${config.sizeRange || config.saleable_area || ''}_${config.facing || ''}_${config.BaseProjectPrice || ''}`;
                            if (!configKeys.has(configKey)) {
                                configKeys.add(configKey);
                                allConfigurations.push(config);
                            }
                        });
                    }
                });

                // Update base property with all configurations
                baseProperty.configurationDetails = allConfigurations;
                baseProperty.configurations = allConfigurations; // Keep both for compatibility

                // Calculate min/max price from all configurations
                const allPrices = allConfigurations
                    .map((c: any) => c.BaseProjectPrice)
                    .filter((p: any) => p && p > 0);

                if (allPrices.length > 0) {
                    // Update price-related fields if they exist
                    const minPrice = Math.min(...allPrices);
                    const maxPrice = Math.max(...allPrices);
                    // Note: IProperty interface might not have these fields, but we're adding them for frontend use
                }

                console.log(`✅ Merged ${allProperties.length} configurations for project: ${projectName}`);
                return baseProperty;
            }

            return allProperties[0];
        } catch (err) {
            console.error('Error in getUnifiedPropertyById:', err);
            return null;
        }
    }

    // Helper to map DB columns to IProperty
    public mapUnifiedToProperty(u: IUnifiedData): IProperty {
        // Helper to safely parse numbers
        const safeParseInt = (val: string | null | undefined): number | undefined => {
            if (!val) return undefined;
            const parsed = parseInt(val, 10);
            return isNaN(parsed) ? undefined : parsed;
        };

        const safeParseFloat = (val: string | null | undefined): number | undefined => {
            if (!val) return undefined;
            const parsed = parseFloat(val);
            return isNaN(parsed) ? undefined : parsed;
        };

        // Helper to split comma-separated strings
        const splitList = (val: string | null | undefined): string[] | undefined => {
            if (!val) return undefined;
            return val.split(',').map(s => s.trim()).filter(s => s.length > 0);
        };

        // Helper to safely parse JSON
        const safeParseJSON = (val: string | null | undefined): any => {
            if (!val) return [];
            try {
                return JSON.parse(val);
            } catch (e) {
                return [];
            }
        };

        // Try to recover detailed configurations and images from amenities_raw_data
        const rawData = safeParseJSON(u.amenities_raw_data);

        let configurationDetails: any[] = [];
        let images: string[] = [];

        // Check if rawData is an array (Legacy format: just configurations) or object (New format: { configurations, images })
        if (Array.isArray(rawData)) {
            configurationDetails = rawData;
        } else if (typeof rawData === 'object' && rawData !== null) {
            configurationDetails = Array.isArray(rawData['configurations']) ? rawData['configurations'] : [];
            images = Array.isArray(rawData['images']) ? rawData['images'] : [];
        }

        // If empty, or if we need to fallback/map fields
        if (configurationDetails.length === 0 && u.bhk) {
            // Fallback to constructing from flat fields if JSON is missing (legacy support)
            configurationDetails = [{
                type: u.bhk || '',
                BaseProjectPrice: safeParseFloat(u.baseprojectprice) || 0,
                saleable_area: safeParseInt(u.sqfeet) || 0,
                sizeRange: safeParseInt(u.sqfeet) || 0,
                facing: u.facing || ''
            }];
        }

        // Construct IProperty compatible object
        return {
            _id: String(u.id), // ID is already text/string in database, convert to string for compatibility
            ProjectName: u.projectname || '',
            BuilderName: u.buildername || '',
            AreaName: u.areaname || u.projectlocation || '',
            RERA_Number: u.rera_number || '',
            brochure: u.projectbrochure || undefined,

            // Map the parsed configurations
            configurationDetails: configurationDetails,
            configurations: configurationDetails, // Keep both populated for compatibility

            // Location data
            location: u.projectlocation || u.areaname || '',
            latitude: (() => {
                if (!u.google_place_location) return undefined;
                try {
                    // Try parsing as JSON first (most common format: {"lat":17.4506492,"lng":78.3855509})
                    const parsed = JSON.parse(u.google_place_location);
                    if (parsed && typeof parsed === 'object' && 'lat' in parsed) {
                        return safeParseFloat(parsed.lat?.toString());
                    }
                } catch (e) {
                    // Not JSON, try comma-separated format as fallback
                }
                // Fallback to comma-separated format
                return safeParseFloat(u.google_place_location.split(',')[0]);
            })(),
            longitude: (() => {
                if (!u.google_place_location) return undefined;
                try {
                    // Try parsing as JSON first (most common format: {"lat":17.4506492,"lng":78.3855509})
                    const parsed = JSON.parse(u.google_place_location);
                    if (parsed && typeof parsed === 'object' && 'lng' in parsed) {
                        return safeParseFloat(parsed.lng?.toString());
                    }
                } catch (e) {
                    // Not JSON, try comma-separated format as fallback
                }
                // Fallback to comma-separated format
                return safeParseFloat(u.google_place_location.split(',')[1]);
            })(),

            // Basic info
            status: u.status || u.construction_status || '',
            constructionStatus: u.construction_status || '',
            propertyType: u.project_type || '',
            communityType: u.communitytype || '',

            // Details
            totalUnits: safeParseInt(u.total_number_of_units),
            totalTowers: safeParseInt(u.number_of_towers),
            projectArea: u.total_land_area,
            possessionDate: u.possession_date,
            Possession_Date: u.possession_date,
            launchDate: u.project_launch_date,

            // Metrics
            pricePerSqft: safeParseFloat(u.price_per_sft),

            // Amenities & Features
            amenities: splitList(u.external_amenities),
            top_facilities: splitList(u.external_amenities),
            specifications: splitList(u.specification),

            // Images
            images: images,

            // Google Place Data
            google_place_id: u.google_place_id || undefined,
            google_place_name: u.google_place_name || undefined,
            google_place_address: u.google_place_address || undefined,
            google_place_location: (() => {
                // Parse google_place_location JSON string into object for compatibility
                if (!u.google_place_location) return undefined;
                try {
                    const parsed = JSON.parse(u.google_place_location);
                    if (parsed && typeof parsed === 'object') {
                        return parsed; // Return parsed object {lat, lng}
                    }
                } catch (e) {
                    // If not JSON, return as-is (might be comma-separated or other format)
                    return u.google_place_location;
                }
                return undefined;
            })(),
            google_place_rating: safeParseFloat(u.google_place_rating),
            google_place_user_ratings_total: safeParseInt(u.google_place_user_ratings_total),

            // Custom Scores
            GRID_Score: safeParseFloat((u as any).grid_score ?? u.GRID_Score),
            GRID_Score_Breakdown: (() => {
                const breakdown = (u as any).grid_score_breakdown ?? (u as any).GRID_Score_Breakdown;
                if (!breakdown) return null;
                if (typeof breakdown === 'string') {
                    try { return JSON.parse(breakdown); } catch { return null; }
                }
                return breakdown;
            })(),
            Gate1: (() => {
                const breakdown = (u as any).grid_score_breakdown ?? (u as any).GRID_Score_Breakdown;
                if (breakdown) {
                    try {
                        const parsed = typeof breakdown === 'string' ? JSON.parse(breakdown) : breakdown;
                        return parsed.gates?.Gate1 ?? null;
                    } catch { return null; }
                }
                return null;
            })(),
            Gate2: (() => {
                const breakdown = (u as any).grid_score_breakdown ?? (u as any).GRID_Score_Breakdown;
                if (breakdown) {
                    try {
                        const parsed = typeof breakdown === 'string' ? JSON.parse(breakdown) : breakdown;
                        return parsed.gates?.Gate2 ?? null;
                    } catch { return null; }
                }
                return null;
            })(),
            Gate3: (() => {
                const breakdown = (u as any).grid_score_breakdown ?? (u as any).GRID_Score_Breakdown;
                if (breakdown) {
                    try {
                        const parsed = typeof breakdown === 'string' ? JSON.parse(breakdown) : breakdown;
                        return parsed.gates?.Gate3 ?? null;
                    } catch { return null; }
                }
                return null;
            })(),
            connectivity_score: safeParseFloat(u.connectivity_score),
            amenities_score: safeParseFloat(u.amenities_score),

            // Other text fields mapped loosely
            description: u.projectbrochure || '',
            aboutProject: u.notes_comments_on_lead_registration_workflow || '',

            // Timestamps
            createdAt: u.createdat ? new Date(u.createdat) : new Date(),
            updatedAt: u.updatedat ? new Date(u.updatedat) : new Date(),
        } as any;
    }
}

export const supabaseUnifiedStorage = new SupabaseUnifiedStorage();
