import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const publicDir = path.resolve(process.cwd(), 'public');
const teamDir = path.resolve(publicDir, 'team');

// List of target images to optimize
const targets = [
  { file: path.join(teamDir, 'team-photo-1.jpg'), width: 1200 },
  { file: path.join(teamDir, 'team-photo-2.jpg'), width: 1200 },
  { file: path.join(teamDir, 'team-photo-3.jpg'), width: 1200 },
  { file: path.join(teamDir, 'team-photo-4.jpg'), width: 1200 },
  { file: path.join(teamDir, 'team-photo-office.jpg'), width: 1200 },
  { file: path.join(publicDir, 'fallback-property.jpg'), width: 1200 },
];

async function optimizeImages() {
  console.log('🚀 Starting image optimization pipeline...');
  
  for (const target of targets) {
    if (!fs.existsSync(target.file)) {
      console.warn(`⚠️ File not found: ${target.file}`);
      continue;
    }

    const ext = path.extname(target.file);
    const webpFile = target.file.replace(new RegExp(`${ext}$`, 'i'), '.webp');
    
    try {
      const statsBefore = fs.statSync(target.file);
      console.log(`\n📦 Processing: ${path.basename(target.file)} (${(statsBefore.size / (1024 * 1024)).toFixed(2)} MB)`);

      await sharp(target.file)
        .resize({ width: target.width, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(webpFile);

      const statsAfter = fs.statSync(webpFile);
      console.log(`✅ Created WebP: ${path.basename(webpFile)} (${(statsAfter.size / 1024).toFixed(2)} KB)`);
      console.log(`📉 Saved: ${((1 - statsAfter.size / statsBefore.size) * 100).toFixed(1)}%`);
    } catch (err) {
      console.error(`❌ Error processing ${target.file}:`, err);
    }
  }

  console.log('\n🎉 Image optimization pipeline completed!');
}

optimizeImages();
