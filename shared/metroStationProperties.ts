// Properties near metro stations - specific list as requested by user
export const METRO_STATION_PROPERTIES = [
  'ASBL Landmark'
];

export function isNearMetroStation(projectName: string): boolean {
  if (!projectName) return false;
  
  const normalizedName = projectName.toLowerCase().trim();
  
  return METRO_STATION_PROPERTIES.some(metroProperty => {
    const normalizedMetroProperty = metroProperty.toLowerCase().trim();
    return normalizedName.includes(normalizedMetroProperty) || 
           normalizedMetroProperty.includes(normalizedName);
  });
}
