// Ultra Luxury Villas - exact matches only from user's specific list
export const ULTRA_LUXURY_VILLAS = [
  'CANDEUR SKYLINE',
  'Fortune Sonthalia Sky Villas',
  'BRIDGE EPSILON',
  'the majestic luxury villas'
];

export function isUltraLuxuryVilla(projectName: string): boolean {
  if (!projectName) return false;
  
  const normalizedProjectName = projectName.trim();
  
  // Only exact matches (case insensitive) - no partial matching
  return ULTRA_LUXURY_VILLAS.some(villa => 
    villa.toLowerCase() === normalizedProjectName.toLowerCase()
  );
}
