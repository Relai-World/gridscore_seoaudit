import React from 'react';

interface PropertyMapProps {
  latitude: number;
  longitude: number;
  propertyName: string;
  location: string;
}

// Create a Google Maps Embed API URL with optimal search parameters
function createGoogleMapsEmbedUrl(
  apiKey: string, 
  propertyName: string, 
  location: string, 
  lat: number | undefined, 
  lng: number | undefined
): string {
  // If we have valid coordinates, use them directly
  if (lat && lng && lat !== 0 && lng !== 0) {
    return `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${lat},${lng}&zoom=16`;
  }
  
  // For property search, combine propertyName with "real estate" and location for better accuracy
  // The propertyName is the most important identifier for finding the exact project
  const formattedPropertyName = propertyName.replace(/\s+/g, '+');
  const formattedLocation = location.replace(/\s+/g, '+');
  
  // Create a search query that emphasizes finding the property development by name
  const searchQuery = encodeURIComponent(`${formattedPropertyName} real estate project ${formattedLocation} Hyderabad`);
  
  return `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${searchQuery}&zoom=16`;
}

export default function PropertyMap({ latitude, longitude, propertyName, location }: PropertyMapProps) {
  const mapApiKey = typeof import.meta.env.VITE_GOOGLE_MAPS_KEY === 'string'
    ? import.meta.env.VITE_GOOGLE_MAPS_KEY
    : '';
  const error: string | null = mapApiKey ? null : 'VITE_GOOGLE_MAPS_KEY is not set';

  if (error || !mapApiKey) {
    return (
      <div className="h-[400px] bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
        <p className="text-gray-500">{error || 'Map cannot be displayed at this time.'}</p>
        <p className="text-sm text-gray-400 mt-2">Property is located at: {location}</p>
      </div>
    );
  }

  // Using Google Maps Embed API which loads in a different way than the Maps JavaScript API
  // This avoids conflicts with the PropertiesMap component that uses the JavaScript API directly
  const mapsUrl = createGoogleMapsEmbedUrl(mapApiKey, propertyName, location, latitude, longitude);
  
  // Log the map URL for debugging (without the API key)
  const debugUrl = mapsUrl.replace(mapApiKey, 'API_KEY_HIDDEN');
  console.log(`Loading map for ${propertyName} using URL: ${debugUrl}`);
  
  const handleMapClick = () => {
    // Open Google Maps with the specific coordinates or property search
    let googleMapsUrl;
    if (latitude && longitude && latitude !== 0 && longitude !== 0) {
      googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
    } else {
      const searchQuery = encodeURIComponent(`${propertyName} ${location} Hyderabad`);
      googleMapsUrl = `https://www.google.com/maps/search/${searchQuery}`;
    }
    window.open(googleMapsUrl, '_blank');
  };

  return (
    <div className="relative h-[400px] rounded-lg overflow-hidden group">
      <iframe
        title={`Map of ${propertyName}`}
        width="100%"
        height="100%"
        frameBorder="0"
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={mapsUrl}
      ></iframe>
      
      {/* Clickable overlay */}
      <div 
        className="absolute inset-0 bg-transparent cursor-pointer group-hover:bg-black group-hover:bg-opacity-10 transition-all duration-200 flex items-center justify-center"
        onClick={handleMapClick}
        title="Click to open in Google Maps"
      >
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
          <span className="text-sm font-medium">Open in Google Maps</span>
        </div>
      </div>
    </div>
  );
}