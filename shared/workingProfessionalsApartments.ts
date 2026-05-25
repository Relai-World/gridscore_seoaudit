// Apartments for Working Professionals - exact matches only from user's specific list
export const WORKING_PROFESSIONALS_APARTMENTS = [
  'the world of joy',
  'Lansum Eden Gardens',
  'ASBL Loft',
  'APARNA SYNERGY',
  'Bhuvi by Vasavi Buildox',
  'ROYAL PAVILION',
  'ASBL Landmark',
  'sansa county sector ii',
  'makuta nirvana',
  'The Twinz',
  'THE DRIZZLE',
  'The Edge',
  'NSL Nakshatra',
  'Canny Aravindam',
  'Urbanrise Residences',
  'AMOGHA',
  'Jain Fairmount The ARC',
  'DSR VALAR',
  'THE MARQUISE'
];

export function isWorkingProfessionalsApartment(projectName: string): boolean {
  if (!projectName) return false;
  
  const normalizedProjectName = projectName.trim();
  
  // Only exact matches (case insensitive) - no partial matching
  return WORKING_PROFESSIONALS_APARTMENTS.some(apartment => 
    apartment.toLowerCase() === normalizedProjectName.toLowerCase()
  );
}
