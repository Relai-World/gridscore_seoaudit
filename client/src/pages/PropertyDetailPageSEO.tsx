import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { fetchPropertyById } from '@/lib/supabasePropertyFetch';
import { Helmet } from 'react-helmet';
import { generatePropertyUrl, generateSEOMetadata, generateSlug } from '@/utils/seoUtils';
import PropertyDetailPageNew from './PropertyDetailPageNew';
import { BrandLoader } from '@/components/ui/brand-loader';
import Breadcrumbs from '@/components/layout/Breadcrumbs';

interface PropertyDetailParams {
  id?: string;
  slug?: string;
}

export default function PropertyDetailPageSEO() {
  const params = useParams<PropertyDetailParams>();
  const [location, navigate] = useLocation();
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string>('');

  const propertyId = params.id || '';

  // Fetch property directly from Supabase (no Express backend needed)
  const { data, isLoading, error } = useQuery({
    queryKey: ['supabase-property-by-id', propertyId],
    queryFn: () => fetchPropertyById(propertyId),
    enabled: !!propertyId,
  });

  const property = data?.property;

  useEffect(() => {
    if (!property || !propertyId) return;

    const projectName = property.ProjectName || property.projectName || property.name || '';
    if (!projectName) return;

    const expectedSlug = generateSlug(projectName);
    const expectedUrl = generatePropertyUrl({ id: propertyId, projectName });

    const currentPath = location;
    // Check for old format: /property/{id} (without slug/location)
    const isOldFormat = currentPath.match(/^\/property\/[^\/]+$/);
    // Check for legacy format: /property/hyderabad/{slug}/{id} (should be /properties/)
    const isLegacyFormat = currentPath.startsWith('/property/hyderabad/');
    // Check for wrong slug in new format
    const hasWrongSlug = params.slug && params.slug !== expectedSlug;
    // Check if already on correct new format
    const isCorrectFormat = currentPath.startsWith('/properties/hyderabad/') && params.slug === expectedSlug;

    if (!isCorrectFormat && (isOldFormat || isLegacyFormat || hasWrongSlug)) {
      setShouldRedirect(true);
      setRedirectUrl(expectedUrl);
    }
  }, [property, propertyId, location, params.slug]);

  useEffect(() => {
    if (shouldRedirect && redirectUrl) {
      window.history.replaceState(null, '', redirectUrl);
      setShouldRedirect(false);
    }
  }, [shouldRedirect, redirectUrl, navigate]);

  // Update document.title and meta description directly (ensures it works even if Helmet has issues)
  // This hook MUST be called before any early returns to follow Rules of Hooks
  useEffect(() => {
    if (property && propertyId && typeof document !== 'undefined') {
      // Extract property details for SEO metadata
      const projectName = property.ProjectName || property.projectName || property.name || 'Property';
      const locality = property.AreaName || property.Area || property.location || property.Location || '';
      const builderName = property.BuilderName || property.builderName || property.developerName || property.builder || '';
      
      const seoMetadata = generateSEOMetadata({
        id: propertyId,
        projectName,
        locality,
        builderName,
        reraNumber: property.RERA_Number || property.reraNumber || ''
      });

      if (seoMetadata.title) {
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          // Update title immediately
          document.title = seoMetadata.title;
          
          // Update meta description - find existing or create new
          let metaDescription = document.querySelector('meta[name="description"]');
          if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.setAttribute('name', 'description');
            document.head.appendChild(metaDescription);
          }
          metaDescription.setAttribute('content', seoMetadata.description);
          
          // Verify the update worked
          const updatedTitle = document.title;
          const updatedMeta = document.querySelector('meta[name="description"]')?.getAttribute('content');
          
          console.log('📄 SEO Metadata updated:');
          console.log('   Title:', seoMetadata.title);
          console.log('   Actual document.title:', updatedTitle);
          console.log('   Description:', seoMetadata.description);
          console.log('   Actual meta description:', updatedMeta);
          console.log('   Property:', { projectName, locality, builderName, propertyId });
        });
      }
    }
  }, [property, propertyId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <BrandLoader size="lg" />
      </div>
    );
  }

  if (error || !property) {
    return <PropertyDetailPageNew />;
  }

  // Extract property details for SEO metadata
  const projectName = property.ProjectName || property.projectName || property.name || 'Property';
  // Try multiple location fields in order of preference
  const locality = property.AreaName || property.Area || property.location || property.Location || '';
  const builderName = property.BuilderName || property.builderName || property.developerName || property.builder || '';
  
  const seoMetadata = generateSEOMetadata({
    id: propertyId,
    projectName,
    locality,
    builderName,
    reraNumber: property.RERA_Number || property.reraNumber || ''
  });

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://www.relai.world';
  const canonicalUrl = `${baseUrl}${seoMetadata.canonicalUrl}`;

  const propertyImage = property.images?.[0] || '';
  const ogImage = propertyImage.startsWith('http') ? propertyImage : `${baseUrl}${propertyImage}`;

  return (
    <>
      <Helmet>
        <title>{seoMetadata.title}</title>
        <meta name="description" content={seoMetadata.description} />
        
        <link rel="canonical" href={canonicalUrl} />
        
        <meta property="og:type" content="website" />
        <meta property="og:title" content={seoMetadata.openGraph.title} />
        <meta property="og:description" content={seoMetadata.openGraph.description} />
        <meta property="og:url" content={canonicalUrl} />
        {propertyImage && <meta property="og:image" content={ogImage} />}
        <meta property="og:site_name" content="Relai" />
        <meta property="og:locale" content="en_IN" />
        
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seoMetadata.title} />
        <meta name="twitter:description" content={seoMetadata.description} />
        {propertyImage && <meta name="twitter:image" content={ogImage} />}
        
        <meta name="robots" content="index, follow" />
        <meta name="keywords" content={`${projectName}, ${locality}, Hyderabad, real estate, property, ${builderName}, apartments, flats for sale`} />
        
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Residence",
            "name": projectName,
            "description": seoMetadata.description,
            "url": canonicalUrl,
            "address": {
              "@type": "PostalAddress",
              "streetAddress": locality,
              "addressLocality": "Hyderabad",
              "addressRegion": "Telangana",
              "addressCountry": "IN"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "addressCountry": "IN"
            },
            ...(property.images?.[0] && { "image": ogImage }),
            ...(property.RERA_Number && {
              "identifier": {
                "@type": "PropertyValue",
                "name": "RERA Number",
                "value": property.RERA_Number
              }
            }),
            "numberOfRooms": (() => {
              const configs = property.configurations || [];
              if (configs.length > 0) {
                const types = configs.map((c: any) => c.type).filter(Boolean);
                return types.length > 0 ? types.join(', ') : undefined;
              }
              return undefined;
            })(),
            "floorSize": property.MinArea ? {
              "@type": "QuantitativeValue",
              "value": property.MinArea,
              "unitCode": "FTK"
            } : undefined,
            "offers": {
              "@type": "Offer",
              "priceCurrency": "INR",
              "seller": {
                "@type": "Organization",
                "name": builderName || "Relai"
              }
            }
          })}
        </script>

        {/* Breadcrumb Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://www.relai.world/"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Properties",
                "item": "https://www.relai.world/properties"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": locality,
                "item": `https://www.relai.world/properties-hyderabad?area=${encodeURIComponent(locality)}`
              },
              {
                "@type": "ListItem",
                "position": 4,
                "name": projectName,
                "item": canonicalUrl
              }
            ]
          })}
        </script>
      </Helmet>
      
      <Breadcrumbs 
        items={[
          { label: "Properties", href: "/properties" },
          { label: locality, href: `/properties-hyderabad?area=${encodeURIComponent(locality)}` },
          { label: projectName }
        ]} 
      />
      
      <PropertyDetailPageNew initialProperty={property} />
    </>
  );
}
