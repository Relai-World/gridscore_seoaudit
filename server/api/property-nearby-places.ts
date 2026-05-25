import { Request, Response } from 'express';
// MongoDB - DEPRECATED, using Supabase instead
// import { Property } from '../mongodb-schemas';
import { supabaseStorage } from '../supabase-storage';

interface PlaceDetail {
  name: string;
  distance: string;
  duration: string;
  rating?: number;
}

interface PlaceCategory {
  type: string;
  count: number;
  places: PlaceDetail[];
}

interface TransitInfo {
  name: string;
  distance: string;
  duration: string;
  type: string;
}

interface NearbyPlacesData {
  amenities: PlaceCategory[];
  transitPoints: TransitInfo[];
}

export async function getPropertyNearbyPlaces(req: Request, res: Response) {
  try {
    const { lat, lng, propertyName, location } = req.query;
    
    let property = null;
    
    // If we have coordinates, try to find property by coordinates
    if (lat && lng) {
      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      
      console.log(`🗺️ Finding property near coordinates: ${latitude}, ${longitude}`);
      
      // Find property with matching coordinates (within a small range)
      const allProperties = await supabaseStorage.getAllProperties();
      property = allProperties.find((p: any) => {
        const loc = p.google_place_location || {};
        const propLat = typeof loc === 'object' ? loc.lat : null;
        const propLng = typeof loc === 'object' ? loc.lng : null;
        if (propLat && propLng) {
          return Math.abs(propLat - latitude) <= 0.01 && Math.abs(propLng - longitude) <= 0.01;
        }
        return false;
      });
      
      // If no exact match, find by property name
      if (!property && propertyName) {
        const searchName = String(propertyName).toLowerCase();
        property = allProperties.find((p: any) => {
          const projName = (p.ProjectName || p.projectName || '').toLowerCase();
          return projName.includes(searchName);
        });
      }
    }
    // If no coordinates, find by property name
    else if (propertyName) {
      console.log(`🗺️ Finding property by name: ${propertyName}`);
      const allProperties = await supabaseStorage.getAllProperties();
      const searchName = String(propertyName).toLowerCase();
      property = allProperties.find((p: any) => {
        const projName = (p.ProjectName || p.projectName || '').toLowerCase();
        return projName.includes(searchName);
      });
    }
    
    if (!property) {
      return res.status(404).json({
        error: 'Property not found'
      });
    }
    
    console.log(`🗺️ Found property: ${property.ProjectName || property.projectName}`);
    
    // Extract nearby places data from MongoDB
    const nearbyPlacesData: NearbyPlacesData = {
      amenities: [],
      transitPoints: []
    };
    
    // Cast property to any to access Supabase unified_data_DataType_Raghu fields
    // These fields (nearest_hospitals, hospitals_count, etc.) exist in the unified_data_DataType_Raghu table
    // but are not part of the IProperty interface, so we use type assertion
    const prop = property as any;
    
    // Process hospitals
    if (prop.nearest_hospitals && Array.isArray(prop.nearest_hospitals)) {
      const hospitals = prop.nearest_hospitals.map((h: any) => ({
        name: h.name,
        distance: `${h.distance} km`,
        duration: `${Math.round(parseFloat(h.distance) * 2)} min`,
        rating: h.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'Hospitals',
        count: prop.hospitals_count || hospitals.length,
        places: hospitals
      });
    }
    
    // Process shopping malls
    if (prop.nearest_shopping_malls && Array.isArray(prop.nearest_shopping_malls)) {
      const malls = prop.nearest_shopping_malls.map((m: any) => ({
        name: m.name,
        distance: `${m.distance} km`,
        duration: `${Math.round(parseFloat(m.distance) * 2)} min`,
        rating: m.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'Shopping Malls',
        count: prop.shopping_malls_count || malls.length,
        places: malls
      });
    }
    
    // Process schools
    if (prop.nearest_schools && Array.isArray(prop.nearest_schools)) {
      const schools = prop.nearest_schools.map((s: any) => ({
        name: s.name,
        distance: `${s.distance} km`,
        duration: `${Math.round(parseFloat(s.distance) * 2)} min`,
        rating: s.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'Schools',
        count: prop.schools_count || schools.length,
        places: schools
      });
    }
    
    // Process restaurants
    if (prop.nearest_restaurants && Array.isArray(prop.nearest_restaurants)) {
      const restaurants = prop.nearest_restaurants.map((r: any) => ({
        name: r.name,
        distance: `${r.distance} km`,
        duration: `${Math.round(parseFloat(r.distance) * 2)} min`,
        rating: r.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'Restaurants',
        count: prop.restaurants_count || restaurants.length,
        places: restaurants
      });
    }
    
    // Process supermarkets
    if (prop.nearest_supermarkets && Array.isArray(prop.nearest_supermarkets)) {
      const supermarkets = prop.nearest_supermarkets.map((s: any) => ({
        name: s.name,
        distance: `${s.distance} km`,
        duration: `${Math.round(parseFloat(s.distance) * 2)} min`,
        rating: s.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'Supermarkets',
        count: prop.supermarkets_count || supermarkets.length,
        places: supermarkets
      });
    }
    
    // Process IT offices
    if (prop.nearest_it_offices && Array.isArray(prop.nearest_it_offices)) {
      const itOffices = prop.nearest_it_offices.map((it: any) => ({
        name: it.name,
        distance: `${it.distance} km`,
        duration: `${Math.round(parseFloat(it.distance) * 2)} min`,
        rating: it.rating
      }));
      nearbyPlacesData.amenities.push({
        type: 'IT Companies',
        count: prop.it_offices_count || itOffices.length,
        places: itOffices
      });
    }
    
    // Process transit points
    if (prop.nearest_metro_station && Array.isArray(prop.nearest_metro_station)) {
      prop.nearest_metro_station.forEach((metro: any) => {
        nearbyPlacesData.transitPoints.push({
          name: metro.name,
          distance: `${metro.distance} km`,
          duration: `${Math.round(parseFloat(metro.distance) * 2)} min`,
          type: 'metro'
        });
      });
    }
    
    if (prop.nearest_railway_station && Array.isArray(prop.nearest_railway_station)) {
      prop.nearest_railway_station.forEach((railway: any) => {
        nearbyPlacesData.transitPoints.push({
          name: railway.name,
          distance: `${railway.distance} km`,
          duration: `${Math.round(parseFloat(railway.distance) * 2)} min`,
          type: 'train'
        });
      });
    }
    
    if (prop.nearest_orr_access && Array.isArray(prop.nearest_orr_access)) {
      prop.nearest_orr_access.forEach((orr: any) => {
        nearbyPlacesData.transitPoints.push({
          name: orr.name,
          distance: `${orr.distance} km`,
          duration: `${Math.round(parseFloat(orr.distance) * 2)} min`,
          type: 'highway'
        });
      });
    }
    
    console.log(`🗺️ Returning nearby places data for ${property.ProjectName || property.projectName}`);
    console.log(`🗺️ Amenities found: ${nearbyPlacesData.amenities.length} categories`);
    console.log(`🗺️ Transit points found: ${nearbyPlacesData.transitPoints.length} points`);
    
    res.json(nearbyPlacesData);
    
  } catch (error: any) {
    console.error('Error fetching nearby places:', error);
    res.status(500).json({
      error: 'Failed to fetch nearby places',
      details: error.message
    });
  }
}