/**
 * Property detail fetch — Migrated to Backend-For-Frontend (BFF) pattern.
 * Securely calls the internal Express API instead of exposing Supabase directly.
 */

export async function fetchPropertyById(id: string): Promise<{ property: Record<string, any> } | null> {
  if (!id || id.trim() === '') return null;

  try {
    console.log(`[PropertyFetch] Fetching property id=${id} from secure internal API`);
    
    // Call the existing internal backend API (/api/properties/:id)
    const response = await fetch(`/api/properties/${id}`);
    
    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`[PropertyFetch] Property not found for id=${id}`);
        return null;
      }
      throw new Error(`API returned status: ${response.status}`);
    }

    // The Express backend (server/api/property-by-id.ts) already handles 
    // fetching, aggregating sibling configurations, and formatting the data.
    const data = await response.json();
    return data;
    
  } catch (error) {
    console.error(`[PropertyFetch] Error fetching id=${id}:`, error);
    return null;
  }
}
