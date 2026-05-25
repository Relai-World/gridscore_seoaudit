import dns from 'dns';
// Force IPv6 lookup first to resolve host address resolution issue with db.ihraowxbduhlichzszgk.supabase.co
dns.setDefaultResultOrder('ipv6first');

import postgres from 'postgres';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Missing DATABASE_URL environment variable for sitemap generation');
  process.exit(1);
}

const baseUrl = 'https://www.relai.world';
const fallbackDate = new Date().toISOString().split('T')[0];

const staticPages = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/about-us', changefreq: 'monthly', priority: '0.7' },
  { path: '/careers', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact-us', changefreq: 'monthly', priority: '0.7' },
  { path: '/terms', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'monthly', priority: '0.7' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/property-wizard', changefreq: 'monthly', priority: '0.9' },
  { path: '/properties', changefreq: 'monthly', priority: '0.9' },
  { path: '/properties-hyderabad', changefreq: 'monthly', priority: '0.9' },
  { path: '/tools/loan-calculator', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/area-converter', changefreq: 'monthly', priority: '0.7' },
  { path: '/guides', changefreq: 'monthly', priority: '0.7' },
  { path: '/blog', changefreq: 'weekly', priority: '0.7' },
];

function generateSlug(projectName: string): string {
  if (!projectName) return '';
  return projectName
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function generateSitemap() {
  console.log('🚀 Starting static sitemap generation via direct PostgreSQL client...');
  
  // Establish connection (using rejectUnauthorized: false to match db-sql.ts config)
  const sql = postgres(databaseUrl, { ssl: { rejectUnauthorized: false } });

  try {
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // 1. Static Pages
    for (const page of staticPages) {
      sitemap += `  <url>\n    <loc>${baseUrl}${page.path}</loc>\n    <lastmod>${fallbackDate}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>\n`;
    }

    // 2. Properties
    console.log('Fetching properties from unified_data_DataType_Raghu...');
    const properties = await sql`
      SELECT id, projectname, updatedat, createdat 
      FROM unified_data_DataType_Raghu
    `;

    if (properties && properties.length > 0) {
      console.log(`📊 Found ${properties.length} properties for sitemap`);
      for (const property of properties) {
        const slug = generateSlug(property.projectname || '');
        const path = slug ? `/properties/hyderabad/${slug}/${property.id}` : `/property/${property.id}`;
        const lastmod = property.updatedat 
          ? new Date(property.updatedat).toISOString().split('T')[0] 
          : (property.createdat ? new Date(property.createdat).toISOString().split('T')[0] : fallbackDate);
        
        sitemap += `  <url>\n    <loc>${baseUrl}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
      }
    } else {
      console.log('⚠️ No properties found in unified_data_DataType_Raghu.');
    }

    // 3. SEO Landing Pages (area × config × budget)
    console.log('Fetching active SEO landing pages...');
    const seoPages = await sql`
      SELECT slug, updated_at 
      FROM seo_landing_pages 
      WHERE is_active = true
    `;

    if (seoPages && seoPages.length > 0) {
      console.log(`🔍 Found ${seoPages.length} SEO landing pages for sitemap`);
      for (const sp of seoPages) {
        const lastmod = sp.updated_at ? new Date(sp.updated_at).toISOString().split('T')[0] : fallbackDate;
        sitemap += `  <url>\n    <loc>${baseUrl}/${sp.slug}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>\n`;
      }
    } else {
      console.log('⚠️ No active SEO landing pages found.');
    }

    // 4. Blog Posts
    console.log('Fetching published blog posts...');
    const blogPosts = await sql`
      SELECT id, slug, updated_at, published_at 
      FROM blogposts 
      WHERE status = 'published'
    `;

    if (blogPosts && blogPosts.length > 0) {
      console.log(`📝 Found ${blogPosts.length} blog posts for sitemap`);
      for (const post of blogPosts) {
        const slug = post.slug || post.id.toString();
        const lastmod = post.updated_at 
          ? new Date(post.updated_at).toISOString().split('T')[0] 
          : (post.published_at ? new Date(post.published_at).toISOString().split('T')[0] : fallbackDate);
        
        sitemap += `  <url>\n    <loc>${baseUrl}/blog/${slug}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
      }
    } else {
      console.log('⚠️ No published blog posts found.');
    }

    sitemap += '</urlset>';

    // Write to target public directories to ensure they're copied by build pipeline
    const targetDirs = [
      path.resolve(__dirname, '../client/public'),
      path.resolve(__dirname, '../public'),
    ];

    for (const dir of targetDirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(path.join(dir, 'sitemap.xml'), sitemap);
      console.log(`✅ Saved sitemap.xml to ${dir}`);
    }

    // Also ensure robots.txt exists
    const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /property-debug/\nDisallow: /database-inspection\nDisallow: /agent/\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml`;
    
    for (const dir of targetDirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(path.join(dir, 'robots.txt'), robotsTxt);
      console.log(`✅ Saved robots.txt to ${dir}`);
    }

  } catch (error) {
    console.error('❌ Failed to generate sitemap:', error);
    process.exit(1);
  } finally {
    // Crucial: end pg client connection pool so process exits cleanly
    await sql.end();
  }
}

generateSitemap();
