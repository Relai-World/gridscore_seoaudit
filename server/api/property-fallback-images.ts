/**
 * Gets fallback images for a property based on its type
 * @param propertyType The type of property (Apartment, Villa, etc.)
 * @param count Number of images to return
 * @returns Array of image URLs
 */
export function getFallbackPropertyImages(propertyType: string = 'default', count: number = 3): string[] {
  // Use custom Relai placeholder image for all property types
  const relaiPlaceholder = '/relai-placeholder.png';
  
  // Return the same placeholder for all property types to maintain consistency
  const propertyTypeImages: Record<string, string[]> = {
    'apartment': Array(5).fill(relaiPlaceholder),
    'villa': Array(5).fill(relaiPlaceholder),
    'plot': Array(5).fill(relaiPlaceholder),
    'commercial': Array(5).fill(relaiPlaceholder),
    'penthouse': Array(5).fill(relaiPlaceholder),
    'default': Array(5).fill(relaiPlaceholder)
  };

  // Normalize property type
  const normalizedType = propertyType?.toLowerCase() || 'default';
  
  // Get images for this type or use default
  const imageSet = propertyTypeImages[normalizedType] || propertyTypeImages['default'];
  
  // Return requested number of images
  return imageSet.slice(0, count);
}