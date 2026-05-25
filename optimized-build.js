#!/usr/bin/env node

import { execSync } from 'child_process';
import { writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'fs';
import path from 'path';

console.log('🚀 Starting optimized build process...');

try {
  // 1. Clean and create directories
  console.log('📁 Creating build directories...');
  if (existsSync('dist')) {
    rmSync('dist', { recursive: true, force: true });
  }
  mkdirSync('dist', { recursive: true });
  
  // Create public directory if it doesn't exist
  mkdirSync('public', { recursive: true });
  mkdirSync('client/public', { recursive: true });

  // 2. Generate static sitemap for SEO (critical for static hosting like Vercel)
  console.log('📄 Generating static sitemap and robots.txt...');
  try {
    execSync('npx tsx scripts/generate-sitemap.ts', { stdio: 'inherit' });
    console.log('✅ Static sitemap and robots.txt generated successfully');
  } catch (err) {
    console.warn('⚠️ Warning: Failed to generate static sitemap, continuing build...', err.message);
  }

  // 3. Build frontend for production using deployment config
  console.log('🏗️ Building frontend for production...');
  execSync('npx vite build --config vite.deployment.config.ts', { stdio: 'inherit' });

  // 3. Create production wrapper that avoids React preamble issue
  console.log('⚡ Creating production wrapper with preamble fix...');
  const wrapperContent = `#!/usr/bin/env node

// Production wrapper that bypasses React preamble issue
import { spawn } from 'child_process';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

console.log('🚀 Starting Relai Real Estate Platform (Production)');
console.log('🔧 Bypassing React preamble detection...');

// Run TypeScript server directly to avoid npm run dev React plugin issues
const serverProcess = spawn('npx', [
  'tsx',
  '--no-warnings',
  'server/index.ts'
], {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production', // Force production mode to disable HMR
    FORCE_PRODUCTION: 'true', // Override Replit development mode detection
    NODE_OPTIONS: '--no-warnings',
    TSX_TSCONFIG_PATH: 'tsconfig.json',
    FORCE_COLOR: '1'
  }
});

serverProcess.on('close', (code) => process.exit(code));
serverProcess.on('error', (err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});

process.on('SIGTERM', () => serverProcess.kill('SIGTERM'));
process.on('SIGINT', () => serverProcess.kill('SIGINT'));`;

  writeFileSync('dist/index.js', wrapperContent);
  console.log('✅ Production wrapper created successfully');

  // 3. No need to copy files - Vite will serve them in development mode
  console.log('✅ Build completed successfully!');
  console.log('📊 Build output:');
  try {
    if (process.platform === 'win32') {
      execSync('dir dist', { stdio: 'inherit' });
    } else {
      execSync('ls -la dist/', { stdio: 'inherit' });
    }
  } catch (err) {
    console.log('Could not list directory contents:', err.message);
  }

} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}
