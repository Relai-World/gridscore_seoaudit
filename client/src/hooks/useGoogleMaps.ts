import { useLoadScript } from '@react-google-maps/api';

/**
 * Shared hook for loading Google Maps API script.
 * Uses VITE_GOOGLE_MAPS_KEY from env (no Express backend).
 * Set in .env: VITE_GOOGLE_MAPS_KEY=your_key
 */
export function useGoogleMaps() {
  const mapsApiKey = typeof import.meta.env.VITE_GOOGLE_MAPS_KEY === 'string'
    ? import.meta.env.VITE_GOOGLE_MAPS_KEY
    : '';
  const isLoadingApiKey = false;
  const apiKeyError = mapsApiKey ? null : new Error('VITE_GOOGLE_MAPS_KEY is not set');

  // Use useLoadScript with a consistent ID to ensure script is only loaded once
  // The id parameter is critical - it must be the EXACT same string across all components
  // The useLoadScript hook internally checks if a script with this id is already loading/loaded
  // Only call useLoadScript if we have an API key to prevent errors
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: mapsApiKey || '', // Empty string if no key (prevents errors)
    id: 'google-maps-script-unique', // MUST be identical across all components
    version: 'weekly', // Use weekly version for stability
  });
  
  // Verify that google.maps is actually available (sometimes isLoaded is true but API isn't ready)
  const isActuallyLoaded = isLoaded && 
    typeof window !== 'undefined' && 
    window.google && 
    window.google.maps;

  return {
    isLoaded: isActuallyLoaded, // Return verified loaded state
    loadError,
    mapsApiKey,
    isLoadingApiKey,
    apiKeyError,
  };
}
