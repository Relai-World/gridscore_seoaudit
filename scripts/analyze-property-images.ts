import * as fs from 'fs';
import * as path from 'path';
import { supabaseUnifiedStorage } from '../server/supabase-unified-storage';

/**
 * Generate standard image path: propertyname_20buildername_20areaname_0.jpg
 * Also searches for partial matches in the directory
 */
function generateStandardImagePath(property: any): string | null {
  const projectName = property.ProjectName || property.projectName || '';
  const builderName = property.BuilderName || property.developerName || property.builder || '';
  let area = property.Area || property.location || property.AreaName || '';

  if (!projectName) return null;

  const imagesDir = path.join(process.cwd(), 'public', 'property_images');
  if (!fs.existsSync(imagesDir)) {
    return null;
  }

  // Get all files in the directory
  const allFiles = fs.readdirSync(imagesDir);
  const jpgFiles = allFiles.filter(f => f.toLowerCase().endsWith('.jpg'));

  // Normalize project name for matching (remove common words, lowercase, replace spaces)
  const normalizeName = (name: string): string => {
    return name.toLowerCase()
      .replace(/\s+(project|projects|constructions|construction|builders|builder|developers|developer|infra|infrastructure|properties|property|homes|home|residency|residence|apartments|apartment|villas|villa|towers|tower|heights|height|enclave|park|estate|garden|plaza|complex|premium|luxury|grand|elite)\s*$/i, '')
      .trim()
      .replace(/\s+/g, '_20')
      .replace(/[^a-z0-9_20]/g, '');
  };

  const normalizedProjectName = normalizeName(projectName);
  const projectNameWords = projectName.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);

  // Try exact patterns first
  const exactPatterns: string[] = [];
  
  if (builderName && area) {
    exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_20${builderName.toLowerCase().replace(/\s+/g, '_20')}_20${area.toLowerCase().replace(/\s+/g, '_20')}_0.jpg`);
  }
  
  if (area) {
    exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_20${area.toLowerCase().replace(/\s+/g, '_20')}_0.jpg`);
  }
  
  if (builderName) {
    exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_20${builderName.toLowerCase().replace(/\s+/g, '_20')}_0.jpg`);
  }
  
  exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_20builder_20${area ? area.toLowerCase().replace(/\s+/g, '_20') : 'hyderabad'}_0.jpg`);
  exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_20builder_20hyderabad_0.jpg`);
  exactPatterns.push(`${projectName.toLowerCase().replace(/\s+/g, '_20')}_0.jpg`);

  // Try exact patterns
  for (const pattern of exactPatterns) {
    const altPath = `/property_images/${pattern}`;
    const altImagePath = path.join(process.cwd(), 'public', altPath);
    if (fs.existsSync(altImagePath)) {
      return altPath;
    }
  }

  // If exact match fails, search for files containing the project name (partial match)
  const matchingFiles = jpgFiles.filter(file => {
    const fileLower = file.toLowerCase();
    // Check if file contains normalized project name
    if (fileLower.includes(normalizedProjectName)) {
      return true;
    }
    // Check if file contains any significant word from project name
    for (const word of projectNameWords) {
      if (word.length > 3 && fileLower.includes(word.replace(/\s+/g, '_20'))) {
        return true;
      }
    }
    return false;
  });

  // If we found matches, return the first one (prefer _0.jpg files)
  if (matchingFiles.length > 0) {
    // Prefer files ending with _0.jpg
    const preferred = matchingFiles.find(f => f.includes('_0.jpg'));
    if (preferred) {
      return `/property_images/${preferred}`;
    }
    return `/property_images/${matchingFiles[0]}`;
  }

  return null;
}

/**
 * Validate and check if property has images
 */
function hasValidImage(property: any): { hasImage: boolean; imagePath: string | null } {
  let images = property.images || [];

  // Check if images array has valid paths
  if (images.length > 0) {
    for (const imageUrl of images) {
      if (typeof imageUrl === 'string' && imageUrl.startsWith('/property_images/')) {
        const imagePath = path.join(process.cwd(), 'public', imageUrl);
        if (fs.existsSync(imagePath)) {
          return { hasImage: true, imagePath: imageUrl };
        }
      }
    }
  }

  // Try to generate standard image path
  const standardImage = generateStandardImagePath(property);
  if (standardImage) {
    return { hasImage: true, imagePath: standardImage };
  }

  return { hasImage: false, imagePath: null };
}

async function analyzePropertyImages() {
  console.log('🔍 Analyzing property images...\n');

  try {
    // Fetch all properties
    const allProperties = await supabaseUnifiedStorage.getAllUnifiedProperties();
    console.log(`📊 Total properties in database: ${allProperties.length}\n`);

    let withImages = 0;
    let withoutImages = 0;
    const propertiesWithoutImages: Array<{ name: string; id: string; builder?: string; area?: string }> = [];

    // Analyze each property
    for (const property of allProperties) {
      const result = hasValidImage(property);
      if (result.hasImage) {
        withImages++;
      } else {
        withoutImages++;
        propertiesWithoutImages.push({
          name: property.ProjectName || property.projectName || 'Unknown',
          id: property._id?.toString() || property.id?.toString() || 'unknown',
          builder: property.BuilderName || property.developerName,
          area: property.Area || property.AreaName || property.location
        });
      }
    }

    // Print results
    console.log('📈 Results:');
    console.log(`✅ Properties WITH images: ${withImages} (${((withImages / allProperties.length) * 100).toFixed(2)}%)`);
    console.log(`❌ Properties WITHOUT images (using fallback): ${withoutImages} (${((withoutImages / allProperties.length) * 100).toFixed(2)}%)\n`);

    if (propertiesWithoutImages.length > 0) {
      console.log('📋 Properties without images (first 20):');
      propertiesWithoutImages.slice(0, 20).forEach((prop, index) => {
        console.log(`${index + 1}. ${prop.name} (ID: ${prop.id})`);
        if (prop.builder) console.log(`   Builder: ${prop.builder}`);
        if (prop.area) console.log(`   Area: ${prop.area}`);
        console.log('');
      });

      if (propertiesWithoutImages.length > 20) {
        console.log(`... and ${propertiesWithoutImages.length - 20} more properties without images\n`);
      }

      // Save full list to file
      const outputPath = path.join(process.cwd(), 'properties-without-images.json');
      fs.writeFileSync(outputPath, JSON.stringify(propertiesWithoutImages, null, 2));
      console.log(`💾 Full list saved to: ${outputPath}`);
    }

  } catch (error) {
    console.error('❌ Error analyzing properties:', error);
    process.exit(1);
  }
}

// Run the analysis
analyzePropertyImages()
  .then(() => {
    console.log('\n✅ Analysis complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
