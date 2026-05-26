import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { propertyChatbotHandler } from "./api/property-chatbot";
import { insertContactInquirySchema } from "@shared/schema";
import { getAllPropertiesHandler } from "./api/all-properties";
import { getSimplePropertiesHandler } from "./api/simple-properties";
import { debugPropertiesHandler } from "./api/debug-properties";
import { debugMissingCoordinatesHandler } from "./api/debug-missing-coordinates";
import {
  getAllPropertiesFromDatabaseHandler,
  getPropertyByIdFromDatabaseHandler,
  getPropertiesWithPrioritizedImagesHandler
} from "./api/all-properties-db";
import { getPropertyById as getPropertyByIdFromSheets } from "./api/google-sheets-fixed";
import { getLocationsFromDatabaseHandler } from "./api/property-locations-db";
import { getFilterOptionsHandler, getPriceRangeHandler } from "./api/filter-options-db";
import { searchImagesHandler, imageSearchCacheStatsHandler } from "./api/image-search";
import { mapImagesHandler, imageCacheStatsHandler } from "./api/google-maps-images";
import { mapsApiKeyHandler } from "./api/maps-api-key";
// import { propertyNearbyPlacesHandler, nearbyPlacesCacheStatsHandler } from "./api/property-nearby-places";
import { getUniqueLocationsHandler } from "./api/property-locations";
import { geocodeAllProperties } from "./api/geocode-properties";
import { getResidentialProperties } from "./api/residential-properties";
import { getPlotProperties } from "./api/plots-properties";
import { getPropertyById } from "./api/property-by-id";
import { bulkFetchPropertyImagesHandler } from "./api/bulk-fetch-property-images";
// import { getDatabaseStatus } from "./api/database-status";
import { geocodeExactProperties } from "./api/geocode-exact-properties";
import { fetchGooglePlacesRatings, getCachedGoogleRatings } from "./api/google-places-ratings";
import { geocodeAllPropertyLocations } from "./api/property-geocoding";
import { fixWaterProperties } from "./api/fix-water-properties";
import { saveCurrentLocations } from "./api/save-current-locations";
import { getGeocodedLocationsHandler } from "./api/property-geocoded-locations";
import { SmsService } from "./smsService";
import { wizardPropertiesRouter } from "./api/wizard-properties";
import { propertiesRadiusSearchHandler } from "./api/properties-radius-search";
import { geocodeLocationsHandler } from "./api/geocode-locations";
import { geocodeHandler, preloadLocations, getGeocodeCacheStats, getLocationFromCoordinates } from "./api/geocode-simple";
import { refreshGeocoding } from "./api/refresh-geocoding";
import { fixPropertyLocations } from "./api/fix-property-locations";
import { getAirQuality } from "./api/air-quality";
import { getPropertyNearbyPlaces } from "./api/property-nearby-places";
import { getPropertyCoordinates } from "./api/property-coordinates";
import { radiusSearchHandler } from "./api/radius-search-simple";
import { radiusSearchDbHandler } from "./api/radius-search-db";
import { importDataToDbHandler, getImportStatusHandler } from "./api/import-data-to-db";
import { directImportHandler, checkPropertiesJsonHandler } from "./api/direct-import-from-json";
import { importCsvToDbHandler, getCsvImportStatusHandler } from "./api/import-csv-to-db";
import { n8nBotProxyHandler } from "./api/n8n-bot";
import { blogRouter } from "./api/blog";
import { adminBlogRouter } from "./api/admin-blog";
import { adminAuthRouter } from "./api/admin-auth";
import calendarRouter from "./routes/calendar";
import { paymentRouter } from "./api/payment-routes";
import {
  getConversationsHandler,
  getConversationHandler,
  saveConversationHandler,
  deleteConversationHandler
} from "./api/chat-conversations";
import {
  getOrCreateUserSession,
  createNewConversation,
  getConversationsForUser,
  getMessagesForConversation,
  saveMessageToConversation,
  updateConversationTitle,
  deleteConversation
} from "./api/chat-sessions";
import {
  getCacheStatsHandler,
  manualCleanupHandler
} from "./api/chat-cache-manager";
import { db } from "./db";
import {
  fetchAndStorePropertyImagesDrizzle,
  bulkFetchAndStoreImagesDrizzle,
  getPropertyImagesDrizzle,
  getImageStatsDrizzle,
  fetchAndStoreAllPropertyImagesSupabase
} from "./api/property-images";
import { proxyImageHandler } from "./api/proxy-image";
// MongoDB storage - DEPRECATED, use supabaseStorage instead
// import { mongodbStorage } from "./mongodb-storage";
import { supabaseUnifiedStorage } from "./supabase-unified-storage";
import { supabaseStorage } from "./supabase-storage";
import {
  transformAndImportProperties,
  transformPropertyDataOnly,
  validateProperties
} from "./api/transform-property-data";
import {
  populateAllPropertyImagesHandler,
  populateSpecificPropertyImagesHandler,
  checkPropertyImagesStatusHandler
} from "./api/populate-images";
import { createAdvancedRateLimit, protectPropertyData, obfuscatePropertyDataResponse, validateUserAgent } from "./antiScraping";
import { getPropertyGridScoreHandler, getBulkGridScoresHandler, updateGridScoresInDbHandler } from "./api/grid-score";
import cors from 'cors';
import path from 'path';
import { supabaseProxyHandler } from "./supabase-local-proxy";
import { sql } from './db-sql';
import { getPropertyStatsHandler } from "./api/property-stats";
import { getPropertiesListBffHandler } from "./api/properties-list-bff";
import { resolvePath } from './utils/path-utils';
import { getEncryptedPropertiesHandler, decodePropertyDataHandler } from "./api/encrypted-properties";
import { trackPageView, progressiveAccessControl, getSessionAnalytics } from "./api/progressive-access";
import { verifyRecaptchaToken } from "./utils/recaptcha";
import { supabase } from "./supabase";

/**
 * Preload all unique locations from the database to minimize API calls 
 * This function runs once at server startup
 */
async function preloadAllLocationsFromDb() {
  console.log("Starting preload of all unique locations from database...");
  try {
    // Get all unique locations from database
    const properties = await supabaseStorage.getAllProperties();

    if (!properties || properties.length === 0) {
      console.log("No properties found in database to preload locations");
      return;
    }

    // Extract all unique location names, filter out empty strings
    const allLocations = properties
      .map(p => p.location || "")
      .filter(location => location.trim() !== "")
      .filter((loc, index, self) => self.indexOf(loc) === index); // remove duplicates

    console.log(`Found ${allLocations.length} unique locations to preload from database`);

    // Preload them in batches to respect rate limits
    const batchSize = 25;
    for (let i = 0; i < allLocations.length; i += batchSize) {
      const locationsBatch = allLocations.slice(i, i + batchSize);
      const geocodedCount = await preloadLocations(locationsBatch);
      console.log(`Preloaded batch ${i / batchSize + 1}: ${geocodedCount} locations geocoded`);

      // Add a delay between batches to avoid rate limits
      if (i + batchSize < allLocations.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log("Finished preloading all unique locations from database");
  } catch (error) {
    console.error("Error preloading locations from database:", error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Start preloading all locations in the background
  // This runs asynchronously so it doesn't block server startup
  // preloadAllLocationsFromDb().catch(err => 
  //   console.error("Background location preloading failed:", err)
  // );

  // Allow all origins (for development)
  app.use(cors());



  // Apply enhanced anti-scraping protection to all property endpoints - MUCH MORE AGGRESSIVE
  const propertyRateLimit = createAdvancedRateLimit(15 * 60 * 1000, 100); // 100 requests per 15 minutes
  const propertyDataProtection = protectPropertyData;
  const userAgentValidation = validateUserAgent;

  // Re-enabled anti-scraping with full configuration (User-Agent checks, Rate Limits, and Obfuscation)
  app.use('/api/all-properties*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/properties*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/property*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/simple-properties*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/residential-properties*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/plots-properties*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/filter-options*', userAgentValidation, propertyRateLimit, propertyDataProtection);
  app.use('/api/radius-search*', userAgentValidation, propertyRateLimit, propertyDataProtection);

  // Remove homepage protection to allow legitimate website access
  // Only protect API endpoints, not the actual website pages

  // API routes
  app.all('/api/supabase-proxy/rest/v1/:tableName', supabaseProxyHandler);
  app.post('/api/property-chatbot', propertyChatbotHandler);
  app.get('/api/property-stats', getPropertyStatsHandler);
  app.get('/api/properties/list/full', getPropertiesListBffHandler); // Must be before /properties/:id
  
  // SEO Pages Endpoint
  app.get('/api/seo-pages/:slug', async (req, res) => {
    try {
      const { slug } = req.params;
      const { data, error } = await supabase
        .from('seo_landing_pages')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'SEO landing page not found' });
      }

      res.json(data);
    } catch (err) {
      console.error('Error fetching SEO landing page:', err);
      res.status(500).json({ error: 'Failed to fetch SEO landing page' });
    }
  });

  // Properties API - Google Sheets version
  app.get('/api/all-properties-sheets', getAllPropertiesHandler);

  // Properties API - Database version
  app.get('/api/all-properties', trackPageView, progressiveAccessControl, getSimplePropertiesHandler); // Use simple endpoint temporarily with access control
  app.get('/api/simple-properties', getSimplePropertiesHandler); // Simple properties endpoint without access control
  app.get('/api/all-properties-db', getAllPropertiesFromDatabaseHandler);
  app.get('/api/debug-properties', debugPropertiesHandler);
  app.get('/api/debug-missing-coordinates', debugMissingCoordinatesHandler);
  app.get('/api/properties-db', getAllPropertiesFromDatabaseHandler);
  app.get('/api/prioritized-properties', getAllPropertiesFromDatabaseHandler);

  // Supabase Unified Data API routes
  app.get('/api/supabase/properties', async (req, res) => {
    try {
      const properties = await supabaseUnifiedStorage.getAllUnifiedProperties(req.query);
      res.json(properties);
    } catch (error) {
      console.error('Error fetching Supabase properties:', error);
      res.status(500).json({ error: 'Failed to fetch properties' });
    }
  });

  app.get('/api/supabase/properties/:id', async (req, res) => {
    try {
      const property = await supabaseUnifiedStorage.getUnifiedPropertyById(req.params.id);
      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json(property);
    } catch (error) {
      console.error('Error fetching Supabase property:', error);
      res.status(500).json({ error: 'Failed to fetch property' });
    }
  });

  // Property Wizard API - uses same filtering logic as All Properties page
  app.use('/api/wizard-properties', wizardPropertiesRouter);

  // POST endpoint for property wizard (converts form data to query parameters)
  app.post('/api/properties', async (req: Request, res: Response) => {
    try {
      console.log('POST /api/properties called with body:', req.body);
      const { budget, propertyType, location, communityType, possessionTimeline } = req.body;

      // Convert POST body to query parameters for the wizard API
      const queryParams = new URLSearchParams();

      if (budget && budget !== 'any') queryParams.append('budget', budget);
      if (propertyType && propertyType !== 'any') queryParams.append('propertyType', propertyType);
      if (location && location !== 'any') queryParams.append('location', location);
      if (communityType && communityType !== 'any') queryParams.append('communityType', communityType);
      if (possessionTimeline && possessionTimeline !== 'any') queryParams.append('possessionTimeline', possessionTimeline);

      console.log('Redirecting to wizard API with params:', queryParams.toString());

      // Make internal request to wizard API
      const wizardApiUrl = `/api/wizard-properties?${queryParams.toString()}`;

      // Build filters object for storage.getAllProperties
      const filters: any = {};

      // Convert budget string to minPrice/maxPrice
      if (budget && budget !== 'any') {
        const budgetStr = budget.toLowerCase();
        console.log('Converting budget string:', budgetStr);

        if (budgetStr === 'under-50l') {
          filters.maxPrice = 5000000; // 50L
        } else if (budgetStr === 'above-2cr') {
          // For "Above 2Cr", show all properties regardless of budget
          // No budget filters applied
        } else if (budgetStr === '50l-75l') {
          filters.minPrice = 5000000; // 50L
          filters.maxPrice = 7500000; // 75L
        } else if (budgetStr === '75l-1cr') {
          filters.minPrice = 7500000; // 75L
          filters.maxPrice = 10000000; // 1Cr
        } else if (budgetStr === '1cr-1.5cr') {
          filters.minPrice = 10000000; // 1Cr
          filters.maxPrice = 15000000; // 1.5Cr
        } else if (budgetStr === '1.5cr-2cr') {
          filters.minPrice = 15000000; // 1.5Cr
          filters.maxPrice = 20000000; // 2Cr
        }
      }

      // Add other filters
      if (propertyType && propertyType !== 'any') {
        filters.propertyType = propertyType;
      }
      if (location && location !== 'any') {
        filters.Area = { $regex: location, $options: 'i' };
      }
      if (communityType && communityType !== 'any') {
        filters.communityType = communityType;
      }
      if (possessionTimeline && possessionTimeline !== 'any') {
        filters.possessionTimeline = possessionTimeline;
      }

      console.log('Final filters for wizard:', filters);

      // Use storage.getAllProperties with filters
      const properties = await supabaseStorage.getAllProperties(filters);

      console.log(`POST /api/properties retrieved ${properties.length} properties`);

      res.json({
        properties,
        total: properties.length,
        filters: filters
      });

    } catch (error) {
      console.error('Error in POST /api/properties:', error);
      res.status(500).json({
        error: 'Failed to fetch properties',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Plots properties endpoint
  app.get('/api/plots-properties', getPlotProperties);

  // Property by ID endpoint
  app.get('/api/property-by-id/:id', getPropertyById);
  app.get('/api/properties/:id', getPropertyById);

  // Advanced anti-scraping encrypted API
  app.get('/api/encrypted-properties', propertyRateLimit, getEncryptedPropertiesHandler);
  app.post('/api/decode-property', propertyRateLimit, decodePropertyDataHandler);

  app.get('/api/search-images', searchImagesHandler);
  app.get('/api/map-images', mapImagesHandler);
  app.get('/api/maps-api-key', mapsApiKeyHandler);
  // app.get('/api/property-nearby-places', propertyNearbyPlacesHandler);
  app.get('/api/property-locations', getUniqueLocationsHandler);
  app.get('/api/property-geocoded-locations', getLocationsFromDatabaseHandler);
  app.get('/api/property-locations-db', getLocationsFromDatabaseHandler);
  app.get('/api/properties-radius-search', propertiesRadiusSearchHandler);
  app.get('/api/geocode-locations', geocodeLocationsHandler);
  app.get('/api/geocode', geocodeHandler);
  app.get('/api/radius-search-sheets', radiusSearchHandler);
  app.get('/api/radius-search', radiusSearchDbHandler);
  app.get('/api/radius-search-db', radiusSearchDbHandler);
  app.get('/api/image-cache-stats', imageCacheStatsHandler);
  app.get('/api/image-search-cache-stats', imageSearchCacheStatsHandler);
  app.get('/api/bulk-fetch-property-images', bulkFetchPropertyImagesHandler);
  // app.get('/api/nearby-places-cache-stats', nearbyPlacesCacheStatsHandler);
  app.get('/api/geocode-cache-stats', getGeocodeCacheStats);
  app.get('/api/geocode-all-properties', geocodeAllProperties);
  app.get('/api/geocode-exact-properties', geocodeExactProperties);
  app.post('/api/google-places-ratings', fetchGooglePlacesRatings);
  app.get('/api/google-places-ratings', getCachedGoogleRatings);
  app.get('/api/geocode-exact-locations', geocodeAllPropertyLocations);
  app.get('/api/fix-water-properties', fixWaterProperties);
  app.get('/api/save-current-locations', saveCurrentLocations);
  app.get('/api/filter-options', getFilterOptionsHandler);
  app.get('/api/filter-options/price-range', getPriceRangeHandler);

  // Database import routes
  app.get('/api/import-data-to-db', importDataToDbHandler);
  app.get('/api/import-status', getImportStatusHandler);

  // Direct import from local JSON file
  app.get('/api/direct-import', directImportHandler);
  app.get('/api/check-properties-json', checkPropertiesJsonHandler);

  // CSV import from local file
  app.get('/api/import-csv-to-db', importCsvToDbHandler);
  app.get('/api/csv-import-status', getCsvImportStatusHandler);

  // Get property by ID - Google Sheets version
  app.get('/api/properties-sheets/:id', getPropertyByIdFromSheets);

  // Get property by ID - Database version
  app.get('/api/properties/:id', getPropertyByIdFromDatabaseHandler);
  app.get('/api/properties-db/:id', getPropertyByIdFromDatabaseHandler);

  // Set property coordinates endpoint
  app.post('/api/properties/:id/set-coords', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { latitude, longitude } = req.body;

      if (typeof latitude !== 'number' || typeof longitude !== 'number') {
        return res.status(400).json({
          error: 'Invalid coordinates. latitude and longitude must be numbers.'
        });
      }

      const success = await supabaseStorage.updatePropertyCoordinates(id, latitude, longitude);

      if (success) {
        res.json({
          success: true,
          message: 'Property coordinates updated successfully',
          propertyId: id,
          coordinates: { latitude, longitude }
        });
      } else {
        res.status(404).json({
          error: 'Property not found or coordinates could not be updated'
        });
      }
    } catch (error) {
      console.error('Error updating property coordinates:', error);
      res.status(500).json({
        error: 'Failed to update property coordinates',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Database debug endpoint
  app.get('/api/db-debug', async (req: Request, res: Response) => {
    const dbUrl = process.env.DATABASE_URL || '';
    const maskedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');

    try {
      // 1. Test connection
      await sql`SELECT 1`;
      
      // 2. Get list of tables
      const tables = await sql`
        SELECT tablename 
        FROM pg_catalog.pg_tables 
        WHERE schemaname = 'public'
      `;
      const tableNames = tables.map(t => t.tablename);

      // 3. Get list of views/matviews
      const matviews = await sql`
        SELECT matviewname FROM pg_catalog.pg_matviews
      `;
      const views = await sql`
        SELECT viewname FROM pg_catalog.pg_views WHERE schemaname = 'public'
      `;
      const viewNames = [
        ...matviews.map(v => v.matviewname),
        ...views.map(v => v.viewname)
      ];

      // 4. Test query properties_hyderabad_projects_mvv
      let viewQueryError = null;
      let rowCount = 0;
      try {
        const countRes = await sql`SELECT COUNT(*) FROM properties_hyderabad_projects_mvv`;
        rowCount = parseInt(countRes[0].count, 10);
      } catch (err: any) {
        viewQueryError = err.message || err;
      }

      res.json({
        status: 'success',
        databaseUrl: maskedUrl,
        connection: 'connected',
        tables: tableNames,
        views: viewNames,
        mvQuery: {
          success: !viewQueryError,
          rowCount,
          error: viewQueryError
        }
      });
    } catch (error: any) {
      res.status(500).json({
        status: 'error',
        databaseUrl: maskedUrl,
        connection: 'failed',
        error: error.message || error
      });
    }
  });

  // Database status endpoint for troubleshooting
  // app.get('/api/database-status', getDatabaseStatus);

  // n8n AI Bot proxy endpoint
  app.post('/api/n8n-bot', n8nBotProxyHandler);

  // Chat conversation endpoints
  app.get('/api/chat-conversations', getConversationsHandler);
  app.post('/api/chat-conversations', saveConversationHandler);
  app.get('/api/chat-conversations/:conversationId', getConversationHandler);
  app.delete('/api/chat-conversations/:conversationId', deleteConversationHandler);

  // Chat session endpoints - New enhanced session management
  app.post('/api/chat-sessions/user', getOrCreateUserSession);
  app.post('/api/chat-sessions/conversations', createNewConversation);
  app.get('/api/chat-sessions/:userSessionId/conversations', getConversationsForUser);
  app.get('/api/chat-sessions/conversations/:conversationId/messages', getMessagesForConversation);
  app.post('/api/chat-sessions/conversations/messages', saveMessageToConversation);
  app.put('/api/chat-sessions/conversations/:conversationId/title', updateConversationTitle);
  app.delete('/api/chat-sessions/conversations/:conversationId', deleteConversation);

  // Chat cache management endpoints
  app.get('/api/chat-cache/stats', getCacheStatsHandler);
  app.post('/api/chat-cache/cleanup', manualCleanupHandler);

  // Contact property expert endpoint
  app.post('/api/contact-property-expert', async (req: Request, res: Response) => {
    try {
      // Verify reCAPTCHA token - now mandatory for security
      const recaptchaToken = req.body.recaptchaToken;
      if (!recaptchaToken) {
        return res.status(400).json({
          error: 'Security verification required',
          message: 'Please refresh the page and try again'
        });
      }

      const recaptchaResult = await verifyRecaptchaToken(recaptchaToken);
      if (!recaptchaResult.success) {
        console.warn('reCAPTCHA verification failed for contact form:', recaptchaResult.error);
        return res.status(400).json({
          error: 'Security verification failed',
          message: 'Please refresh the page and try again'
        });
      }

      console.log('reCAPTCHA verification successful:', { score: recaptchaResult.score, action: recaptchaResult.action });

      const parseResult = insertContactInquirySchema.safeParse(req.body);

      if (!parseResult.success) {
        return res.status(400).json({
          error: 'Invalid contact information',
          details: parseResult.error.format()
        });
      }

      const contactInquiry = await supabaseStorage.createContactInquiry(parseResult.data);

      res.status(201).json({
        success: true,
        message: 'Contact request submitted successfully',
        data: contactInquiry
      });
    } catch (error) {
      console.error('Error submitting contact request:', error);
      res.status(500).json({
        error: 'Failed to submit contact request',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Refresh geocoding endpoint to fix water locations
  app.post('/api/refresh-geocoding', refreshGeocoding);

  // Air quality endpoint
  app.get('/api/air-quality', getAirQuality);

  // Property nearby places endpoint (new MongoDB version)
  app.get('/api/property-nearby-places-db', getPropertyNearbyPlaces);

  // Property coordinates endpoint
  app.get('/api/property-coordinates', getPropertyCoordinates);

  // Fix property locations endpoint
  app.post('/api/fix-property-locations', fixPropertyLocations);

  // Air quality endpoint
  app.get('/api/air-quality', getAirQuality);

  // Blog routes
  app.use('/api/blog', blogRouter);
  app.use('/api/admin/auth', adminAuthRouter);
  app.use('/api/admin', adminBlogRouter);

  // Calendar routes
  app.use('/api/calendar', calendarRouter);
  // Mount payment router at multiple prefixes for AWS nginx compatibility
  // This allows PayU callbacks to work even when nginx doesn't proxy /api/* routes
  app.use(['/api/payment', '/payment-callback', '/payu'], paymentRouter);

  // Block any _payment routes from being handled by our server - these should only go to PayU
  app.use('*_payment*', (req, res) => {
    return res.status(404).json({
      error: 'Payment processing should go to PayU gateway, not this server',
      message: 'This endpoint should only be accessed at secure.payu.in',
      redirectTo: 'https://secure.payu.in'
    });
  });

  // PayU callbacks will be handled through the standard success/failure URLs
  // configured in the payment initiation (/api/payment/success and /api/payment/failure)

  // Property Image Storage API routes
  app.post('/api/property-images/:propertyId/fetch', fetchAndStorePropertyImagesDrizzle);
  app.post('/api/property-images/bulk-fetch', bulkFetchAndStoreImagesDrizzle);
  app.post('/api/property-images/fetch-all', fetchAndStoreAllPropertyImagesSupabase);
  app.get('/api/property-images/:propertyId', getPropertyImagesDrizzle);
  app.get('/api/property-images-stats', getImageStatsDrizzle);

  // Property Data Transformation API routes
  app.post('/api/transform-properties', transformPropertyDataOnly);
  app.post('/api/transform-and-import-properties', transformAndImportProperties);
  app.post('/api/validate-properties', validateProperties);

  // Property Images Population API routes
  app.post('/api/populate-property-images', populateAllPropertyImagesHandler);
  app.post('/api/populate-specific-property-images', populateSpecificPropertyImagesHandler);
  app.get('/api/property-images-status', checkPropertyImagesStatusHandler);

  // Proxy image handler
  app.get('/api/proxy-image', proxyImageHandler);

  // GRID Score API routes
  app.get('/api/grid-score/:projectName', getPropertyGridScoreHandler);
  app.get('/api/grid-scores/bulk', getBulkGridScoresHandler);
  app.post('/api/grid-scores/update', updateGridScoresInDbHandler);

  // Add this route near your other /api/geocode routes:
  app.get('/api/reverse-geocode', async (req: Request, res: Response) => {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng query parameters are required' });
    }
    try {
      const areas = await getLocationFromCoordinates(Number(lat), Number(lng));
      console.log('Google reverse geocode API results:', areas);
      res.json({ areas });
    } catch (error) {
      res.status(500).json({ error: 'Failed to reverse geocode coordinates' });
    }
  });

  // Session analytics endpoint
  app.get('/api/analytics/sessions', getSessionAnalytics);

  const httpServer = createServer(app);
  return httpServer;
}
