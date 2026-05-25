import { Request, Response } from 'express';
// MongoDB - DEPRECATED, using Supabase instead
// import { Property } from '../mongodb-schemas';
import { supabaseStorage } from '../supabase-storage';

export async function getPropertyCoordinates(req: Request, res: Response) {
  try {
    const { name } = req.query;
    
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Property name is required' });
    }
    
    console.log(`🗺️ Fetching coordinates for property: ${name}`);
    
    // Search for property by name (case-insensitive, partial match)
    const allProperties = await supabaseStorage.getAllProperties();
    const property = allProperties.find((p: any) => {
      const projectName = (p.ProjectName || p.projectName || '').toLowerCase();
      const buildingName = (p.building_name || '').toLowerCase();
      const searchName = name.toLowerCase();
      return projectName.includes(searchName) || buildingName.includes(searchName);
    });
    
    if (!property) {
      console.log(`❌ Property not found: ${name}`);
      return res.status(404).json({ error: 'Property not found' });
    }
    
    // Check for coordinates in different possible fields
    let lat: number | null = null;
    let lng: number | null = null;
    const propertyData = property as any; // Type cast to avoid TypeScript errors
    
    if (propertyData.google_place_location && propertyData.google_place_location.lat && propertyData.google_place_location.lng) {
      lat = propertyData.google_place_location.lat;
      lng = propertyData.google_place_location.lng;
    } else if (propertyData.latitude && propertyData.longitude) {
      lat = propertyData.latitude;
      lng = propertyData.longitude;
    } else if (propertyData.lat && propertyData.lng) {
      lat = propertyData.lat;
      lng = propertyData.lng;
    }
    
    if (lat && lng) {
      console.log(`✅ Found coordinates for ${propertyData.ProjectName || propertyData.projectName}: ${lat}, ${lng}`);
      return res.json({
        lat,
        lng,
        propertyName: propertyData.ProjectName || propertyData.projectName,
        location: propertyData.location || propertyData.Location
      });
    } else {
      console.log(`❌ No coordinates found for property: ${name}`);
      return res.status(404).json({ error: 'Coordinates not available for this property' });
    }
    
  } catch (error) {
    console.error('❌ Error fetching property coordinates:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}