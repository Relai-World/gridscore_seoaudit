import { Router } from 'express';
import { supabase } from '../supabase';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// Get base URL for sitemap generation
const getBaseUrl = (req: any): string => {
  const host = req.get('Host');
  
  // Always use production URL for relai.world
  if (host === 'relai.world' || process.env.NODE_ENV === 'production') {
    return 'https://relai.world';
  }
  
  // For development, use the request host
  const protocol = req.get('X-Forwarded-Proto') || (req.secure ? 'https' : 'http');
  return `${protocol}://${host}`;
};

// Static pages configuration
const staticPagesConfig: { path: string; file: string; changefreq: string; priority: string }[] = [
  { path: '/', file: 'client/src/pages/HomePage.tsx', changefreq: 'daily', priority: '1.0' },
  { path: '/about-us', file: 'client/src/pages/AboutUsPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/careers', file: 'client/src/pages/CareersPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact-us', file: 'client/src/pages/ContactUsPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/terms', file: 'client/src/pages/TermsPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', file: 'client/src/pages/PrivacyPolicyPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/faq', file: 'client/src/pages/FaqPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/property-wizard', file: 'client/src/pages/PropertyWizardPage.tsx', changefreq: 'monthly', priority: '0.9' },
  { path: '/properties', file: 'client/src/pages/AllPropertiesPage.tsx', changefreq: 'monthly', priority: '0.9' },
  { path: '/properties-hyderabad', file: 'client/src/pages/AllPropertiesPage.tsx', changefreq: 'monthly', priority: '0.9' },
  { path: '/tools/loan-calculator', file: 'client/src/pages/tools/LoanCalculatorPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/area-converter', file: 'client/src/pages/tools/AreaConverterPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/guides', file: 'client/src/pages/GuidesPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/blog', file: 'client/src/pages/BlogPage.tsx', changefreq: 'weekly', priority: '0.7' },
  { path: '/grid-score-explained', file: 'client/src/pages/GridScoreExplainedPage.tsx', changefreq: 'monthly', priority: '0.7' },
  { path: '/compare-properties', file: 'client/src/pages/PropertyComparisonPage.tsx', changefreq: 'monthly', priority: '0.9' },
];

// Get file modification date
function getFileModDate(filePath: string): string {
  try {
    // Try to resolve relative to process.cwd() or using a stable fallback
    const fullPath = path.resolve(process.cwd(), filePath);
    if (fs.existsSync(fullPath)) {
      const stats = fs.statSync(fullPath);
      return stats.mtime.toISOString().split('T')[0];
    }
    
    // Fallback: try relative to this file
    const altPath = path.resolve(__dirname, '../../', filePath);
    if (fs.existsSync(altPath)) {
      const stats = fs.statSync(altPath);
      return stats.mtime.toISOString().split('T')[0];
    }
    
    return '2024-05-01'; // Stable fallback instead of current date
  } catch (error) {
    return '2024-05-01';
  }
}

// Escape XML special characters
function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&"']/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '"': return '&quot;';
      case "'": return '&apos;';
      default: return c;
    }
  });
}

// Generate URL-friendly slug
function generateSlug(projectName: string): string {
  if (!projectName) return '';
  return projectName
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Handle /sitemap as well by redirecting to /sitemap.xml
router.get('/sitemap', (req, res) => {
  res.redirect(301, '/sitemap.xml');
});

// Generate and serve sitemap.xml
router.get('/sitemap.xml', async (req, res) => {
  console.log('Generating dynamic sitemap.xml...');
  try {
    const baseUrl = getBaseUrl(req);
    const fallbackDate = '2024-05-01'; // Use a stable date for missing timestamps
    
    let urlEntries = '';

    // 1. Static Pages
    staticPagesConfig.forEach(page => {
      const lastmod = getFileModDate(page.file);
      urlEntries += `
  <url>
    <loc>${escapeXml(`${baseUrl}${page.path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
    });

    // 2. Properties (from Supabase)
    try {
      const { data: properties, error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .select('id, projectname, updatedat, createdat');
      
      if (!error && properties) {
        properties.forEach((p: any) => {
          const slug = generateSlug(p.projectname || '');
          const path = slug ? `/properties/hyderabad/${slug}/${p.id}` : `/property/${p.id}`;
          const rawModDate = p.updatedat || p.updated_at || p.createdat || p.created_at || fallbackDate;
          const lastmod = String(rawModDate).split('T')[0];
          
          urlEntries += `
  <url>
    <loc>${escapeXml(`${baseUrl}${path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
        });
      }
    } catch (e) {
      console.error('Error fetching properties for sitemap:', e);
    }

    // 3. Blog Posts (from Supabase)
    try {
      const { data: blogPosts, error } = await supabase
        .from('blogposts')
        .select('slug, updated_at, published_at')
        .eq('status', 'published');
      
      if (!error && blogPosts) {
        blogPosts.forEach(post => {
          const lastmod = (post.updated_at || post.published_at || fallbackDate).split('T')[0];
          urlEntries += `
  <url>
    <loc>${escapeXml(`${baseUrl}/blog/${post.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
        });
      }
    } catch (e) {
      console.error('Error fetching blog posts for sitemap:', e);
    }

    // 4. SEO Landing Pages
    try {
      const { data: seoPages, error } = await supabase
        .from('seo_landing_pages')
        .select('slug, updated_at')
        .eq('is_active', true);
      
      if (!error && seoPages) {
        seoPages.forEach(sp => {
          const lastmod = (sp.updated_at || fallbackDate).split('T')[0];
          urlEntries += `
  <url>
    <loc>${escapeXml(`${baseUrl}/${sp.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`;
        });
      }
    } catch (e) {
      console.error('Error fetching SEO pages for sitemap:', e);
    }

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>`;

    res.set('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    res.status(500).send('Error generating sitemap');
  }
});

export default router;
