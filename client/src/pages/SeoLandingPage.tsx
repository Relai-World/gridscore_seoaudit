/**
 * SeoLandingPage
 *
 * Dynamically renders a pre-generated SEO landing page based on a slug stored
 * in the `seo_landing_pages` Supabase table.
 *
 * URL example: /2-bhk-flats-under-1-crore-in-gachibowli-hyderabad
 *
 * The page:
 *   1. Reads the :slug param from the URL.
 *   2. Looks up the slug in `seo_landing_pages` to get filter criteria.
 *   3. Fetches matching properties from the materialized view.
 *   4. Renders them with full SEO metadata (Helmet) + property cards.
 */

import { useState, useEffect, useMemo } from 'react';
import { useParams, useLocation } from 'wouter';
import { Helmet } from 'react-helmet';
import { fetchPropertiesListFromSupabase } from '@/lib/supabasePropertiesList';
import PropsochPropertyCard from '@/components/property/PropsochPropertyCard';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { PropertyCardSkeleton } from '@/components/ui/brand-loader';
import Container from '@/components/ui/container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Building2, IndianRupee, Phone, ChevronRight, AlertCircle } from 'lucide-react';
import NotFound from '@/pages/not-found';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SeoPage {
  slug: string;
  area_slug: string;
  area_display: string;
  config_slug: string;
  config_display: string;
  property_type: string;
  budget_slug: string;
  budget_display: string;
  min_budget: number | null;
  max_budget: number | null;
  page_title: string;
  meta_description: string;
  h1_title: string;
  property_count: number;
  is_active: boolean;
}

const PROPERTIES_PER_PAGE = 12;

// ─── Component ───────────────────────────────────────────────────────────────

export default function SeoLandingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [seoPage, setSeoPage] = useState<SeoPage | null>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [page, setPage] = useState(1);

  // ── Step 1: Fetch SEO page metadata from backend ───────────────────────────
  useEffect(() => {
    if (!slug) return;

    async function fetchSeoPage() {
      setIsLoading(true);
      setNotFound(false);

      try {
        const res = await fetch(`/api/seo-pages/${slug}`);
        if (!res.ok) {
          setNotFound(true);
          setIsLoading(false);
          return;
        }
        const data = await res.json();
        setSeoPage(data as SeoPage);
      } catch (err) {
        setNotFound(true);
        setIsLoading(false);
      }
    }

    fetchSeoPage();
  }, [slug]);

  // ── Step 2: Fetch properties once seoPage is known ──────────────────────
  useEffect(() => {
    if (!seoPage) return;

    async function fetchProperties() {
      if (!seoPage) return;

      const res = await fetchPropertiesListFromSupabase();
      const allRows = res.properties || [];

      // Filter by area display first
      const areaFiltered = allRows.filter((row: any) => {
        const areaName = (row.AreaName || row.location || row.Area || '').toLowerCase();
        const searchArea = seoPage.area_display.toLowerCase();
        return areaName.includes(searchArea) || searchArea.includes(areaName);
      });

      // Client-side filtering: config + budget
      const filtered = areaFiltered.filter((row: any) => {
        // ── Config filter ────────────────────────────────────────────────
        if (!Array.isArray(row.configurations)) return false;
        const hasConfig = row.configurations.some((c: any) => {
          const t: string = (c?.type || c?.BHK || '').toLowerCase();
          return t.includes(seoPage.config_display.toLowerCase());
        });
        if (!hasConfig) return false;

        // ── Budget filter ────────────────────────────────────────────────
        const rowMin: number = typeof row.minimumBudget === 'number' ? row.minimumBudget : 0;
        const rowMax: number = typeof row.maximumBudget === 'number' ? row.maximumBudget : 0;

        const aboveMin = seoPage.min_budget === null || rowMax >= seoPage.min_budget;
        const belowMax = seoPage.max_budget === null || rowMin <= seoPage.max_budget;
        return aboveMin && belowMax;
      });

      // Map rows to the shape expected by PropsochPropertyCard
      const mapped = filtered.map((row: any) => {
        return {
          id: row.id || row._id,
          project_id: row.id || row._id,
          ProjectName: row.ProjectName || 'Unknown Project',
          projectName: row.ProjectName || 'Unknown Project',
          BuilderName: row.BuilderName || '',
          builderName: row.BuilderName || '',
          AreaName: row.AreaName || '',
          Area: row.AreaName || '',
          location: row.AreaName || '',
          images: row.images || [],
          configurations: row.configurations || [],
          minimumBudget: row.minimumBudget || 0,
          maximumBudget: row.maximumBudget || 0,
          price: row.minimumBudget || 0,
          RERA_Number: row.RERA_Number || '',
          reraNumber: row.RERA_Number || '',
          constructionStatus: row.constructionStatus || '',
          possession_date: row.Possession_Date || '',
          Possession_Date: row.Possession_Date || '',
          grid_score: row.GRID_Score || null,
          propertyType: row.propertyType || '',
          communityType: row.communityType || '',
          google_place_location: row.google_place_location || null,
          google_place_rating: row.rating || null,
          google_place_user_ratings_total: row.google_place_user_ratings_total || null,
        };
      });

      setProperties(mapped);
      setIsLoading(false);
    }

    fetchProperties();
  }, [seoPage]);

  // ── Pagination ────────────────────────────────────────────────────────────
  const paginatedProperties = useMemo(() => {
    const start = (page - 1) * PROPERTIES_PER_PAGE;
    return properties.slice(start, start + PROPERTIES_PER_PAGE);
  }, [properties, page]);

  const totalPages = Math.ceil(properties.length / PROPERTIES_PER_PAGE);

  // ── Render ────────────────────────────────────────────────────────────────

  if (notFound && !isLoading) {
    return <NotFound />;
  }

  const baseUrl = 'https://www.relai.world';
  const canonicalUrl = seoPage ? `${baseUrl}/${seoPage.slug}` : '';

  return (
    <>
      {seoPage && (
        <Helmet>
          <title>{seoPage.page_title}</title>
          <meta name="description" content={seoPage.meta_description} />
          <link rel="canonical" href={canonicalUrl} />
          <meta property="og:title" content={seoPage.page_title} />
          <meta property="og:description" content={seoPage.meta_description} />
          <meta property="og:type" content="website" />
          <meta property="og:url" content={canonicalUrl} />
          <meta name="robots" content="index, follow" />
          {/* Structured data */}
          <script type="application/ld+json">
            {JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'RealEstateListing',
              name: seoPage.h1_title,
              description: seoPage.meta_description,
              url: canonicalUrl,
              areaServed: {
                '@type': 'City',
                name: 'Hyderabad',
              },
            })}
          </script>
        </Helmet>
      )}

      <div className="min-h-screen bg-[#f8fbff] pt-20 pb-16">
        <Container>
          {/* ── Breadcrumb ── */}
          <nav className="flex items-center gap-1 text-sm text-gray-500 mb-6">
            <a href="/" className="hover:text-[#3350a3]">Home</a>
            <ChevronRight className="h-4 w-4" />
            <a href="/properties" className="hover:text-[#3350a3]">Properties</a>
            <ChevronRight className="h-4 w-4" />
            <span className="text-gray-700 truncate max-w-xs">{seoPage?.h1_title}</span>
          </nav>

          {/* ── Hero header ── */}
          <div className="mb-8">
            <div className="flex flex-wrap gap-2 mb-3">
              <Badge className="bg-[#3350a3]/10 text-[#3350a3] border-0 hover:bg-[#3350a3]/20">
                RERA Verified
              </Badge>
              <Badge className="bg-green-100 text-green-700 border-0 hover:bg-green-100">
                100% Unbiased
              </Badge>
            </div>

            {isLoading ? (
              <div className="h-10 w-96 bg-gray-200 animate-pulse rounded-lg mb-2" />
            ) : (
              <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">
                {seoPage?.h1_title}
              </h1>
            )}

            {/* Stats bar */}
            <div className="flex flex-wrap gap-6 mt-4 text-sm">
              <span className="flex items-center gap-1.5 text-gray-600">
                <Building2 className="h-4 w-4 text-[#3350a3]" />
                <strong className="text-gray-900">{isLoading ? '—' : properties.length}</strong>
                &nbsp;Properties Listed
              </span>
              <span className="flex items-center gap-1.5 text-gray-600">
                <MapPin className="h-4 w-4 text-[#3350a3]" />
                {seoPage?.area_display}, Hyderabad
              </span>
              <span className="flex items-center gap-1.5 text-gray-600">
                <IndianRupee className="h-4 w-4 text-[#3350a3]" />
                {seoPage?.budget_display}
              </span>
            </div>
          </div>

          {/* ── Property grid ── */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="text-center py-20">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-700 mb-2">No properties found</h2>
              <p className="text-gray-500 mb-6">
                We couldn't find matching properties right now. Browse all properties or talk to an expert.
              </p>
              <div className="flex gap-3 justify-center">
                <Button asChild variant="outline">
                  <a href="/properties">Browse All</a>
                </Button>
                <Button asChild className="bg-[#3350a3] hover:bg-[#2a4082] text-white">
                  <a href="/expert_session">
                    <Phone className="mr-2 h-4 w-4" />
                    Talk to Expert
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProperties.map((property) => {
                  const linkUrl = getPropertyLinkUrl(property);
                  return (
                    <PropsochPropertyCard
                      key={property.id}
                      property={property}
                      onClick={() => { window.location.href = linkUrl; }}
                    />
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-10">
                  <Button
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600 px-4">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={page === totalPages}
                    onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}

          {/* ── SEO text block ── */}
          {seoPage && !isLoading && (
            <div className="mt-16 bg-white rounded-xl border border-gray-200 p-6 text-sm text-gray-600 leading-relaxed">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">
                {seoPage.config_display} {seoPage.property_type.charAt(0).toUpperCase() + seoPage.property_type.slice(1)} in {seoPage.area_display}, Hyderabad
              </h2>
              <p>
                Looking for {seoPage.config_display} {seoPage.property_type} {seoPage.budget_display} in{' '}
                {seoPage.area_display}, Hyderabad? Relai brings you {properties.length}+ RERA-verified options
                curated by our experts. Every property is analysed across 45+ data points covering RERA
                compliance, legal checks, connectivity, builder track record, and more — so you can buy with
                confidence.
              </p>
              <p className="mt-3">
                {seoPage.area_display} is one of Hyderabad's most sought-after localities, offering excellent
                infrastructure, proximity to IT corridors, and strong appreciation potential. Whether you are a
                first-time buyer or an investor, our free expert advisory call helps you shortlist the right
                property within your budget.
              </p>
              <div className="mt-4">
                <Button asChild className="bg-[#3350a3] hover:bg-[#2a4082] text-white">
                  <a href="/expert_session">
                    <Phone className="mr-2 h-4 w-4" />
                    Book Free Expert Session
                  </a>
                </Button>
              </div>
            </div>
          )}
        </Container>
      </div>
    </>
  );
}
