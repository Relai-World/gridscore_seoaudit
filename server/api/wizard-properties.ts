import express from 'express';
import { supabaseStorage } from '../supabase-storage';
import { supabaseUnifiedStorage } from '../supabase-unified-storage';
import { getAllPropertiesForListing } from '../supabase-raghu-storage';

const router = express.Router();

/** Only allow image URLs from Supabase (http/https). No local/codebase paths. */
function validateAndCorrectImagePaths(property: any): string[] {
  const images = property.images || [];
  return images.filter(
    (url: unknown) =>
      typeof url === 'string' &&
      url.length > 0 &&
      (url.startsWith('http://') || url.startsWith('https://'))
  );
}

// Property wizard endpoint - enhanced filtering for wizard preferences
router.get('/', async (req, res) => {
  try {
    console.log('Property Wizard API called');
    console.log('Request query parameters:', req.query);

    const {
      minPrice,
      maxPrice,
      location,
      configurations,
      possessionTimeline,
      baseProjectPrice
    } = req.query;

    // Build MongoDB query filters
    const query: any = {};

    // Direct BaseProjectPrice filtering
    if (baseProjectPrice) {
      query['configurations.BaseProjectPrice'] = parseInt(baseProjectPrice as string, 10);
    }

    // 1. Budget Range Filtering - Filter by multiple price fields
    if (minPrice || maxPrice) {
      const priceQuery: any = {};
      if (minPrice) priceQuery.$gte = parseInt(String(minPrice), 10);
      if (maxPrice) priceQuery.$lte = parseInt(String(maxPrice), 10);

      // Check all possible price fields
      query.$or = [
        { 'configurations.BaseProjectPrice': priceQuery },
        { 'price': priceQuery },
        { 'BaseProjectPrice': priceQuery },
        { 'minimumBudget': priceQuery },
        { 'maximumBudget': priceQuery },
        { 'PriceSheet': priceQuery }
      ];
    }

    // 2. Location Filtering - Filter by multiple location fields (case-insensitive)
    if (location && String(location) !== 'any') {
      // Handle multiple locations separated by commas
      const locations = String(location).split(',').map(loc => loc.trim());

      const locationConditions = locations.map(loc => {
        const regex = new RegExp(loc, 'i');
        return [
          { Area: regex },
          { AreaName: regex },
          { location: regex },
          { Location: regex },
          { city: regex },
          { City: regex }
        ];
      }).flat();

      if (query.$or) {
        // If we already have an $or from price, we need to use $and to combine them
        query.$and = [
          { $or: query.$or },
          { $or: locationConditions }
        ];
        delete query.$or;
      } else {
        query.$or = locationConditions;
      }
    }

    // 3. Configuration Filtering - Filter by configurations.type
    if (configurations && String(configurations) !== 'any') {
      // Handle multiple configurations separated by commas
      const configs = String(configurations).split(',').map(config => config.trim());

      if (configs.length === 1) {
        // Single configuration - exact match with case-insensitive
        query['configurations.type'] = { $regex: configs[0], $options: 'i' };
      } else {
        // Multiple configurations - match any of them
        query['configurations.type'] = { $in: configs.map(config => new RegExp(config, 'i')) };
      }
    }

    // Direct configurations.type filtering
    if (configurations && String(configurations) !== 'any') {
      query['configurations.type'] = { $regex: `^${configurations}$`, $options: 'i' };
    }

    // 4. Possession Timeline Filtering - Filter by Possession_date (format: DD/MM/YY or RTM)
    if (possessionTimeline && String(possessionTimeline) !== 'any') {
      const timeline = String(possessionTimeline).toLowerCase();

      switch (timeline) {
        case 'ready-to-move':
          // Properties ready to move - RTM or dates in 2024/2025
          query.$or = [
            { Possession_Date: { $regex: '^RTM$', $options: 'i' } },
            { Possession_Date: { $regex: `^\\d{1,2}/\\d{1,2}/(24|25)$` } }
          ];
          break;

        case '0-1-year':
          // Properties available within 1 year - 2025-2026
          query.Possession_Date = {
            $regex: `^\\d{1,2}/\\d{1,2}/(25|26)$`
          };
          break;

        case '1-2-years':
          // Properties available in 1-2 years - 2026-2027
          query.Possession_Date = {
            $regex: `^\\d{1,2}/\\d{1,2}/(26|27)$`
          };
          break;

        case '2-3-years':
          // Properties available in 2-3 years - 2027-2028
          query.Possession_Date = {
            $regex: `^\\d{1,2}/\\d{1,2}/(27|28)$`
          };
          break;

        case '3-4-years':
          // Properties available in 3-4 years - 2028-2029
          query.Possession_Date = {
            $regex: `^\\d{1,2}/\\d{1,2}/(28|29)$`
          };
          break;

        case '5-years':
          // Properties available in 5+ years - 2030+
          query.Possession_Date = {
            $regex: `^\\d{1,2}/\\d{1,2}/(29|3[0-9])$`
          };
          break;

        default:
          // For any other timeline, try to match the text in Possession_Date
          query.Possession_Date = { $regex: timeline, $options: 'i' };
      }
    }

    // Direct Possession_Date filtering
    if (req.query.Possession_Date) {
      query.Possession_Date = req.query.Possession_Date;
    }

    console.log('Wizard Supabase query filters:', JSON.stringify(query, null, 2));

    // Build filters for Supabase (using the actual query parameters)
    const filters: any = {};
    
    // Location filter - use the location from query params
    if (location && String(location) !== 'any') {
      filters.location = String(location);
    }
    
    // Price filters - use minPrice and maxPrice from query params
    if (minPrice) {
      filters.minPrice = parseInt(String(minPrice), 10);
    }
    if (maxPrice) {
      filters.maxPrice = parseInt(String(maxPrice), 10);
    }
    
    // Other filters
    if (query.propertyType) filters.propertyType = query.propertyType;
    if (query.constructionStatus) filters.constructionStatus = query.constructionStatus;
    if (possessionTimeline && String(possessionTimeline) !== 'any') {
      filters.possessionTimeline = String(possessionTimeline);
    }
    
    console.log('Supabase filters being applied:', filters);
    
    // Execute the query using Supabase storage
    const allProperties = await supabaseStorage.getAllProperties(filters);
    
    // Apply additional filters that can't be done in Supabase query
    let properties = allProperties;
    
    // Additional price filtering for configurations array (if Supabase baseprojectprice doesn't match)
    if (minPrice || maxPrice) {
      const min = minPrice ? parseInt(String(minPrice), 10) : 0;
      const max = maxPrice ? parseInt(String(maxPrice), 10) : Infinity;
      
      properties = properties.filter((p: any) => {
        // Check baseprojectprice field
        const basePrice = p.baseprojectprice || p.BaseProjectPrice || p.price || 0;
        if (basePrice >= min && basePrice <= max) return true;
        
        // Check configurations array for BaseProjectPrice
        const configs = p.configurations || [];
        if (Array.isArray(configs) && configs.length > 0) {
          return configs.some((cfg: any) => {
            const cfgPrice = cfg.BaseProjectPrice || cfg.baseProjectPrice || 0;
            return cfgPrice >= min && cfgPrice <= max;
          });
        }
        
        return false;
      });
    }
    
    // Filter by BaseProjectPrice if specified
    if (query['configurations.BaseProjectPrice']) {
      const targetPrice = query['configurations.BaseProjectPrice'];
      properties = properties.filter((p: any) => {
        const configs = p.configurations || [];
        return configs.some((cfg: any) => cfg.BaseProjectPrice === targetPrice);
      });
    }
    
    // Sort by createdAt descending
    properties = properties.sort((a: any, b: any) => {
      const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bDate - aDate;
    });

    console.log(`Wizard retrieved ${properties.length} properties from database`);

    // Transform the results to match the expected format
    const transformedProperties = properties.map(property => {
      // Supabase returns plain objects, not Mongoose documents, so no need for toObject()
      const propertyObj: any = property;

      // Debug: Log possession field mapping for first property
      if (property === properties[0]) {
        console.log('Debug - First property possession fields:');
        console.log('propertyObj.Possession_Date:', propertyObj.Possession_Date);
        console.log('propertyObj.possessionDate:', propertyObj.possessionDate);
        console.log('PropertyName:', propertyObj.ProjectName);
      }

      // Prepare property object with all fields needed for image validation
      const propertyForValidation = {
        ...propertyObj,
        ProjectName: propertyObj.ProjectName || propertyObj.projectName,
        projectName: propertyObj.ProjectName || propertyObj.projectName,
        BuilderName: propertyObj.BuilderName || propertyObj.developerName,
        developerName: propertyObj.BuilderName || propertyObj.developerName,
        builder: propertyObj.BuilderName || propertyObj.developerName || propertyObj.builder,
        Area: propertyObj.Area || propertyObj.location,
        AreaName: propertyObj.AreaName || propertyObj.Area || propertyObj.location,
        location: propertyObj.AreaName || propertyObj.Area || propertyObj.location,
      };

      // Ensure we have the required fields for the frontend
      return {
        _id: propertyObj._id,
        RERA_Number: propertyObj.RERA_Number || propertyObj.reraNumber,
        ProjectName: propertyObj.ProjectName || propertyObj.projectName,
        BuilderName: propertyObj.BuilderName || propertyObj.developerName,
        Area: propertyObj.Area || propertyObj.location,
        Possession_date: propertyObj.Possession_Date || propertyObj.possessionDate,
        Price_per_sft: propertyObj.Price_per_sft || propertyObj.pricePerSqft,
        configurations: propertyObj.configurations || [],
        propertyType: propertyObj.propertyType,
        constructionStatus: propertyObj.constructionStatus,
        images: validateAndCorrectImagePaths(propertyForValidation),
        amenities: propertyObj.amenities || [],
        description: propertyObj.description || propertyObj.remarksComments,
        rating: propertyObj.rating || propertyObj.relaiRating,
        // Include other important fields
        developerName: propertyObj.developerName,
        reraNumber: propertyObj.reraNumber,
        projectName: propertyObj.projectName,
        location: propertyObj.location,
        possessionDate: propertyObj.possessionDate,
        pricePerSqft: propertyObj.pricePerSqft,
        price: propertyObj.price,
        longitude: propertyObj.longitude,
        latitude: propertyObj.latitude,
        bedrooms: propertyObj.bedrooms,
        bathrooms: propertyObj.bathrooms,
        area: propertyObj.area,
        features: propertyObj.features,
        builder: propertyObj.builder,
        possession: propertyObj.possession,
        createdAt: propertyObj.createdAt,
        updatedAt: propertyObj.updatedAt,
        GRID_Score: propertyObj.GRID_Score,
        gridScore: propertyObj.gridScore,
        GridScore: propertyObj.GridScore
      };
    });

    res.json({
      properties: transformedProperties,
      total: transformedProperties.length,
      filters: {
        minPrice: minPrice ? parseInt(String(minPrice), 10) : undefined,
        maxPrice: maxPrice ? parseInt(String(maxPrice), 10) : undefined,
        location: location || undefined,
        configurations: configurations || undefined,
        possessionTimeline: possessionTimeline || undefined
      }
    });

  } catch (error) {
    console.error('Error in wizard properties API:', error);
    res.status(500).json({
      error: 'Failed to fetch properties',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/unique-possession-dates', async (req, res) => {
  try {
    const dates = await supabaseUnifiedStorage.getAllUnifiedProperties().then(properties => {
      return Array.from(new Set(properties.map(p => p.Possession_Date)));
    });
    res.json({ dates });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch possession dates' });
  }
});

// Wizard helper endpoint: return full listing data from Raghu MV (unified_data_DataType_Raghu via properties_hyderabad_listing_mv).
// Single fast read from MV; the wizard does all filtering on the client.
router.get('/raghu', async (_req, res) => {
  try {
    console.log('Property Wizard Raghu endpoint called - fetching all listing properties from Raghu MV');
    const properties = await getAllPropertiesForListing();
    console.log(`Wizard Raghu endpoint returning ${properties.length} properties`);

    res.json({
      properties,
      total: properties.length,
    });
  } catch (error) {
    console.error('Error in wizard Raghu properties API:', error);
    res.status(500).json({
      error: 'Failed to fetch Raghu listing properties',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export { router as wizardPropertiesRouter };