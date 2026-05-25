import * as fs from 'fs';
import * as path from 'path';
import { supabaseUnifiedStorage } from '../server/supabase-unified-storage';

function generateStandardImagePath(property: any): string | null {
  const projectName = property.ProjectName || property.projectName || '';
  const builderName = property.BuilderName || property.developerName || property.builder || '';
  let area = property.Area || property.location || property.AreaName || '';

  if (!projectName) return null;

  const imagesDir = path.join(process.cwd(), 'public', 'property_images');
  if (!fs.existsSync(imagesDir)) return null;

  const allFiles = fs.readdirSync(imagesDir);
  const jpgFiles = allFiles.filter(f => f.toLowerCase().endsWith('.jpg'));

  const normalizeName = (name: string): string => {
    return name.toLowerCase()
      .replace(/\s+(project|projects|constructions|construction|builders|builder|developers|developer|infra|infrastructure|properties|property|homes|home|residency|residence|apartments|apartment|villas|villa|towers|tower|heights|height|enclave|park|estate|garden|plaza|complex|premium|luxury|grand|elite)\s*$/i, '')
      .trim()
      .replace(/\s+/g, '_20')
      .replace(/[^a-z0-9_20]/g, '');
  };

  const normalizedProjectName = normalizeName(projectName);
  const projectNameWords = projectName.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);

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

  for (const pattern of exactPatterns) {
    const altPath = `/property_images/${pattern}`;
    if (fs.existsSync(path.join(process.cwd(), 'public', altPath))) {
      return altPath;
    }
  }

  const matchingFiles = jpgFiles.filter(file => {
    const fileLower = file.toLowerCase();
    if (fileLower.includes(normalizedProjectName)) return true;
    for (const word of projectNameWords) {
      if (word.length > 3 && fileLower.includes(word.replace(/\s+/g, '_20'))) return true;
    }
    return false;
  });

  if (matchingFiles.length > 0) {
    const preferred = matchingFiles.find(f => f.includes('_0.jpg'));
    return `/property_images/${preferred || matchingFiles[0]}`;
  }

  return null;
}

function hasValidImage(property: any): boolean {
  let images = property.images || [];
  if (images.length > 0) {
    for (const imageUrl of images) {
      if (typeof imageUrl === 'string' && imageUrl.startsWith('/property_images/')) {
        if (fs.existsSync(path.join(process.cwd(), 'public', imageUrl))) {
          return true;
        }
      }
    }
  }
  return generateStandardImagePath(property) !== null;
}

async function countFallbackImages() {
  try {
    const allProperties = await supabaseUnifiedStorage.getAllUnifiedProperties();
    let withoutImages = 0;
    
    for (const property of allProperties) {
      if (!hasValidImage(property)) {
        withoutImages++;
      }
    }
    
    console.log(`Total properties: ${allProperties.length}`);
    console.log(`Properties with fallback images: ${withoutImages}`);
    console.log(`Properties with actual images: ${allProperties.length - withoutImages}`);
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

countFallbackImages().then(() => process.exit(0)).catch(() => process.exit(1));
