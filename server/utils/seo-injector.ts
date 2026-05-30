import { supabase } from '../supabase';
import * as fs from 'fs';
import path from 'path';

interface SeoMetadata {
  title: string;
  description: string;
  ogImage?: string;
  canonicalUrl?: string;
  jsonLd?: any;
  relatedLinks?: { text: string; url: string }[];
  status?: number;
}

/**
 * Injects SEO metadata into the HTML template
 */
export async function injectMetaTags(html: string, urlPath: string): Promise<{ html: string; status: number }> {
  const meta = await getMetadataForPath(urlPath);
  let modifiedHtml = html;
  
  // 1. Replace Title
  if (modifiedHtml.includes('<title>')) {
    modifiedHtml = modifiedHtml.replace(/<title>.*?<\/title>/, `<title>${meta.title}</title>`);
  } else {
    modifiedHtml = modifiedHtml.replace('</head>', `<title>${meta.title}</title>\n</head>`);
  }
  
  // 2. Replace/Inject Description
  const descTag = `<meta name="description" content="${meta.description}">`;
  if (modifiedHtml.includes('<meta name="description"')) {
    modifiedHtml = modifiedHtml.replace(/<meta name="description".*?>/, descTag);
  } else {
    modifiedHtml = modifiedHtml.replace('</head>', `${descTag}\n</head>`);
  }

  // 3. Inject Canonical
  const canonicalUrl = meta.canonicalUrl || `https://relai.world${urlPath}`;
  const canonicalTag = `<link rel="canonical" href="${canonicalUrl}">`;
  if (modifiedHtml.includes('<link rel="canonical"')) {
    modifiedHtml = modifiedHtml.replace(/<link rel="canonical".*?>/, canonicalTag);
  } else {
    modifiedHtml = modifiedHtml.replace('</head>', `${canonicalTag}\n</head>`);
  }

  // 4. Inject JSON-LD
  if (meta.jsonLd) {
    const jsonLdTag = `\n<script type="application/ld+json">\n${JSON.stringify(meta.jsonLd, null, 2)}\n</script>`;
    modifiedHtml = modifiedHtml.replace('</head>', `${jsonLdTag}\n</head>`);
  }

  // 5. Inject Hidden Links for Internal Linking (Crawler discovery)
  if (meta.relatedLinks && meta.relatedLinks.length > 0) {
    const linksHtml = `\n<div style="display:none;" id="seo-internal-links">\n  ${meta.relatedLinks.map(l => `<a href="${l.url}">${l.text}</a>`).join('\n  ')}\n</div>`;
    modifiedHtml = modifiedHtml.replace('</body>', `${linksHtml}\n</body>`);
  }

  return { 
    html: modifiedHtml, 
    status: meta.status || 200 
  };
}

const fetchWithTimeout = async <T>(promise: Promise<T>, ms = 2000): Promise<T> => {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Supabase request timeout')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
};

async function getMetadataForPath(path: string): Promise<SeoMetadata> {
  const baseUrl = 'https://relai.world';
  
  // Default metadata
  const defaultMeta: SeoMetadata = {
    title: 'RELAI | Buy RERA Verified Properties in Hyderabad | Expert Guidance',
    description: 'Start Discovering smarter real estate with Relai. Buy RERA verified properties in Hyderabad with our expert real estate guidance, loan assistance and legal checks all in one place.',
    canonicalUrl: `${baseUrl}${path}`,
  };

  try {
    // 1. Property Detail Pages: /properties/hyderabad/{slug}/{id}
    const propertyMatch = path.match(/\/properties\/hyderabad\/[^\/]+\/([^\/]+)/) || path.match(/\/property\/([^\/]+)/);
    if (propertyMatch) {
      const propertyId = propertyMatch[1];
      const { data: property, error } = await fetchWithTimeout(supabase
        .from('unified_data_datatype_raghu')
        .select('*')
        .eq('id', propertyId)
        .single());

      if (property && !error) {
        const name = property.projectname || 'Property';
        const area = property.AreaName || property.Area || property.location || '';
        const title = `${name} - ${area} | Hyderabad Real Estate | Relai`;
        const description = `Explore ${name} in ${area}, Hyderabad. RERA # ${property.rera_number || 'available'}. Get expert guidance, price analysis, and legal checks on Relai.`;
        
        // Fetch related properties in same area for internal linking
        let relatedLinks: { text: string; url: string }[] = [];
        try {
          const { data: related } = await supabase
            .from('unified_data_datatype_raghu')
            .select('id, projectname, AreaName, Area, location')
            .eq('AreaName', area)
            .neq('id', propertyId)
            .limit(5);
          
          if (related) {
            relatedLinks = related.map(r => ({
              text: `${r.projectname || 'Property'} in ${area}`,
              url: `/property/${r.id}`
            }));
          }
        } catch (e) {
          console.error('Error fetching related properties for SEO:', e);
        }
        
        return {
          title,
          description,
          ogImage: property.images?.[0] || '',
          canonicalUrl: `${baseUrl}${path}`,
          relatedLinks,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "RealEstateListing",
              "name": name,
              "description": description,
              "url": `${baseUrl}${path}`,
              "address": {
                "@type": "PostalAddress",
                "addressLocality": area,
                "addressRegion": "Telangana",
                "addressCountry": "IN"
              }
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Home",
                  "item": baseUrl
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "name": "Properties",
                  "item": `${baseUrl}/properties`
                },
                {
                  "@type": "ListItem",
                  "position": 3,
                  "name": name,
                  "item": `${baseUrl}${path}`
                }
              ]
            }
          ]
        };
      } else {
        // Property route but ID not found
        return {
          ...defaultMeta,
          title: 'Property Not Found | Relai',
          status: 404
        };
      }
    }

    // 2. Blog Post Pages: /blog/{slug}
    const blogMatch = path.match(/\/blog\/([^\/]+)/);
    if (blogMatch && blogMatch[1] !== 'blog') {
      const slug = blogMatch[1];
      const { data: post, error } = await fetchWithTimeout(supabase
        .from('blogposts')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .single());

      if (post && !error) {
        // Fetch related posts for internal linking
        let relatedLinks: { text: string; url: string }[] = [];
        try {
          const { data: related } = await supabase
            .from('blogposts')
            .select('title, slug')
            .eq('status', 'published')
            .neq('slug', slug)
            .limit(3);
          
          if (related) {
            relatedLinks = related.map(r => ({
              text: r.title,
              url: `/blog/${r.slug}`
            }));
          }
        } catch (e) {
          console.error('Error fetching related posts for SEO:', e);
        }

        return {
          title: `${post.title} | Relai Blog`,
          description: post.excerpt || post.title,
          ogImage: post.featured_image || '',
          canonicalUrl: `${baseUrl}${path}`,
          relatedLinks,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              "headline": post.title,
              "image": post.featured_image,
              "datePublished": post.published_at,
              "dateModified": post.updated_at,
              "author": {
                "@type": "Organization",
                "name": "Relai"
              }
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Home",
                  "item": baseUrl
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "name": "Blog",
                  "item": `${baseUrl}/blog`
                },
                {
                  "@type": "ListItem",
                  "position": 3,
                  "name": post.title,
                  "item": `${baseUrl}${path}`
                }
              ]
            }
          ]
        };
      } else {
        // Blog route but slug not found
        return {
          ...defaultMeta,
          title: 'Article Not Found | Relai Blog',
          status: 404
        };
      }
    }

    // 3. Static App Routes
    const cleanPath = path.split('?')[0].replace(/\/$/, '') || '/';
    if (cleanPath === '/') {
      return {
        title: 'Relai | Buy RERA Verified Properties in Hyderabad | Expert Guidance',
        description: 'Discover smarter real estate with Relai. Buy RERA verified properties in Hyderabad with expert guidance, loan assistance, and legal checks all in one place.',
        canonicalUrl: 'https://relai.world/',
      };
    }
    if (cleanPath.startsWith('/about-us')) {
      return {
        title: 'About Relai | Your Smart Real Estate Partner in Hyderabad',
        description: 'Learn about Relai\'s mission to simplify real estate in Hyderabad. Meet our expert team and discover how we bring trust, tech, and transparency to property buying. Get expert guidance today.',
        canonicalUrl: 'https://relai.world/about-us',
      };
    }
    if (cleanPath.startsWith('/careers')) {
      return {
        title: 'Careers at Relai | Join Our Real Estate Revolution in Hyderabad',
        description: 'Join Relai\'s growing team and help revolutionize real estate in Hyderabad. Explore exciting career opportunities in sales, data, design, and builder relations. Apply now.',
        canonicalUrl: 'https://relai.world/careers',
      };
    }
    if (cleanPath.startsWith('/contact-us')) {
      return {
        title: 'Contact Relai | Talk to Our Real Estate Experts in Hyderabad',
        description: 'Have questions about RERA verified properties in Hyderabad? Contact Relai for expert real estate guidance, virtual consultations, or property support. Get in touch today.',
        canonicalUrl: 'https://relai.world/contact-us',
      };
    }
    if (cleanPath.startsWith('/terms')) {
      return {
        title: 'Terms & Conditions | Relai Real Estate Platform',
        description: 'Read the terms and conditions governing your use of Relai\'s website, services, and property advisory tools for buying real estate in Hyderabad, India.',
        canonicalUrl: 'https://relai.world/terms',
      };
    }
    if (cleanPath.startsWith('/privacy-policy')) {
      return {
        title: 'Privacy Policy | How Relai Protects Your Data',
        description: 'Your privacy matters to us. Learn how Relai collects, uses, and protects your personal information when you use our real estate services in Hyderabad.',
        canonicalUrl: 'https://relai.world/privacy-policy',
      };
    }
    if (cleanPath.startsWith('/faq')) {
      return {
        title: 'Real Estate FAQs | Answers to Property Buying Questions – Relai',
        description: 'Get answers to common questions about buying RERA verified properties in Hyderabad. Learn about Relai\'s advisory process, NRI services, resale guarantees, and more.',
        canonicalUrl: 'https://relai.world/faq',
      };
    }
    if (cleanPath.startsWith('/guides')) {
      return {
        title: 'Real Estate Buying Guides | Property Investment Tips – Relai',
        description: 'Explore expert real estate guides covering property buying basics, legal documentation, investment strategies, and home loan tips. Start your informed property journey with Relai.',
        canonicalUrl: 'https://relai.world/guides',
      };
    }
    if (cleanPath.startsWith('/nri-services')) {
      return {
        title: 'NRI Real Estate Services in Hyderabad | Legal, Tax & Property Support – Relai',
        description: 'Relai helps NRIs invest in RERA verified properties in Hyderabad with full support: documentation, legal checks, home loans, FEMA compliance, and resale assistance. Schedule a free NRI consultation today.',
        canonicalUrl: 'https://relai.world/nri-services',
      };
    }
    if (cleanPath === '/blog') {
      return {
        title: 'Relai Real Estate Blog | Trends, Guides & Market Insights – Hyderabad',
        description: 'Stay updated with Relai\'s expert real estate blog. Explore Hyderabad market trends, RERA verified property tips, NRI investment guides, and expert property insights.',
        canonicalUrl: 'https://relai.world/blog',
      };
    }
    if (cleanPath.startsWith('/properties') || cleanPath.startsWith('/all-properties')) {
      return {
        title: 'Explore Premium Properties in Hyderabad | Relai Real Estate Listings',
        description: 'Browse verified Hyderabad properties with Relai—luxury flats, plots, NRI help, expert advice & price insights',
        canonicalUrl: 'https://relai.world/properties-hyderabad',
      };
    }
    if (cleanPath.startsWith('/teams')) {
      return {
        title: 'Our Team | Meet the Experts Behind Relai',
        description: 'Meet the passionate team of real estate experts at Relai. Get to know our leadership and specialists who make property buying seamless in Hyderabad.',
        canonicalUrl: 'https://relai.world/teams',
      };
    }
    if (cleanPath.startsWith('/grid-score-explained')) {
      return {
        title: "GRID Score Explained | Relai's Real Estate Analysis Tool Hyderabad",
        description: "Understand the GRID Score with Relai's easy-to-use property rating tool. Make confident real estate decisions in Hyderabad with clear insights and expert guidance",
        canonicalUrl: 'https://relai.world/grid-score-explained',
      };
    }

    // 4. SEO Landing Pages: /{slug}
    const staticRoutes = ['about-us', 'careers', 'contact-us', 'terms', 'privacy-policy', 'faq', 'properties', 'blog', 'tools', 'guides', 'nri-services', 'all-properties', 'teams', 'grid-score-explained'];
    const slug = path.split('/')[1];
    if (slug && !staticRoutes.includes(slug)) {
      const { data: seoPage, error } = await fetchWithTimeout(supabase
        .from('seo_landing_pages')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single());

      if (seoPage && !error) {
        return {
          title: seoPage.meta_title || seoPage.title,
          description: seoPage.meta_description || seoPage.description,
          canonicalUrl: `${baseUrl}${path}`,
        };
      } else if (!error) {
        // SEO landing page route but not found
        // Only return 404 if it's not a known static route handled by client
        const knownRoutes = ['grid-score-explained', 'tools', 'guides', 'compare-properties'];
        if (!knownRoutes.some(r => path.includes(r))) {
          return {
            ...defaultMeta,
            title: 'Page Not Found | Relai',
            status: 404
          };
        }
      }
    }
  } catch (e) {
    console.error(`Error fetching SEO metadata for ${path}:`, e);
  }

  return defaultMeta;
}
