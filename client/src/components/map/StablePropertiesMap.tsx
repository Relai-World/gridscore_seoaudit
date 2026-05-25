import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { GoogleMap, OverlayView } from '@react-google-maps/api';
import { useGoogleMaps } from '@/hooks/useGoogleMaps';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import PropsochPropertyCard from '@/components/property/PropsochPropertyCard';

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
  [key: string]: any; // Allow for other properties passed to the card
}

interface StablePropertiesMapProps {
  properties: Property[];
  center?: { lat: number; lng: number };
  zoom?: number;
}

const containerStyle = {
  width: '100%',
  height: '100%', // Full height of parent
  minHeight: '600px'
};

const defaultCenter = {
  lat: 17.4851,
  lng: 78.3421
};

// Custom Marker Component
const PriceMarker = ({ property, onClick }: { property: Property; onClick: () => void }) => {
  // Enhanced price extraction logic
  const getPriceText = () => {
    // Check primary fields first
    const pps = property.pricePerSqft || property.Price_per_sft || property.PriceSheet;

    // Check nested configurations for lowest price sheet
    let configPps = 0;
    if (property.configurations && Array.isArray(property.configurations)) {
      const prices = property.configurations
        .map((c: any) => c.PricePerSqft || c.pricePerSqft)
        .filter((p: any) => p && !isNaN(parseFloat(p)))
        .map((p: any) => parseFloat(p));
      if (prices.length > 0) configPps = Math.min(...prices);
    }

    const finalPrice = pps || configPps;

    if (finalPrice) {
      // Ensure it's a number for formatting
      const numInfo = typeof finalPrice === 'string' ? parseFloat(finalPrice.replace(/,/g, '')) : finalPrice;
      if (!isNaN(numInfo) && numInfo > 0) {
        return `₹${numInfo.toLocaleString()}`;
      }
    }

    return 'View';
  };

  const priceText = getPriceText();

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="cursor-pointer transform transition-transform hover:scale-110 z-10 hover:z-20"
    >
      <div className="bg-[#2a428a] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md border border-white whitespace-nowrap">
        {priceText}
      </div>
      <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-[#2a428a] mx-auto -mt-[1px]"></div>
    </div>
  );
};

const StablePropertiesMap: React.FC<StablePropertiesMapProps> = ({ properties, center, zoom }) => {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [, navigate] = useLocation();

  // Use shared hook to ensure script is only loaded once
  const { isLoaded, loadError, mapsApiKey: apiKey, isLoadingApiKey: isLoading, apiKeyError: error } = useGoogleMaps();
  
  const validProperties = properties.filter(p =>
    p.latitude && p.longitude &&
    p.latitude !== 0 && p.longitude !== 0 &&
    // Filter for Hyderabad region (approximate bounds) to prevent world map view due to outliers
    p.latitude >= 17.0 && p.latitude <= 18.0 &&
    p.longitude >= 78.0 && p.longitude <= 79.0
  );

  const [markersReady, setMarkersReady] = useState(false);

  useEffect(() => {
    setMarkersReady(false);
    setSelectedProperty(null);
  }, [properties]);

  useEffect(() => {
    // Ensure google.maps is available before using it
    if (mapInstance && mapLoaded && validProperties.length > 0 && !markersReady && 
        typeof window !== 'undefined' && window.google && window.google.maps) {
      const timer = setTimeout(() => {
        try {
          const bounds = new window.google.maps.LatLngBounds();
          validProperties.forEach(property => {
            bounds.extend({
              lat: property.latitude,
              lng: property.longitude
            });
          });
          mapInstance.fitBounds(bounds);

          setTimeout(() => {
            setMarkersReady(true);
          }, 500);
        } catch (error) {
          console.error('Error setting map bounds:', error);
          // Still mark as ready to prevent infinite loop
          setMarkersReady(true);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [mapInstance, mapLoaded, validProperties, markersReady]);

  const handleMapLoad = (map: google.maps.Map) => {
    setMapInstance(map);
    setMapLoaded(true);
  };

  const handleMarkerClick = (property: Property) => {
    setSelectedProperty(property);
  };

  const handleCloseCard = () => {
    setSelectedProperty(null);
  };

  const handleCardClick = (property: any) => {
    navigate(getPropertyLinkUrl(property));
  };

  if (isLoading) {
    return (
      <div className="h-[600px] w-full bg-gray-100 rounded-lg flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !apiKey) {
    return (
      <div className="h-[600px] w-full bg-gray-100 rounded-lg flex items-center justify-center text-red-500">
        <AlertCircle className="h-8 w-8 mr-2" />
        <span>Failed to load map</span>
      </div>
    );
  }
  
  // Handle script loading error
  if (loadError) {
    return (
      <div className="h-[600px] w-full bg-gray-100 rounded-lg flex items-center justify-center text-red-500">
        <AlertCircle className="h-8 w-8 mr-2" />
        <span>Failed to load map script</span>
      </div>
    );
  }
  
  // Handle when script is still loading
  if (!isLoaded) {
    return (
      <div className="h-[600px] w-full bg-gray-100 rounded-lg flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }
  
  // Double-check that google.maps is actually available
  if (typeof window === 'undefined' || !window.google || !window.google.maps) {
    return (
      <div className="h-[600px] w-full bg-gray-100 rounded-lg flex items-center justify-center text-red-500">
        <AlertCircle className="h-8 w-8 mr-2" />
        <span>Google Maps API not available</span>
      </div>
    );
  }

  return (
    <div className="w-full h-[600px] relative rounded-xl overflow-hidden shadow-sm border border-gray-100">
      <GoogleMap
          mapContainerStyle={containerStyle}
          center={center || defaultCenter}
          zoom={zoom || 10}
          onLoad={handleMapLoad}
          options={{
            fullscreenControl: false,
            mapTypeControl: false,
            streetViewControl: false,
            zoomControl: true,
            gestureHandling: 'cooperative', // Better scrolling experience
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
              }
            ]
          }}
          onClick={() => setSelectedProperty(null)} // Close card when clicking map background
        >
          {markersReady && validProperties.map((property) => (
            <OverlayView
              key={property.id}
              position={{ lat: property.latitude, lng: property.longitude }}
              mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            >
              <PriceMarker
                property={property}
                onClick={() => handleMarkerClick(property)}
              />
            </OverlayView>
          ))}
        </GoogleMap>

        {/* Centered Property Card Overlay */}
        {selectedProperty && (
          <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
            {/* Backdrop for better focus (optional) */}
            <div
              className="absolute inset-0 bg-black/20 pointer-events-auto"
              onClick={handleCloseCard}
            ></div>

            <div className="relative w-full max-w-sm pointer-events-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="absolute -top-3 -right-3 z-50">
                <button
                  onClick={handleCloseCard}
                  className="bg-white rounded-full p-1.5 shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <X className="w-4 h-4 text-gray-600" />
                </button>
              </div>
              <PropsochPropertyCard
                property={selectedProperty}
                onClick={() => handleCardClick(selectedProperty)}
                disableImageCarousel={false}
              />
            </div>
          </div>
        )}
    </div>
  );
};

export default StablePropertiesMap;