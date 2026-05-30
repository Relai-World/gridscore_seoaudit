import { Request, Response } from 'express';
import { getAllPropertiesForListing } from '../supabase-raghu-storage';
import { obfuscatePropertyDataResponse } from '../antiScraping';

// Simple properties endpoint for /properties-hyderabad: uses unified_data_DataType_Raghu with minimal columns
export async function getSimplePropertiesHandler(req: Request, res: Response) {
  try {
    console.log('Fetching properties from Supabase unified_data_DataType_Raghu (listing columns only)...');
    console.log('Request query params:', req.query);

    // Get search query if provided
    const { search } = req.query;
    const filters: any = {};

    if (search) {
      filters.search = String(search);
    }

    // Fetch from Raghu table with only columns used on All Properties page
    const allProperties = await getAllPropertiesForListing(filters);

    console.log(`[DEBUG] getAllPropertiesForListing (Raghu) returned ${allProperties?.length || 0} rows`);

    if (!allProperties || allProperties.length === 0) {
      console.log('[DEBUG] No properties returned from database');
      return res.status(200).json({ properties: [], total: 0 });
    }

    console.log(`Retrieved ${allProperties.length} properties from database`);

    // Simple transformation without heavy processing
    const transformedProperties = allProperties.map((property: any) => {
      // Extract coordinates - property should already have latitude/longitude from mapUnifiedToProperty
      // But also check google_place_location if it's an object
      let latitude: number | null = null;
      let longitude: number | null = null;

      // First try to use the already-parsed latitude/longitude from the mapping function
      if (property.latitude !== undefined && property.latitude !== null && 
          property.longitude !== undefined && property.longitude !== null) {
        latitude = typeof property.latitude === 'number' ? property.latitude : parseFloat(property.latitude);
        longitude = typeof property.longitude === 'number' ? property.longitude : parseFloat(property.longitude);
      }
      
      // Fallback to google_place_location if it's an object
      if ((!latitude || !longitude) && property.google_place_location) {
        const coords = property.google_place_location;
        if (typeof coords === 'object' && coords !== null && 'lat' in coords && 'lng' in coords) {
          latitude = typeof coords.lat === 'number' ? coords.lat : parseFloat(coords.lat);
          longitude = typeof coords.lng === 'number' ? coords.lng : parseFloat(coords.lng);
        }
      }

      // Validate coordinates - must be valid numbers and not zero
      if (latitude === null || longitude === null || 
          isNaN(latitude) || isNaN(longitude) || 
          latitude === 0 || longitude === 0) {
        latitude = null;
        longitude = null;
      }

      // Debug coordinate extraction for first few properties
      if (allProperties.indexOf(property) < 3) {
        console.log(`🗺️ COORDINATE DEBUG for ${property.ProjectName}:`, {
          google_place_location: property.google_place_location,
          direct_lat: property.latitude || property.lat,
          direct_lng: property.longitude || property.lng,
          final_lat: latitude,
          final_lng: longitude,
          hasValidCoords: !!(latitude && longitude && latitude !== 0 && longitude !== 0)
        });
      }

      // Calculate budget from configurations
      let minBudget = 0;
      let maxBudget = 0;
      if (property.configurations && Array.isArray(property.configurations)) {
        const prices = property.configurations.map((config: any) => config.BaseProjectPrice).filter(Boolean);
        if (prices.length > 0) {
          minBudget = Math.min(...prices);
          maxBudget = Math.max(...prices);
        }
      }

      // Extract location: Use google_place_address if AreaName is null
      const extractedLocation = property.AreaName ||
        (property.google_place_address ? property.google_place_address.split(',')[0] : '') ||
        property.google_place_name || '';

      return {
        id: property._id,
        // Map new schema fields to expected format
        developerName: property.BuilderName || '',
        reraNumber: property.RERA_Number || '',
        projectName: property.ProjectName || '',
        location: extractedLocation,
        possessionDate: property.Possession_Date || '',
        configurations: property.configurations || [],
        pricePerSqft: property.PriceSheet || 0,
        longitude: longitude,
        latitude: latitude,
        rating: property.google_place_rating || 0,
        minimumBudget: minBudget,
        maximumBudget: maxBudget,
        GRID_Score: property.GRID_Score || null,
        // Images only from Supabase (DB or Storage URLs). No codebase or local paths.
        images: (() => {
          const dbImages = property.images || [];
          return dbImages.filter(
            (url: unknown) =>
              typeof url === 'string' &&
              url.length > 0 &&
              (url.startsWith('http://') || url.startsWith('https://'))
          );
        })(),
        // Include original new schema fields for frontend
        ProjectName: property.ProjectName,
        BuilderName: property.BuilderName,
        AreaName: property.AreaName,
        RERA_Number: property.RERA_Number,
        PriceSheet: property.PriceSheet,
        Possession_Date: property.Possession_Date,
        google_place_location: property.google_place_location,
        google_place_name: property.google_place_name,
        google_place_address: property.google_place_address,
        google_place_rating: property.google_place_rating,
        google_place_user_ratings_total: property.google_place_user_ratings_total,
        connectivity_score: property.connectivity_score,
        amenities_score: property.amenities_score,
        hospitals_count: property.hospitals_count,
        schools_count: property.schools_count,
        restaurants_count: property.restaurants_count,
        shopping_malls_count: property.shopping_malls_count,
        it_offices_count: property.it_offices_count,
        metro_stations_count: property.metro_stations_count,
        railway_stations_count: property.railway_stations_count,
        nearest_hospitals: property.nearest_hospitals,
        nearest_schools: property.nearest_schools,
        nearest_restaurants: property.nearest_restaurants,
        nearest_shopping_malls: property.nearest_shopping_malls,
        nearest_it_offices: property.nearest_it_offices,
        nearest_metro_station: property.nearest_metro_station,
        nearest_railway_station: property.nearest_railway_station
      };
    });

    // Filter out properties without valid coordinates after transformation
    const propertiesWithValidCoords = transformedProperties.filter((property: any) =>
      property.latitude && property.longitude &&
      property.latitude !== 0 && property.longitude !== 0 &&
      typeof property.latitude === 'number' && typeof property.longitude === 'number'
    );

    console.log(`🗺️ COORDINATE FILTERING: Transformed ${transformedProperties.length} properties, ${propertiesWithValidCoords.length} have valid coordinates`);

    // Log sample coordinates for debugging
    if (propertiesWithValidCoords.length > 0) {
      console.log(`🗺️ Sample valid coordinates:`, propertiesWithValidCoords.slice(0, 3).map(p => ({
        name: p.ProjectName,
        lat: p.latitude,
        lng: p.longitude
      })));
    }

    // Group properties by project (same projectname + buildername + location)
    // This ensures each project appears only once in the list
    console.log(`📦 Grouping ${propertiesWithValidCoords.length} properties by project...`);
    
    const projectGroups = new Map<string, any[]>();
    
    propertiesWithValidCoords.forEach((property: any) => {
      // Create a unique key for each project
      // Use projectname + buildername + google_place_id (if available) or location coordinates
      const projectName = (property.projectName || property.ProjectName || '').toLowerCase().trim();
      const builderName = (property.developerName || property.BuilderName || '').toLowerCase().trim();
      const placeId = property.google_place_id || '';
      const locationKey = property.google_place_address || property.location || '';
      
      // Create key: prefer google_place_id if available, otherwise use project+builder+location
      const projectKey = placeId 
        ? `${projectName}|${builderName}|${placeId}`
        : `${projectName}|${builderName}|${locationKey.toLowerCase().trim()}`;
      
      if (!projectGroups.has(projectKey)) {
        projectGroups.set(projectKey, []);
      }
      projectGroups.get(projectKey)!.push(property);
    });
    
    console.log(`📦 Grouped into ${projectGroups.size} unique projects`);
    
    // For each project group, create a single aggregated property
    const uniqueProperties = Array.from(projectGroups.values()).map((properties: any[]) => {
      if (properties.length === 1) {
        return properties[0]; // Single property, no aggregation needed
      }
      
      // Multiple configurations for same project - aggregate them
      const baseProperty = properties[0]; // Use first property as base
      
      // Collect all configurations from all properties in this group
      const allConfigurations: any[] = [];
      const allPrices: number[] = [];
      
      properties.forEach((prop: any) => {
        if (prop.configurations && Array.isArray(prop.configurations)) {
          allConfigurations.push(...prop.configurations);
        } else if (prop.configurations) {
          // Handle case where configurations might be a single object
          allConfigurations.push(prop.configurations);
        }
        
        // Collect prices for min/max calculation
        if (prop.minimumBudget && prop.minimumBudget > 0) {
          allPrices.push(prop.minimumBudget);
        }
        if (prop.maximumBudget && prop.maximumBudget > 0) {
          allPrices.push(prop.maximumBudget);
        }
      });
      
      // Remove duplicate configurations (same type + size + facing)
      const uniqueConfigs = new Map<string, any>();
      allConfigurations.forEach((config: any) => {
        const configKey = `${config.type || config.bhk || ''}_${config.sizeRange || config.saleable_area || ''}_${config.facing || ''}`;
        if (!uniqueConfigs.has(configKey)) {
          uniqueConfigs.set(configKey, config);
        }
      });
      
      // Calculate min/max price range from all configurations
      const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : (baseProperty.minimumBudget || 0);
      const maxPrice = allPrices.length > 0 ? Math.max(...allPrices) : (baseProperty.maximumBudget || 0);
      
      // Return aggregated property with all configurations
      return {
        ...baseProperty,
        configurations: Array.from(uniqueConfigs.values()),
        minimumBudget: minPrice,
        maximumBudget: maxPrice,
        // Store all property IDs in this group for detail page lookup
        _allPropertyIds: properties.map(p => p.id),
        _configurationCount: properties.length // Track how many configs this project has
      };
    });
    
    console.log(`✅ Returning ${uniqueProperties.length} unique projects (aggregated from ${propertiesWithValidCoords.length} configurations)`);

    // Apply simple pagination on the aggregated, unique project list
    const pageParam = typeof req.query.page === 'string' ? req.query.page : Array.isArray(req.query.page) ? req.query.page[0] : undefined;
    const pageSizeParam = typeof req.query.pageSize === 'string' ? req.query.pageSize : Array.isArray(req.query.pageSize) ? req.query.pageSize[0] : undefined;

    const page = Math.max(1, parseInt(String(pageParam || '1'), 10) || 1);
    const pageSize = Math.max(1, Math.min(50, parseInt(String(pageSizeParam || '6'), 10) || 6)); // cap pageSize to avoid very large pages

    const total = uniqueProperties.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    const paginatedProperties = uniqueProperties.slice(startIndex, endIndex);

    // Move "Rubrick Tulip" to the last position within the paginated slice (only if it has valid coordinates)
    const rubrickTulipIndex = paginatedProperties.findIndex(p =>
      p.projectName?.toLowerCase().includes('rubrick tulip') ||
      p.ProjectName?.toLowerCase().includes('rubrick tulip')
    );

    if (rubrickTulipIndex !== -1 && rubrickTulipIndex !== paginatedProperties.length - 1) {
      // Remove Rubrick Tulip from its current position
      const rubrickTulipProperty = paginatedProperties.splice(rubrickTulipIndex, 1)[0];
      // Add it to the end
      paginatedProperties.push(rubrickTulipProperty);
    }

    // Apply data obfuscation for suspicious requests
    const responseData = {
      properties: paginatedProperties,
      total,
      page,
      pageSize,
      totalPages
    };

    const obfuscatedData = obfuscatePropertyDataResponse(responseData, req);
    res.json(obfuscatedData);

  } catch (error) {
    console.error('Error in getSimplePropertiesHandler:', error);
    res.status(500).json({
      error: 'Failed to fetch properties',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}