/**
 * Client-side geocoding utility
 * Calls Google Geocoding API directly using the VITE_GOOGLE_MAPS_KEY.
 * No Express backend needed.
 */

export interface GeocodeResult {
  lat: number;
  lon: number;
}

const GOOGLE_MAPS_KEY =
  typeof import.meta.env.VITE_GOOGLE_MAPS_KEY === 'string'
    ? import.meta.env.VITE_GOOGLE_MAPS_KEY
    : '';

/**
 * Geocodes an address using the Google Geocoding API directly.
 * @param address - The address to geocode
 * @returns Promise with coordinates or null if geocoding fails
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  if (!address || !GOOGLE_MAPS_KEY) {
    console.warn('[geocode] Missing address or VITE_GOOGLE_MAPS_KEY');
    return null;
  }

  try {
    console.log(`[geocode] Geocoding address: ${address}`);
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`[geocode] API error for "${address}": ${response.status}`);
      return null;
    }

    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      console.log(`[geocode] Success for "${address}": ${location.lat}, ${location.lng}`);
      return { lat: location.lat, lon: location.lng };
    }

    console.warn(`[geocode] No results for "${address}": status=${data.status}`);
    return null;
  } catch (error) {
    console.error(`[geocode] Error geocoding "${address}":`, error);
    return null;
  }
}

/**
 * Geocodes multiple addresses in batch
 * @param addresses - Array of addresses to geocode
 * @returns Promise with array of geocoding results
 */
export async function geocodeAddresses(addresses: string[]): Promise<(GeocodeResult | null)[]> {
  const results = await Promise.all(
    addresses.map(address => geocodeAddress(address))
  );
  return results;
}
