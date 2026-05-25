import { useEffect, useRef, Suspense, lazy } from "react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";
import HeroSection from "@/components/home/HeroSection";

// Lazily load below-the-fold sections so the home bundle stays small
const RelaiExperience = lazy(() => import("@/components/home/RelaiExperience"));
const PropertyStatistics = lazy(() => import("@/components/home/PropertyStatistics"));
const TrustSection = lazy(() => import("@/components/home/TrustSection"));
const NriPropertySection = lazy(() => import("@/components/home/NriPropertySection"));
const ComparisonSection = lazy(() => import("@/components/home/ComparisonSection"));
const PropertyComparisonHub = lazy(() => import("@/components/home/PropertyComparisonHub"));
const BenefitsSection = lazy(() => import("@/components/home/BenefitsSection"));

export default function HomePage() {
  // Ref for the top of the page
  const topRef = useRef<HTMLDivElement>(null);

  // Scroll to top when the component mounts
  useEffect(() => {
    if (topRef.current) {
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <>
      <Helmet>
        <title>Relai | Buy RERA Verified Properties in Hyderabad | Expert Guidance</title>
        <meta
          name="description"
          content="Discover smarter real estate with Relai. Buy RERA verified properties in Hyderabad with expert guidance, loan assistance, and legal checks all in one place."
        />
        <link rel="canonical" href="https://www.relai.world/" />
        <link rel="preload" as="image" href="/right-home-journey-cover.png" />

        {/* 1. Organization Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": "Relai World Private Limited",
            "alternateName": "Relai",
            "url": "https://www.relai.world/",
            "logo": "https://www.relai.world/relai-logo-new.png",
            "contactPoint": {
              "@type": "ContactPoint",
              "telephone": "+918881088890",
              "contactType": "customer support",
              "areaServed": "IN",
              "availableLanguage": "en"
            },
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Hitech City",
              "addressLocality": "Hyderabad",
              "addressRegion": "Telangana",
              "postalCode": "500081",
              "addressCountry": "IN"
            },
            "sameAs": [
              "https://www.facebook.com/people/Relai/61575099697345/",
              "https://www.instagram.com/relai.world/",
              "https://in.linkedin.com/company/relaiworld",
              "https://x.com/relaiworld",
              "https://maps.app.goo.gl/relaiworld"
            ]
          })}
        </script>

        {/* 2. LocalBusiness / RealEstateAgent Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "RealEstateAgent",
            "name": "Relai",
            "image": "https://www.relai.world/relai-logo-new.png",
            "@id": "https://www.relai.world/#organization",
            "url": "https://www.relai.world/",
            "telephone": "+91 88810 88890",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Hitech City",
              "addressLocality": "Hyderabad",
              "addressRegion": "Telangana",
              "postalCode": "500081",
              "addressCountry": "IN"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": 17.4483,
              "longitude": 78.3915
            },
            "openingHoursSpecification": {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday"
              ],
              "opens": "09:00",
              "closes": "20:00"
            },
            "areaServed": {
              "@type": "City",
              "name": "Hyderabad"
            }
          })}
        </script>

        {/* 3. WebSite / SearchAction Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org/",
            "@type": "WebSite",
            "name": "Relai",
            "url": "https://www.relai.world/",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://www.relai.world/properties-hyderabad?q={search_term_string}",
              "query-input": "required name=search_term_string"
            }
          })}
        </script>

        {/* 4. FAQ Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What is Relai?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Relai is a data-driven real estate advisory platform based in Hyderabad. We help buyers discover the best RERA-approved residential projects through a mix of AI technology and human expertise."
                }
              },
              {
                "@type": "Question",
                "name": "How is Relai different from other property platforms?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Unlike listing sites, Relai is unbiased—we don't show hundreds of random properties. We match you with projects that fit your preferences using AI and expert advice."
                }
              },
              {
                "@type": "Question",
                "name": "What are the buyer benefits if I book through Relai?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Benefits include price match guarantee, loan approval assistance, free move-in assistance, and liquidation assistance."
                }
              }
            ]
          })}
        </script>
      </Helmet>
      <div ref={topRef} /> {/* Invisible element at the top */}
      <HeroSection />

      {/* Quick Services Strip — L7: internal links to key service pages */}
      <nav aria-label="Relai Services" className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-4">
          <ul className="flex flex-wrap items-center justify-center gap-1 py-3">
            {[
              { label: "Browse Properties", href: "/properties-hyderabad" },
              { label: "NRI Services", href: "/nri-services" },
              { label: "Second Opinion", href: "/second-opinion" },
              { label: "Expert Session", href: "/expert-session" },
              { label: "EMI Calculator", href: "/emi-calculator" },
              { label: "Blog", href: "/blog" },
              { label: "About Us", href: "/about-us" },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href}>
                  <a className="inline-block px-4 py-1.5 rounded-full text-sm font-semibold text-gray-600 hover:text-[#3350a3] hover:bg-[#3350a3]/8 transition-colors">
                    {item.label}
                  </a>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Below-the-fold sections are lazy-loaded to keep initial JS small */}
      <Suspense fallback={null}>
        <RelaiExperience />
      </Suspense>
      <Suspense fallback={null}>
        <PropertyStatistics />
      </Suspense>
      <Suspense fallback={null}>
        <PropertyComparisonHub />
      </Suspense>
      <Suspense fallback={null}>
        <ComparisonSection />
      </Suspense>
      <Suspense fallback={null}>
        <TrustSection />
      </Suspense>
      <Suspense fallback={null}>
        <NriPropertySection />
      </Suspense>
      <Suspense fallback={null}>
        <BenefitsSection />
      </Suspense>
    </>
  );
}
