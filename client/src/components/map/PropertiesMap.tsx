import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import { AlertCircle, SearchX, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { formatProjectName } from '@/utils/nameFormatter';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { BrandLoader } from '@/components/ui/brand-loader';

// Define interfaces
interface Property {
  id: string;
  property_id?: string;
  projectName: string;
  name?: string;
  latitude: number;
  longitude: number;
  location: string;
  propertyType?: string;
  configurations?: Array<{ type: string; [key: string]: any }>;
  unitType?: string;
  unitTypes?: string;
  configurationDetails?: any[];
  price?: number;
  pricePerSqft?: number;
  constructionStatus?: string;
  images?: string[];
  googleRating?: number;
  totalGoogleRatings?: number;
  AreaName?: string;
  Possession_Date?: string;
  PriceSheet?: number;
  GRID_Score?: string | null;
}

interface PropertiesMapProps {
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

const PropertiesMap: React.FC<PropertiesMapProps> = ({ properties }) => {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [, navigate] = useLocation();

  // Use shared hook to ensure script is only loaded once
  const { isLoaded, loadError, mapsApiKey, isLoadingApiKey, apiKeyError } = useGoogleMaps();
  
  // Filter out properties without valid coordinates
  const validProperties = properties.filter(property => 
    property.latitude && property.longitude && 
    property.latitude !== 0 && property.longitude !== 0
  );

  // Debug logging
  useEffect(() => {
    console.log('🗺️ MAP DEBUG - Component State:', {
      hasApiKey: !!mapsApiKey,
      apiKeyLength: mapsApiKey?.length || 0,
      isLoadingApiKey,
      hasApiKeyError: !!apiKeyError,
      propertiesCount: properties.length,
      validPropertiesCount: validProperties.length
    });
    
    if (validProperties.length > 0) {
      console.log('🗺️ MAP DEBUG - First 3 valid properties:', 
        validProperties.slice(0, 3).map(p => ({
          id: p.id,
          name: p.name || p.projectName,
          lat: p.latitude,
          lng: p.longitude,
          hasValidCoords: !!(p.latitude && p.longitude && p.latitude !== 0 && p.longitude !== 0)
        }))
      );
    }
  }, [mapsApiKey, isLoadingApiKey, apiKeyError, properties.length, validProperties.length]);

  // Handle loading state
  if (isLoadingApiKey) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center">
        <BrandLoader size="lg" text="Loading map..." />
      </div>
    );
  }
  
  // Handle API key error
  if (apiKeyError) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-3" />
        <p className="text-red-600 font-medium mb-2">Unable to load Google Maps</p>
        <p className="text-gray-600 max-w-md">There was an error loading the map. Please try again later.</p>
      </div>
    );
  }
  
  // Handle when API key isn't available
  if (!mapsApiKey) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center">
        <BrandLoader size="lg" text="Initializing map..." />
      </div>
    );
  }
  
  // Handle script loading error
  if (loadError) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-3" />
        <p className="text-red-600 font-medium mb-2">Unable to load Google Maps</p>
        <p className="text-gray-600 max-w-md">There was an error loading the map script. Please try again later.</p>
      </div>
    );
  }
  
  // Handle when script is still loading
  if (!isLoaded) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-3" />
        <p className="text-gray-600">Loading Google Maps...</p>
      </div>
    );
  }
  
  // Double-check that google.maps is actually available
  if (typeof window === 'undefined' || !window.google || !window.google.maps) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="h-8 w-8 text-red-500 mb-3" />
        <p className="text-red-600 font-medium mb-2">Google Maps API not available</p>
        <p className="text-gray-600 max-w-md">The map cannot be displayed. Please refresh the page.</p>
      </div>
    );
  }
  
  // Verify we have properties with coordinates
  if (validProperties.length === 0) {
    return (
      <div className="h-[500px] bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
        <SearchX className="h-8 w-8 text-gray-400 mb-3" />
        <p className="text-gray-700 font-medium mb-2">No properties to display on map</p>
        <p className="text-gray-600 max-w-md">No properties with location data were found.</p>
      </div>
    );
  }

  // Handle map load
  const handleMapLoad = useCallback((map: google.maps.Map) => {
    console.log('🗺️ MAP LOADED with properties:', validProperties.length);
    
    // Ensure google.maps is available before using it
    if (typeof window === 'undefined' || !window.google || !window.google.maps) {
      console.error('Google Maps API not available when trying to set bounds');
      return;
    }
    
    // Fit bounds to show all properties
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
        
        // Set a minimum zoom level to prevent excessive zooming in when there are few properties
        const listener = map.addListener('bounds_changed', () => {
          const zoom = map.getZoom();
          if (zoom && zoom > 14) {
            map.setZoom(14);
          }
          window.google.maps.event.removeListener(listener);
        });
      } catch (error) {
        console.error('Error setting map bounds:', error);
      }
    }
  }, [validProperties]);

  // Navigate to property detail page using SEO-friendly URL
  const handlePropertyClick = useCallback((property: Property) => {
    console.log('Navigating to property detail:', property.id);
    if (property.id) {
      navigate(getPropertyLinkUrl(property));
    }
  }, [navigate]);

  return (
    <div className="relative w-full mb-8">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={defaultCenter}
        zoom={10}
        onLoad={handleMapLoad}
        options={{
          fullscreenControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          zoomControl: true,
          disableDefaultUI: false,
          restriction: {
            latLngBounds: {
              north: 17.8,
              south: 17.2,
              east: 78.7,
              west: 78.2
            }
          }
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
            <div className="max-w-[320px] p-4 bg-white rounded-lg shadow-lg">
              {/* Header Section */}
              <div className="border-b border-gray-200 pb-3 mb-3">
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  {(() => {
                    const name = selectedProperty.projectName || selectedProperty.name || '';
                    return name.split(' ').map(word => 
                      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                    ).join(' ');
                  })()}
                </h3>
                <div className="flex items-center text-sm text-gray-600 mb-2">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {selectedProperty.location}
                </div>
                {selectedProperty.googleRating && (
                  <div className="flex items-center gap-2">
                    <StarRating rating={selectedProperty.googleRating} size="sm" />
                    <span className="text-xs text-gray-500">Google Rating</span>
                  </div>
                )}
              </div>

              {/* Property Details */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 mb-1">Configuration</div>
                    <div className="text-sm font-semibold text-gray-800">
                      {(() => {
                        if (selectedProperty.configurations && Array.isArray(selectedProperty.configurations) && selectedProperty.configurations.length > 0) {
                          const configTypesSet = new Set(selectedProperty.configurations.map((conf: any) => conf && (conf.type || conf.Type || '')).filter(Boolean));
                          const configTypes = Array.from(configTypesSet);
                          return configTypes.length > 0 ? configTypes.join(', ') : 'N/A';
                        }
                        return selectedProperty.unitType || selectedProperty.unitTypes || 'N/A';
                      })()}
                    </div>
                  </div>
                  <div className="flex-1 text-right">
                    <div className="text-xs text-gray-500 mb-1">Possession</div>
                    <div className="text-sm font-semibold text-gray-800">
                      {selectedProperty.Possession_Date || 'N/A'}
                    </div>
                  </div>
                </div>
                
                {/* Price Range */}
                <div className="bg-blue-50 p-2 rounded">
                  <div className="text-xs text-gray-500 mb-1">Price Range</div>
                  <div className="text-sm font-semibold text-blue-600">
                    ₹{selectedProperty.price ? (selectedProperty.price / 100000).toFixed(1) + 'L' : 'N/A'}
                    {selectedProperty.pricePerSqft && (
                      <span className="text-xs text-gray-500 ml-2">
                        (₹{selectedProperty.pricePerSqft}/sq ft)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => handlePropertyClick(selectedProperty)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center justify-center gap-2"
                data-testid={`button-map-view-details-${selectedProperty.id}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View Full Details
              </button>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};

export default PropertiesMap;