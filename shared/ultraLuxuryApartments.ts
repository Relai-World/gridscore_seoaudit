// Ultra Luxury Apartments - exact matches only from user's specific list
export const ULTRA_LUXURY_APARTMENTS = [
  'SAS CROWN',
  'ABBHAM',
  'PRESTIGE VAISHNAOI RAINBOW WATERS',
  'sansa county phase - i',
  'APARNA GREENSCAPES',
  'ELYSIA BY MEENAKSHI',
  'rajapushpa aurelia',
  'JAIN PRAMUKH SAMRIDDHI TOWERS',
  'Dithya Agarta',
  'NAVAYUGA GODAVARI',
  'DSR VALAR',
  'ELAN BY MEENAKSHI',
  'VAISHNAVI BUPARA',
  'MYSCAPE OTOMO',
  'Yoo Hyderabad by Myscape',
  'THE MARQUISE'
];

export function isUltraLuxuryApartment(projectName: string): boolean {
  if (!projectName) return false;
  
  const normalizedProjectName = projectName.trim();
  
  // Only exact matches (case insensitive) - no partial matching
  return ULTRA_LUXURY_APARTMENTS.some(apartment => 
    apartment.toLowerCase() === normalizedProjectName.toLowerCase()
  );
}
