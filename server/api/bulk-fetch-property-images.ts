import { supabaseStorage } from '../supabase-storage';
import { getMapImages } from './google-maps-images';

export async function bulkFetchPropertyImages() {
  console.log('Starting bulk property image fetch...');
  
  try {
    const properties = await supabaseStorage.getAllProperties();
    console.log(`Found ${properties.length} properties to process`);
    
    let processed = 0;
    let skipped = 0;
    let fetched = 0;
    let errors = 0;
    
    for (const property of properties) {
      try {
        const propertyName = property.ProjectName || property.projectName || '';
        const builderName = property.BuilderName || property.developerName || property.builder || '';
        const location = property.AreaName || property.Area || property.location || 'Hyderabad';
        
        if (!propertyName || !builderName) {
          console.log(`Skipping property ${property.id || property._id} - missing name or builder`);
          skipped++;
          continue;
        }
        
        // Skip if property already has remote (http/https) images
        const propertyImages = property.images || [];
        const remoteCount = propertyImages.filter(
          (url: unknown) =>
            typeof url === 'string' &&
            (url.startsWith('http://') || url.startsWith('https://'))
        ).length;
        if (remoteCount >= 3) {
          console.log(`Property "${propertyName}" already has ${remoteCount} remote images, skipping...`);
          skipped++;
          continue;
        }
        
        // Fetch images from Google Maps (returns proxy URLs, no local files)
        console.log(`Fetching images for "${propertyName}" by "${builderName}" in "${location}"...`);
        const images = await getMapImages(propertyName, location, 5, false, builderName);
        
        if (images && images.length > 0) {
          console.log(`✓ Fetched ${images.length} images for "${propertyName}"`);
          fetched++;
        } else {
          console.log(`✗ No images found for "${propertyName}"`);
        }
        
        processed++;
        
        // Add delay to avoid rate limiting
        if (processed % 10 === 0) {
          console.log(`Processed ${processed}/${properties.length} properties. Pausing for rate limit...`);
          await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second pause every 10 properties
        }
        
      } catch (error) {
        console.error(`Error processing property ${property.id || property._id}:`, error);
        errors++;
      }
    }
    
    console.log('\n=== Bulk Fetch Complete ===');
    console.log(`Total properties: ${properties.length}`);
    console.log(`Processed: ${processed}`);
    console.log(`Skipped (already have images): ${skipped}`);
    console.log(`Successfully fetched: ${fetched}`);
    console.log(`Errors: ${errors}`);
    
    return {
      total: properties.length,
      processed,
      skipped,
      fetched,
      errors
    };
    
  } catch (error) {
    console.error('Error in bulk fetch:', error);
    throw error;
  }
}

// API endpoint handler
export async function bulkFetchPropertyImagesHandler(req: any, res: any) {
  try {
    const result = await bulkFetchPropertyImages();
    res.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    console.error('Bulk fetch error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to bulk fetch property images'
    });
  }
}