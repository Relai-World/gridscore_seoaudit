/**
 * SEO Utility Functions for Real Estate Properties
 * Generates SEO-friendly URL slugs and meta tags for property pages
 */

/**
 * Generates a URL-friendly slug from a project name
 * Rules:
 * - Convert to lowercase
 * - Replace spaces with hyphens
 * - Remove special characters (keep only alphanumeric and hyphens)
 * - Remove multiple consecutive hyphens
 * - Trim hyphens from start and end
 * 
 * @param projectName - The project name to convert to a slug
 * @returns The URL-friendly slug
 * 
 * @example
 * generateSlug("PBEL City Tower P") // Returns "pbel-city-tower-p"
 * generateSlug("Brigade Gateway") // Returns "brigade-gateway"
 * generateSlug("My Home Bhooja & Mangala") // Returns "my-home-bhooja-mangala"
 */
export function generateSlug(projectName: string): string {
  if (!projectName) return '';
  
  return projectName
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Property data interface for SEO functions
 */
export interface PropertySEOData {
  id: string;
  projectName: string;
  locality?: string;
  builderName?: string;
  reraNumber?: string;
}

/**
 * Generates the complete SEO-friendly property URL path
 * Format: /properties/{location}/{project-name-slug}/{propertyId}
 * 
 * @param propertyData - The property data containing id and projectName
 * @returns The full URL path
 * 
 * @example
 * generatePropertyUrl({ id: "69172d8c7b1e0bb7b76ea6f1", projectName: "PBEL City Tower P" })
 * // Returns "/properties/hyderabad/pbel-city-tower-p/69172d8c7b1e0bb7b76ea6f1"
 */
export function generatePropertyUrl(propertyData: { id: string; projectName: string }): string {
  const slug = generateSlug(propertyData.projectName);
  return `/properties/hyderabad/${slug}/${propertyData.id}`;
}

/**
 * Generates SEO metadata for a property page
 * 
 * @param propertyData - The property data containing relevant fields
 * @returns Object containing title tag and meta description
 * 
 * @example
 * const meta = generateSEOMetadata({
 *   id: "69172d8c7b1e0bb7b76ea6f1",
 *   projectName: "PBEL City Tower P",
 *   locality: "Kokapet",
 *   builderName: "INDIS APPA TWO PROJECTS PRIVATE LIMITED"
 * });
 * // Returns:
 * // {
 * //   title: "PBEL City Tower P, Kokapet, Hyderabad | Relai",
 * //   description: "Find your right home at PBEL City Tower P by INDIS APPA TWO PROJECTS PRIVATE LIMITED, located in Kokapet, Hyderabad. View complete details on Relai & talk to our expert today.",
 * //   canonicalUrl: "/properties/hyderabad/pbel-city-tower-p/69172d8c7b1e0bb7b76ea6f1"
 * // }
 */
export function generateSEOMetadata(propertyData: PropertySEOData): {
  title: string;
  description: string;
  canonicalUrl: string;
  openGraph: {
    title: string;
    description: string;
    type: string;
    url: string;
  };
} {
  const { id, projectName, locality, builderName } = propertyData;
  const city = 'Hyderabad';
  const siteName = 'Relai';
  
  const localityDisplay = locality || 'Hyderabad';
  const builderDisplay = builderName || 'a reputed builder';
  
  // Title format: "{ProjectName}, {Location}, Hyderabad | Relai"
  // Example: "Brigade Gateway, Kokapet, Hyderabad | Relai"
  const title = `${projectName}, ${localityDisplay}, ${city} | ${siteName}`;
  
  // Meta description format: "Find your right home at {ProjectName} by {BuilderName}, located in {Location}, Hyderabad. View complete details on Relai & talk to our expert today."
  // Example: "Find your right home at Brigade Gateway by Brigade Developers, located in Kokapet, Hyderabad. View complete details on Relai & talk to our expert today."
  const description = `Find your right home at ${projectName} by ${builderDisplay}, located in ${localityDisplay}, ${city}. View complete details on ${siteName} & talk to our expert today.`;
  
  const canonicalUrl = generatePropertyUrl({ id, projectName });
  
  return {
    title,
    description,
    canonicalUrl,
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonicalUrl
    }
  };
}

/**
 * Extracts property ID from various URL formats
 * Supports:
 * - Old format: /property/{id}
 * - New format: /properties/{location}/{slug}/{id}
 * 
 * @param urlPath - The URL path to parse
 * @returns The property ID or null if not found
 */
export function extractPropertyIdFromUrl(urlPath: string): string | null {
  const parts = urlPath.split('/').filter(Boolean);
  
  if (parts.length === 0) return null;
  
  // Old format: /property/{id}
  if (parts[0] === 'property' && parts.length === 2) {
    return parts[1];
  }
  
  // New format: /properties/{location}/{slug}/{id}
  if (parts[0] === 'properties' && parts.length === 4) {
    return parts[3];
  }
  
  return null;
}

/**
 * Checks if a URL is in the old format and needs redirect
 * 
 * @param urlPath - The URL path to check
 * @returns true if the URL is in old format (/property/{id})
 */
export function isOldPropertyUrl(urlPath: string): boolean {
  const parts = urlPath.split('/').filter(Boolean);
  // Old format: /property/{id} (not the new /properties/ format)
  return parts.length === 2 && parts[0] === 'property';
}

/**
 * Validates if a property ID looks valid (MongoDB ObjectId or custom format)
 * 
 * @param id - The ID to validate
 * @returns true if the ID appears valid
 */
export function isValidPropertyId(id: string): boolean {
  if (!id) return false;
  const mongoIdPattern = /^[a-f\d]{24}$/i;
  const customIdPattern = /^[\w-]+$/;
  return mongoIdPattern.test(id) || customIdPattern.test(id);
}

/**
 * Generates the slug URL path from property data for internal links
 * 
 * @param property - Property object with id and ProjectName/projectName
 * @returns The SEO-friendly URL path
 */
export function getPropertyLinkUrl(property: any): string {
  const id = property.id || property._id?.$oid || property._id || '';
  const projectName = property.ProjectName || property.projectName || property.name || '';
  
  if (!id || !projectName) {
    return `/property/${id}`;
  }
  
  return generatePropertyUrl({ id, projectName });
}
