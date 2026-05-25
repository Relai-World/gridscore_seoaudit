import { Request, Response } from 'express';
import { mongodbStorage } from '../mongodb-storage';

// Temporary debugging endpoint to find properties with missing coordinates
export async function debugMissingCoordinatesHandler(req: Request, res: Response) {
  try {
    console.log('Fetching simple properties from database...');
    const allProperties = await mongodbStorage.getAllProperties({});
    
    if (!allProperties) {
      return res.json({ error: 'No properties found', missing_coordinates: [] });
    }

    console.log(`Retrieved ${allProperties.length} properties from database`);
    
    // Transform properties to check coordinates
    const propertiesWithCoordinateInfo = allProperties.map((property: any) => {
      // Extract coordinates from multiple possible field locations
      let coordinates = (property as any).google_place_location || {};
      
      // Handle case where google_place_location is a string like '#N/A', 'N/A', or other invalid values
      if (typeof coordinates === 'string' || coordinates === '#N/A' || coordinates === 'N/A') {
        coordinates = {};
      }
      
      let latitude = coordinates.lat || property.latitude || (property as any).lat || 0;
      let longitude = coordinates.lng || property.longitude || (property as any).lng || 0;
      
      // Check if coordinates are valid
      const hasValidCoords = !!(
        latitude && longitude && 
        latitude !== 0 && longitude !== 0 &&
        latitude !== 'N/A' && longitude !== 'N/A' && 
        latitude !== '#N/A' && longitude !== '#N/A' &&
        typeof latitude === 'number' && typeof longitude === 'number'
      );
      
      return {
        id: property._id,
        ProjectName: property.ProjectName || property.projectName || 'Unknown Project',
        BuilderName: property.BuilderName || property.developerName || 'Unknown Builder',
        AreaName: property.AreaName || property.Area || property.location || 'Unknown Area',
        RERA_Number: property.RERA_Number || property.reraNumber || 'Not Available',
        google_place_location: (property as any).google_place_location,
        direct_latitude: property.latitude || (property as any).lat,
        direct_longitude: property.longitude || (property as any).lng,
        final_latitude: latitude,
        final_longitude: longitude,
        hasValidCoords: hasValidCoords,
        coordinate_issues: {
          google_place_location_type: typeof (property as any).google_place_location,
          google_place_location_value: (property as any).google_place_location,
          latitude_type: typeof latitude,
          longitude_type: typeof longitude,
          latitude_is_zero: latitude === 0,
          longitude_is_zero: longitude === 0,
          latitude_is_string: typeof latitude === 'string',
          longitude_is_string: typeof longitude === 'string'
        }
      };
    });

    // Filter out properties without valid coordinates
    const propertiesWithoutValidCoords = propertiesWithCoordinateInfo.filter(p => !p.hasValidCoords);
    const propertiesWithValidCoords = propertiesWithCoordinateInfo.filter(p => p.hasValidCoords);

    console.log(`🗺️ COORDINATE ANALYSIS: Total ${allProperties.length}, Valid coords: ${propertiesWithValidCoords.length}, Missing coords: ${propertiesWithoutValidCoords.length}`);

    res.json({
      summary: {
        total_properties: allProperties.length,
        properties_with_valid_coordinates: propertiesWithValidCoords.length,
        properties_with_missing_coordinates: propertiesWithoutValidCoords.length,
        coordinate_filtering_active: true
      },
      properties_with_missing_coordinates: propertiesWithoutValidCoords.map(p => ({
        id: p.id,
        project_name: p.ProjectName,
        builder_name: p.BuilderName,
        area_name: p.AreaName,
        rera_number: p.RERA_Number,
        coordinate_issues: p.coordinate_issues,
        google_place_location: p.google_place_location,
        final_coordinates: {
          latitude: p.final_latitude,
          longitude: p.final_longitude
        }
      }))
    });

  } catch (error) {
    console.error('Error in debugMissingCoordinatesHandler:', error);
    res.status(500).json({ 
      error: 'Failed to analyze coordinates', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}