import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Helmet } from "react-helmet";
import {
  MapPin,
  GraduationCap,
  Hospital,
  Compass,
  TrendingUp,
  Building,
  ArrowRight,
  ShieldCheck,
  Award,
  BookOpen,
  Briefcase
} from "lucide-react";
import { fetchPropertiesListFromSupabase } from "@/lib/supabasePropertiesList";
import PropsochPropertyCard from "@/components/property/PropsochPropertyCard";
import { getPropertyLinkUrl } from "@/utils/seoUtils";
import Container from "@/components/ui/container";
import { Button } from "@/components/ui/button";

interface LocalityInfo {
  name: string;
  tagline: string;
  description: string;
  highlights: string[];
  schools: string[];
  hospitals: string[];
  avgPrice: string;
  connectivityScore: string;
  greeneryIndex: string;
  rentalYield: string;
  keyBuilders: string[];
}

const LOCALITY_DATA: Record<string, LocalityInfo> = {
  tellapur: {
    name: "Tellapur",
    tagline: "Vibrant Gated Communities & Eco-Friendly Suburb",
    description: "Tellapur has evolved into one of Hyderabad's most preferred residential hubs, especially popular with IT professionals. Situated in close proximity to the Financial District and Hitech City, it offers premium gated community villas and high-rise apartments, surrounded by lush green landscapes and structured civic infrastructure.",
    avgPrice: "₹6,800 - ₹8,500 per sqft",
    connectivityScore: "8.5/10",
    greeneryIndex: "9.0/10",
    rentalYield: "3.8% - 4.2%",
    highlights: [
      "Excellent connectivity to Financial District and Gachibowli Outer Ring Road (ORR) exit.",
      "Eco-conscious development with large green belts and low-density planning.",
      "Home to premium villa projects and luxury gated high-rises by top builders.",
      "High concentration of international schools and modern shopping conveniences."
    ],
    schools: [
      "Manthan International School",
      "Sadhana Infinity School",
      "Glendale International School",
      "Epistemo Lemur's School"
    ],
    hospitals: [
      "Citizens Specialty Hospital",
      "Pranaam Hospital",
      "Continental Hospital (Gachibowli)"
    ],
    keyBuilders: ["Aparna Constructions", "My Home Group", "Visions Infra", "Rajapushpa Properties"]
  },
  gachibowli: {
    name: "Gachibowli",
    tagline: "The Core IT and Financial Epicenter of Hyderabad",
    description: "Gachibowli is Hyderabad's premier commercial and tech nerve center, housing multi-national IT giants, premium educational institutes, and top-tier residential complexes. It is a highly cosmopolitan neighborhood offering an active lifestyle, robust infrastructure, and superb investment yields.",
    avgPrice: "₹9,200 - ₹12,000 per sqft",
    connectivityScore: "9.8/10",
    greeneryIndex: "7.8/10",
    rentalYield: "4.5% - 5.0%",
    highlights: [
      "Direct walking distance or short drive to Hyderabad's major tech parks.",
      "Robust social infra including sports complexes, premium dining, and malls.",
      "Strong demand for rental properties from high-earning corporate employees.",
      "Direct connectivity to Rajiv Gandhi International Airport via the ORR."
    ],
    schools: [
      "Oakridge International School",
      "The Future Kids School",
      "Kendriya Vidyalaya Gachibowli",
      "Chirec International School (Kondapur)"
    ],
    hospitals: [
      "AIG Hospitals (Asian Institute of Gastroenterology)",
      "Continental Hospitals",
      "Care Hospitals Gachibowli"
    ],
    keyBuilders: ["Prestige Group", "Rajapushpa Properties", "ASBL", "Sumadhura Group"]
  },
  kokapet: {
    name: "Kokapet",
    tagline: "Hyderabad's Ultra-Luxury Residential & Commercial Skyrise District",
    description: "Kokapet is quickly becoming Hyderabad's 'Manhattan', boasting the tallest residential towers and state-of-the-art skyscraper corporate offices under the Neopolis layout. Designed with ultra-wide roads, underground utility lines, and premium landscaping, Kokapet represents the peak of luxury real estate in South India.",
    avgPrice: "₹10,500 - ₹14,500 per sqft",
    connectivityScore: "9.5/10",
    greeneryIndex: "8.2/10",
    rentalYield: "3.5% - 4.0%",
    highlights: [
      "Home to Kokapet Neopolis, Hyderabad's flagship luxury SEZ and commercial masterplan.",
      "Elite high-rises reaching up to 50+ floors with panoramic lake views.",
      "Seamless signal-free access onto the Outer Ring Road.",
      "Adjacent to Gandipet Lake and expansive ecological protection zones."
    ],
    schools: [
      "Phoenix Greens School of Learning",
      "Rockwell International School",
      "Global Edge School",
      "Kokapet Academy"
    ],
    hospitals: [
      "Continental Hospital",
      "Sunshine Hospitals (Gachibowli)",
      "AIG Hospitals"
    ],
    keyBuilders: ["My Home Group", "Rajapushpa Properties", "Aparna Constructions", "SAS Infra"]
  },
  kondapur: {
    name: "Kondapur",
    tagline: "High-Convenience Suburb with Central Tech Proximity",
    description: "Kondapur is a highly sought-after, lively residential suburb located directly between Hitech City, Gachibowli, and Miyapur. Known for its extensive daily markets, retail outlets, botanical gardens, and educational institutions, it offers a highly convenient, family-friendly lifestyle.",
    avgPrice: "₹8,000 - ₹9,800 per sqft",
    connectivityScore: "9.2/10",
    greeneryIndex: "8.0/10",
    rentalYield: "4.0% - 4.4%",
    highlights: [
      "Directly adjacent to Hyderabad Botanical Gardens, offering a 120-acre green lung space.",
      "Unparalleled walkability to local organic markets, superstores, and fitness hubs.",
      "Minutes away from major software campuses like Google, Oracle, and Microsoft.",
      "Very balanced pricing, making it attractive for mid-to-high level IT employees."
    ],
    schools: [
      "Chirec International School",
      "Arbor International School",
      "Mount Litera Zee School",
      "Sanskriti The School"
    ],
    hospitals: [
      "KIMS Hospital Kondapur",
      "Apollo Clinic",
      "Medicover Hospitals (Hitech City)"
    ],
    keyBuilders: ["Aparna Constructions", "SMR Holdings", "Aurobindo Realty", "Cybercity Builders"]
  },
  kompally: {
    name: "Kompally",
    tagline: "Rapidly Expanding North Hyderabad Villa & High-Rise Corridor",
    description: "Kompally is a peaceful, well-planned residential suburb situated along the NH-44 highway in Northern Hyderabad. Transitioning from a farmhouse destination to a thriving family hub, Kompally offers spacious apartments, premium gated villas, and excellent lung spaces at competitive prices.",
    avgPrice: "₹4,800 - ₹6,000 per sqft",
    connectivityScore: "7.8/10",
    greeneryIndex: "9.2/10",
    rentalYield: "3.2% - 3.6%",
    highlights: [
      "Competitive real estate pricing offering large square footage layouts.",
      "Foliage-heavy surroundings with low air pollution and quiet neighborhoods.",
      "Excellent highway connectivity linking Central Hyderabad and Northern industrial belts.",
      "Thriving commercial stretch on NH-44 featuring multiple eateries and entertainment hubs."
    ],
    schools: [
      "DRS International School",
      "Suchitra Academy",
      "Unicent School",
      "St. Martin's High School"
    ],
    hospitals: [
      "Surekha Hospital",
      "Balaji Hospital",
      "Malla Reddy Narayana Multispeciality Hospital"
    ],
    keyBuilders: ["Aparna Constructions", "Ashoka Builders", "Modi Builders", "Gera Developments"]
  }
};

export default function LocalityDetailPage() {
  const params = useParams<{ locality: string }>();
  const [, setLocation] = useLocation();
  
  const localityKey = params.locality?.toLowerCase() || "";
  const data = LOCALITY_DATA[localityKey];
  
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Scroll to top on mount / param change
    window.scrollTo(0, 0);

    async function fetchLocalityProperties() {
      setLoading(true);
      try {
        const res = await fetchPropertiesListFromSupabase();
        const allProperties = res.properties || [];
        
        // Filter by localityKey
        const filtered = allProperties.filter((p: any) => {
          const areaName = (p.AreaName || p.location || p.Area || '').toLowerCase();
          const targetLocality = localityKey.toLowerCase();
          return areaName.includes(targetLocality) || targetLocality.includes(areaName);
        });

        // Map to expected PropsochPropertyCard shape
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
      } catch (err) {
        console.error("Error fetching properties for locality:", err);
      } finally {
        setLoading(false);
      }
    }

    if (data) {
      fetchLocalityProperties();
    }
  }, [localityKey, data]);

  if (!data) {
    return (
      <div className="pt-32 pb-24 text-center min-h-[70vh] flex flex-col items-center justify-center">
        <Helmet>
          <title>Locality Insights | Relai</title>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <MapPin className="h-16 w-16 text-gray-300 mb-4" />
        <h1 className="text-3xl font-bold mb-2">Locality Insights Not Found</h1>
        <p className="text-gray-500 mb-8 max-w-md">
          We couldn't find the requested neighborhood insights page. Explore properties in Hyderabad instead.
        </p>
        <Button onClick={() => setLocation("/properties-hyderabad")}>
          Browse All Properties
        </Button>
      </div>
    );
  }

  const canonicalUrl = `https://www.relai.world/hyderabad/${localityKey}`;
  const titleTag = `${data.name} Locality Insights, Hyderabad | Schools, Trends & Projects - Relai`;
  const metaDesc = `Discover living in ${data.name}, Hyderabad. Read our local guide detailing connectivity scores (${data.connectivityScore}), greenery ratings, average prices (${data.avgPrice}), top schools, and RERA-verified properties.`;

  return (
    <>
      <Helmet>
        <title>{titleTag}</title>
        <meta name="description" content={metaDesc} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={titleTag} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={titleTag} />
        <meta name="twitter:description" content={metaDesc} />
      </Helmet>

      <div className="pt-24 pb-20 bg-slate-50/50">
        {/* Locality Header/Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#3350a3]/5 to-transparent py-12 md:py-20 border-b border-gray-100">
          <Container>
            <div className="max-w-4xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#3350a3]/10 text-[#3350a3] rounded-full text-xs font-bold mb-4">
                <MapPin className="h-3.5 w-3.5" />
                Hyderabad Neighborhood Report
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-gray-900 leading-tight mb-4 tracking-tight">
                Living in <span className="text-[#3350a3]">{data.name}</span>
              </h1>
              <p className="text-xl font-medium text-gray-600 mb-6 italic leading-relaxed">
                "{data.tagline}"
              </p>
              <p className="text-base md:text-lg text-gray-500 leading-relaxed max-w-3xl">
                {data.description}
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
              {[
                { label: "Average Market Budget", value: data.avgPrice, icon: TrendingUp, color: "text-emerald-500 bg-emerald-50" },
                { label: "Connectivity Index", value: data.connectivityScore, icon: Compass, color: "text-blue-500 bg-blue-50" },
                { label: "Greenery & Parks", value: data.greeneryIndex, icon: Award, color: "text-green-500 bg-green-50" },
                { label: "Rental Yield Range", value: data.rentalYield, icon: Building, color: "text-amber-500 bg-amber-50" }
              ].map((metric, i) => {
                const Icon = metric.icon;
                return (
                  <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                    <div className={`p-3 rounded-xl shrink-0 ${metric.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                        {metric.label}
                      </span>
                      <span className="block text-sm md:text-base font-extrabold text-gray-800">
                        {metric.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Container>
        </section>

        {/* Neighborhood Highlights & Local Amenities */}
        <section className="py-12 md:py-16">
          <Container>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Highlights */}
              <div className="lg:col-span-6 bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm h-full">
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                  <Compass className="h-6 w-6 text-[#3350a3]" />
                  Locality Highlights
                </h2>
                <ul className="space-y-4">
                  {data.highlights.map((highlight, index) => (
                    <li key={index} className="flex gap-3">
                      <div className="h-6 w-6 rounded-full bg-blue-50 text-[#3350a3] flex items-center justify-center shrink-0 font-bold text-sm mt-0.5">
                        {index + 1}
                      </div>
                      <p className="text-gray-600 text-sm md:text-base leading-relaxed">
                        {highlight}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Schools & Hospitals */}
              <div className="lg:col-span-6 space-y-6">
                {/* Schools */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <GraduationCap className="h-6 w-6 text-[#3350a3]" />
                    Top Schools & Education
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {data.schools.map((school, i) => (
                      <div key={i} className="flex items-center gap-2.5 p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                        <BookOpen className="h-4.5 w-4.5 text-[#3350a3] shrink-0" />
                        <span className="text-sm font-semibold text-gray-700 truncate">{school}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Healthcare */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <Hospital className="h-6 w-6 text-[#3350a3]" />
                    Key Hospitals & Care
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {data.hospitals.map((hospital, i) => (
                      <div key={i} className="flex items-center gap-2.5 p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                        <ShieldCheck className="h-4.5 w-4.5 text-[#3350a3] shrink-0" />
                        <span className="text-sm font-semibold text-gray-700 truncate">{hospital}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Container>
        </section>

        {/* Live Property Listings */}
        <section className="py-12 md:py-16 border-t border-gray-100 bg-white">
          <Container>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                  Properties for Sale in {data.name}
                </h2>
                <p className="text-gray-500 text-sm mt-1">
                  Discover verified RERA projects under detailed Relai scoring benchmarks.
                </p>
              </div>
              <Button
                onClick={() => setLocation(`/properties-hyderabad`)}
                variant="outline"
                className="gap-1.5 border-blue-200 text-[#3350a3] hover:bg-blue-50"
              >
                Explore Hyderabad Index
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-[430px] rounded-2xl bg-slate-100 animate-pulse border border-slate-200/50" />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-3xl border border-dashed border-gray-200">
                <Building className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 font-semibold text-lg">No active listings in {data.name} right now</p>
                <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">
                  New project seedings are updated daily. Check back soon or request a custom report.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {properties.map((property) => (
                  <PropsochPropertyCard
                    key={property.id}
                    property={property}
                    onClick={() => setLocation(getPropertyLinkUrl(property))}
                  />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Builder Footprint & Local Market Advisory */}
        <section className="py-12 md:py-16">
          <Container>
            <div className="bg-gradient-to-r from-[#3350a3] to-[#3672ff] rounded-3xl p-8 md:p-12 text-white shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8">
                  <h3 className="text-2xl md:text-3xl font-extrabold mb-4">
                    Unbiased Gated Community Advice
                  </h3>
                  <p className="text-white/80 leading-relaxed mb-6">
                    Our advisors maintain a 45+ data point dashboard tracking commute times, builder reliability, and price inflation records across {data.name}. Get a custom report comparing major developments from builders like {data.keyBuilders.join(", ")} before committing.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <span className="px-3.5 py-1.5 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-sm border border-white/10">
                      RERA Verified Only
                    </span>
                    <span className="px-3.5 py-1.5 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-sm border border-white/10">
                      Commute Optimisation
                    </span>
                    <span className="px-3.5 py-1.5 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-sm border border-white/10">
                      Zero Brokerage
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-4 flex justify-start lg:justify-end">
                  <Button
                    onClick={() => setLocation("/contact-us")}
                    className="bg-white text-[#3350a3] hover:bg-slate-100 font-extrabold px-8 py-6 rounded-2xl shadow-lg hover:scale-105 transition-all w-full lg:w-auto"
                  >
                    Speak with an Expert
                  </Button>
                </div>
              </div>
            </div>
          </Container>
        </section>
      </div>
    </>
  );
}
