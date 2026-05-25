// Luxury Villas - exact matches only from user's specific list
export const LUXURY_VILLAS = [
  'THE PRESTIGE CITY HYDERABAD - VILLAS',
  'THE PEARL- PHASE - II',
  'THE PEARL- PHASE - I',
  'PROSPARA COUNTY',
  'NCL Pranahita Meadows',
  'ISSARA s BELMOND',
  'geethika',
  'Villa Verde by Cybercity',
  'sage by raghava',
  'Hallmark Imperia',
  'VEEKAY AURA'
];

export function isLuxuryVilla(projectName: string): boolean {
  if (!projectName) return false;
  
  const normalizedProjectName = projectName.trim();
  
  // Only exact matches (case insensitive) - no partial matching
  return LUXURY_VILLAS.some(villa => 
    villa.toLowerCase() === normalizedProjectName.toLowerCase()
  );
}
