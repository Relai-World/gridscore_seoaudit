import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import { AlertCircle, SearchX, Loader2 } from 'lucide-react';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { BrandLoader } from '@/components/ui/brand-loader';

interface Property {
  id: string;
  projectName: string;
  name?: string;
  latitude: number;
  longitude: number;
  location: string;
  configurations?: Array<{ type: string }>;
  unitType?: string;
  price?: number;
  pricePerSqft?: number;
  googleRating?: number;
  Possession_Date?: string;
  PriceSheet?: number;
}

interface SimplePropertiesMapProps {
  properties: Property[];
}

const containerStyle = {
  width: '100%',
  height: '500px'
};

const defaultCenter = {
  lat: 17.4851,
  lng: 78.3421
};

const SimplePropertiesMap: React.FC<SimplePropertiesMapProps> = ({ properties }) => {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [, navigate] = useLocation();

  // Use shared hook to ensure script is only loaded once
  const { isLoaded, loadError, mapsApiKey: apiKey, isLoadingApiKey: isLoading } = useGoogleMaps();

  // Filter valid properties
  const validProperties = properties.filter(p => 
    p.latitude && p.longitude && p.latitude !== 0 && p.longitude !== 0
  );

  if (isLoading) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <BrandLoader size="lg" text="Loading map..." />
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
        <p>Maps unavailable</p>
      </div>
    );
  }
  
  // Handle script loading error
  if (loadError) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
        <p>Failed to load map script</p>
      </div>
    );
  }
  
  // Handle when script is still loading
  if (!isLoaded) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <BrandLoader size="lg" text="Loading map..." />
      </div>
    );
  }
  
  // Double-check that google.maps is actually available
  if (typeof window === 'undefined' || !window.google || !window.google.maps) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
        <p>Google Maps API not available</p>
      </div>
    );
  }

  if (validProperties.length === 0) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
        <SearchX className="h-8 w-8 text-gray-400 mb-2" />
        <p>No properties to display</p>
      </div>
    );
  }

  const handleMapLoad = (map: google.maps.Map) => {
    // Ensure google.maps is available before using it
    if (typeof window === 'undefined' || !window.google || !window.google.maps) {
      console.error('Google Maps API not available when trying to set bounds');
      return;
    }
    
    if (validProperties.length > 0) {
      try {
        const bounds = new window.google.maps.LatLngBounds();
        validProperties.forEach(property => {
          bounds.extend({
            lat: property.latitude,
            lng: property.longitude
          });
        });
        map.fitBounds(bounds);
      } catch (error) {
        console.error('Error setting map bounds:', error);
      }
    }
  };

  return (
    <div className="w-full mb-8">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={defaultCenter}
        zoom={10}
        onLoad={handleMapLoad}
        options={{
          fullscreenControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          zoomControl: true
        }}
      >
        {validProperties.map((property) => (
          <Marker
            key={property.id}
            position={{
              lat: property.latitude,
              lng: property.longitude
            }}
            onClick={() => setSelectedProperty(property)}
          />
        ))}

        {selectedProperty && (
          <InfoWindow
            position={{
              lat: selectedProperty.latitude,
              lng: selectedProperty.longitude
            }}
            onCloseClick={() => setSelectedProperty(null)}
          >
            <div className="p-4 max-w-[300px]">
              <h3 className="font-bold text-lg mb-2">
                {selectedProperty.projectName || selectedProperty.name}
              </h3>
              <p className="text-gray-600 mb-2">{selectedProperty.location}</p>
              
              <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                <div>
                  <span className="text-gray-500">Configuration:</span>
                  <div className="font-medium">
                    {selectedProperty.configurations?.map(c => c.type).join(', ') || 
                     selectedProperty.unitType || 'N/A'}
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">Possession:</span>
                  <div className="font-medium">{selectedProperty.Possession_Date || 'N/A'}</div>
                </div>
              </div>

              <button
                onClick={() => navigate(getPropertyLinkUrl(selectedProperty))}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded text-sm font-medium hover:bg-blue-700"
                data-testid={`button-map-view-details-${selectedProperty.id}`}
              >
                View Details
              </button>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};

export default SimplePropertiesMap;