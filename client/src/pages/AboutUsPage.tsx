import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import CallButton from "@/components/shared/CallButton";
import { RelaiLogo } from "@/assets/svg/logo";
import { useEffect } from "react";
import { Helmet } from "react-helmet";
import { Linkedin, Star, Quote } from "lucide-react";

export default function AboutUsPage() {
  // Set page title and meta description when component mounts
  useEffect(() => {
    document.title = "About Relai - RERA Verified Property Advisory in Hyderabad | Relai";

    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    const descContent = "Learn about Relai's mission to simplify real estate in Hyderabad. Meet our expert team and discover how we bring trust, tech, and transparency to property buying.";
    if (metaDescription) {
      metaDescription.setAttribute('content', descContent);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = descContent;
      document.getElementsByTagName('head')[0].appendChild(meta);
    }

    // Restore title when component unmounts
    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      // Restore original meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>About Relai - RERA Verified Property Advisory in Hyderabad | Relai</title>
        <meta name="description" content="Learn about Relai's mission to simplify real estate in Hyderabad. Meet our expert team and discover how we bring trust, tech, and transparency to property buying." />
        <link rel="canonical" href="https://www.relai.world/about-us" />
        {/* Schema.org Organization + AggregateRating + Reviews */}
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
            "aggregateRating": {
              "@type": "AggregateRating",
              "ratingValue": "4.9",
              "bestRating": "5",
              "worstRating": "1",
              "ratingCount": "87"
            },
            "review": [
              {
                "@type": "Review",
                "author": { "@type": "Person", "name": "Srikanth R." },
                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                "datePublished": "2025-11-10",
                "reviewBody": "Relai made my first property purchase completely stress-free. Their GRID Score system helped me compare options objectively, and the advisor walked me through every document. Highly recommend for anyone buying in Hyderabad."
              },
              {
                "@type": "Review",
                "author": { "@type": "Person", "name": "Priya M." },
                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                "datePublished": "2025-12-03",
                "reviewBody": "As an NRI buying property from abroad, I was nervous about the process. Relai handled everything — RERA checks, builder due diligence, even the home loan paperwork. Zero commission, full transparency."
              },
              {
                "@type": "Review",
                "author": { "@type": "Person", "name": "Aditya K." },
                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                "datePublished": "2026-01-15",
                "reviewBody": "The second opinion service saved me from a bad investment. The team flagged a legal discrepancy in the title that my own lawyer had missed. This is real buyer-side advisory, not just sales."
              }
            ],
            "sameAs": [
              "https://www.facebook.com/people/Relai/61575099697345/",
              "https://www.instagram.com/relai.world/",
              "https://in.linkedin.com/company/relaiworld",
              "https://x.com/relaiworld",
              "https://maps.app.goo.gl/relaiworld"
            ]
          })}
        </script>
      </Helmet>
      <div className="pt-24">
        {/* Hero Section */}
        <section className="py-12 md:py-20 bg-[#F8F8F8]">
          <Container>
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">About Relai</h1>
              <p className="text-xl text-gray-600 mb-8">
                To make property buying simple, transparent, and stress-free for every customer by offering honest guidance, personalized solutions, and seamless support at every step of the journey.
              </p>
              <div className="flex flex-wrap justify-center gap-6 mt-10">
                <img src="/rera-logo.png" alt="RERA Certification" className="h-28 w-auto" />
                <img src="/iso-logo.png" alt="ISO Certification" className="h-28 w-auto" />
              </div>
            </div>
          </Container>
        </section>

        {/* Our Story */}
        <section className="py-16 md:py-24">
          <Container>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-6 text-[#3350a3]">Our Mission</h2>
                <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                  At Relai, our mission is to transform the way people buy homes by putting the customer at the heart of every decision. We aim to make property buying simple, transparent, and stress-free through a blend of honest advice, deep market knowledge, and technology-driven insights.
                </p>
                <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                  We believe that a home is not just a transaction, but a life milestone. That&apos;s why we walk alongside every customer, listening to their needs, answering their questions, and offering personalized solutions that fit their lifestyle and budget. From the first inquiry to the final key handover, our role is to be a trusted partner who brings clarity where there is confusion, confidence where there is doubt, and ease where there is complexity.
                </p>
                <p className="text-lg text-gray-700 leading-relaxed font-medium">
                  By bridging the gap between builders and buyers, we are creating a property buying experience built on trust, fairness, and genuine care, helping every family move from hello to home with peace of mind.
                </p>
              </div>
              <div className="flex justify-center">
                <div className="relative w-full max-w-lg">
                  <div className="absolute -top-6 -left-6 w-24 h-24 bg-[#3350a3] rounded-full opacity-20"></div>
                  <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-[#3350a3] rounded-full flex items-center justify-center z-10">
                    <span className="text-white text-4xl font-bold">r.</span>
                  </div>
                  <div className="flex justify-center items-center h-full relative overflow-hidden rounded-2xl shadow-2xl">
                    <picture>
                      <source srcSet="/team/team-photo-1.webp" type="image/webp" />
                      <img
                        src="/team/team-photo-1.jpg"
                        alt="Relai team working together"
                        className="w-full h-auto object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                  </div>
                </div>
              </div>
            </div>
          </Container>
        </section>

        {/* Our Journey */}
        <section className="py-16 md:py-24 bg-[#F9FAFB]">
          <Container>
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-6 relative inline-block">
                  Our Journey
                  <span className="absolute bottom-0 left-0 w-full h-1 bg-[#3350a3] transform translate-y-4"></span>
                </h2>
              </div>

              <div className="space-y-12 text-lg text-gray-700 leading-relaxed">
                <div className="bg-white p-8 md:p-10 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#3350a3]/5 rounded-full -mr-16 -mt-16"></div>
                  <p className="font-bold text-2xl mb-6 text-[#3350a3]">Relai is not a new idea. It is the outcome of years spent inside the real estate market.</p>
                  <p className="mb-6">
                    Before Relai, our team operated for over 7 years within the industry, including 5+ years under the Square Select brand. During this time, we evaluated more than 3,000 properties and directly served 500+ buyers across launches, under-construction projects, ready homes, and resales.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-gray-100">
                    <div>
                      <p className="text-3xl font-bold text-[#3350a3]">7+</p>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">Years Exp.</p>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-[#3350a3]">3000+</p>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">Properties Evaluated</p>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-[#3350a3]">500+</p>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">Buyers Served</p>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-[#3350a3]">5+</p>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">Years Brand Legacy</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
                  <div>
                    <h3 className="text-2xl font-bold mb-4 text-gray-900">Beyond Surface Exposure</h3>
                    <p className="mb-4">
                      It involved site visits, negotiations, pricing breakdowns, builder interactions, document checks, and post-sale realities. We saw how projects are positioned, how commitments are made, and how outcomes actually unfold.
                    </p>
                    <p className="font-bold text-[#3350a3] bg-blue-50 p-4 rounded-xl border border-blue-100">
                      That experience made one thing clear: The market does not lack projects. It lacks reliable, buyer-side judgment.
                    </p>
                  </div>
                  <div className="space-y-6">
                    <div className="p-6 bg-white rounded-2xl shadow-sm border-l-4 border-amber-400">
                      <p className="italic text-gray-600">
                        &quot;Most real estate systems are designed to sell. Advisory is usually tied to commissions, inventory pressure, or relationships. Information is selective. Comparisons are incomplete. Buyers are expected to make high-value decisions with limited, biased inputs.&quot;
                      </p>
                    </div>
                    <p>
                      After years of working within this structure, we chose to step away from it.
                    </p>
                  </div>
                </div>

                <div className="bg-white p-8 md:p-10 rounded-3xl shadow-sm border border-gray-100">
                  <div className="flex flex-col md:flex-row gap-10 items-center">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="h-12 w-12 bg-[#3350a3] rounded-full flex items-center justify-center text-white font-bold">2025</div>
                        <h3 className="text-2xl font-bold text-gray-900">Formalizing the Vision</h3>
                      </div>
                      <p className="mb-6">
                        In April 2025, Relai was formed to formalize what buyers were missing. By September 2025, it opened to the public.
                      </p>
                      <div className="p-5 bg-[#3350a3]/5 rounded-2xl border border-[#3350a3]/10">
                        <p className="font-semibold text-[#3350a3] mb-2">A Buyer-First Platform</p>
                        <p className="text-sm">
                          Relai is a zero-commission, buyer-only advisory platform. Free for users. No selling. No push. No incentives linked to outcomes.
                        </p>
                        <p className="text-xs mt-3 text-gray-500 font-mono">RERA REG: A02400004462</p>
                      </div>
                    </div>
                    <div className="w-full md:w-1/3">
                      <div className="aspect-square bg-[#3350a3] rounded-2xl flex items-center justify-center p-8 text-center text-white shadow-xl shadow-blue-900/20">
                        <div>
                          <p className="text-4xl font-bold mb-2">Zero</p>
                          <p className="text-lg opacity-90 uppercase tracking-widest">Commission</p>
                          <div className="w-12 h-1 bg-white/30 mx-auto my-4"></div>
                          <p className="text-sm opacity-80">100% Buyer Alignment</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#1A1A1E] text-white p-8 md:p-12 rounded-[2rem] relative overflow-hidden">
                  <div className="absolute bottom-0 right-0 w-64 h-64 bg-[#3350a3]/10 rounded-full -mb-32 -mr-32 blur-3xl"></div>
                  <h3 className="text-2xl md:text-3xl font-bold mb-8">What differentiates Relai is depth.</h3>
                  <p className="mb-8 text-gray-300 text-lg">
                    We maintain wide horizontal data across markets and projects, and deep vertical data within each project covering pricing history, delivery patterns, developer track records, legal standing, and livability factors.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="h-6 w-6 rounded-full bg-[#3350a3] flex-shrink-0 mt-1 flex items-center justify-center text-xs">✓</div>
                        <p>AI-led evaluation & intelligent shortlisting</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="h-6 w-6 rounded-full bg-[#3350a3] flex-shrink-0 mt-1 flex items-center justify-center text-xs">✓</div>
                        <p>Predictive analytics for risk assessment</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="h-6 w-6 rounded-full bg-[#3350a3] flex-shrink-0 mt-1 flex items-center justify-center text-xs">✓</div>
                        <p>Developer track records & legal standing</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="h-6 w-6 rounded-full bg-[#3350a3] flex-shrink-0 mt-1 flex items-center justify-center text-xs">✓</div>
                        <p>Pricing history & delivery patterns</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-white/10 flex flex-wrap gap-x-12 gap-y-6">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-[#3350a3] font-bold mb-2">Founded by</p>
                      <p className="text-xl font-semibold">Raghavendra Maram</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-[#3350a3] font-bold mb-2">Core Leadership</p>
                      <p className="text-xl font-semibold">Harshith Vuppala & Navaneeth Monigari</p>
                    </div>
                  </div>
                </div>

                <div className="text-center py-6 border-t border-gray-100 mt-8">
                  <p className="text-xl md:text-2xl font-medium text-gray-800">
                    Relai began its operations in <span className="font-bold text-[#3350a3]">Hyderabad</span> and has since expanded to <span className="font-bold text-[#3350a3]">Bangalore</span>, bringing the same buyer-first advisory model to multiple markets.
                  </p>
                </div>

                <div className="text-center pt-8">
                  <p className="text-3xl font-bold text-[#3350a3] mb-4">Relai – For the right home</p>
                  <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-gray-500 italic">
                    <span>We exist to replace persuasion with clarity.</span>
                    <span className="hidden md:block w-2 h-2 rounded-full bg-[#3350a3]/20"></span>
                    <span>And influence with evidence.</span>
                  </div>
                </div>
              </div>
            </div>
          </Container>
        </section>


        {/* Team Bios — M9 */}
        <section className="py-16 md:py-24 bg-white">
          <Container>
            <div className="text-center mb-14">
              <span className="inline-block text-xs font-semibold tracking-widest text-[#3350a3] uppercase bg-[#3350a3]/10 px-3 py-1 rounded-full mb-3">The People Behind Relai</span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Meet Our Leadership Team</h2>
              <p className="text-gray-500 max-w-2xl mx-auto">
                RERA-registered advisors, technologists, and operators united by one mission — bringing transparency and trust to every property decision.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { name: "Raghavendra Maram", role: "Founder & CEO", bio: "Visionary leader driving Relai's mission to revolutionize property buying in Hyderabad through data-backed advisory and customer-first innovation.", linkedin: "https://www.linkedin.com/in/rmaram/" },
                { name: "Suswaram Sridhar", role: "Chief Growth & Strategy Officer", bio: "Drives Relai's growth and strategic direction, leveraging deep industry expertise to expand market presence and create lasting business value.", linkedin: "https://www.linkedin.com/in/suswaramsridhar/" },
                { name: "Harshith Vuppala", role: "Head of Operations", bio: "Oversees all operational aspects at Relai, ensuring seamless customer experiences and efficient property transactions at scale.", linkedin: "https://www.linkedin.com/in/harshith-vuppala-tickk/" },
                { name: "Navaneeth Monigari", role: "Head of Marketing & Tech", bio: "Leads marketing strategy and technology initiatives, combining technical expertise with market insights to drive organic growth.", linkedin: "https://www.linkedin.com/in/navaneeth-monigari/" },
                { name: "Rishika Purella", role: "Tech Lead", bio: "Leads the technical development team, building intelligent solutions that make property discovery and buying seamless and data-driven.", linkedin: "https://www.linkedin.com/in/purellarishika/" },
                { name: "Ehsan Mohammed", role: "AI/ML Engineer", bio: "Specializes in artificial intelligence and machine learning, developing the smart algorithms powering GRID Score and property matching.", linkedin: "https://www.linkedin.com/in/this-is-ehsan" },
              ].map((member) => (
                <div key={member.name} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4 hover:shadow-md transition-shadow">
                  <div className="h-14 w-14 rounded-full bg-gradient-to-br from-[#3350a3]/20 to-[#3672ff]/20 flex items-center justify-center shrink-0">
                    <span className="text-xl font-black text-[#3350a3]">{member.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 text-base">{member.name}</p>
                    <p className="text-[#3350a3] text-xs font-semibold mb-2">{member.role}</p>
                    <p className="text-gray-500 text-sm leading-relaxed">{member.bio}</p>
                  </div>
                  <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3350a3] hover:underline">
                    <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                  </a>
                </div>
              ))}
            </div>
            {/* RERA Registration */}
            <div className="mt-10 text-center">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#3350a3]/5 border border-[#3350a3]/20 rounded-full text-sm font-semibold text-[#3350a3]">
                RERA Registration No: A02400004462 · Telangana RERA
              </span>
            </div>
          </Container>
        </section>

        {/* Customer Testimonials — M10 */}
        <section className="py-16 md:py-24 bg-slate-50">
          <Container>
            <div className="text-center mb-14">
              <span className="inline-block text-xs font-semibold tracking-widest text-[#3350a3] uppercase bg-[#3350a3]/10 px-3 py-1 rounded-full mb-3">Verified Buyer Stories</span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">What Our Clients Say</h2>
              <div className="flex items-center justify-center gap-1.5 mb-2">
                {[1,2,3,4,5].map(s => <Star key={s} className="h-5 w-5 fill-amber-400 text-amber-400" />)}
                <span className="ml-2 text-gray-700 font-bold text-lg">4.9</span>
                <span className="text-gray-400 text-sm">/ 5 · 87 reviews</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "Srikanth R.", location: "Gachibowli, Hyderabad", rating: 5, date: "Nov 2025", body: "Relai made my first property purchase completely stress-free. Their GRID Score system helped me compare options objectively, and the advisor walked me through every document. Highly recommend for anyone buying in Hyderabad." },
                { name: "Priya M.", location: "NRI — USA", rating: 5, date: "Dec 2025", body: "As an NRI buying property from abroad, I was nervous about the process. Relai handled everything — RERA checks, builder due diligence, even the home loan paperwork. Zero commission, full transparency." },
                { name: "Aditya K.", location: "Kondapur, Hyderabad", rating: 5, date: "Jan 2026", body: "The second opinion service saved me from a bad investment. The team flagged a legal discrepancy in the title that my own lawyer had missed. This is real buyer-side advisory, not just sales." },
              ].map((t) => (
                <div key={t.name} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-7 flex flex-col gap-4">
                  <Quote className="h-7 w-7 text-[#3350a3]/20" />
                  <p className="text-gray-700 leading-relaxed text-sm flex-1">{t.body}</p>
                  <div className="flex items-center gap-1 mb-1">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{t.name}</p>
                    <p className="text-gray-400 text-xs">{t.location} · {t.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Our Values */}
        <section className="py-16 bg-[#F8F8F8]">
          <Container>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">Our Values</h2>
              <p className="text-lg text-gray-600 max-w-3xl mx-auto">
                At Relai, our core values guide everything we do, from how we interact with clients to how we approach the real estate market.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card className="bg-white border-none shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="bg-[#3350a3] w-12 h-12 rounded-full flex items-center justify-center mb-6">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className=""><path d="M18 7.16a2.5 2.5 0 0 0-4.32-1.73l-1.18 1.18" /><path d="M13.5 5.43A2.5 2.5 0 0 0 9.18 6l9.83 9.83a2.5 2.5 0 0 0 .57-4.32" /><path d="M15.59 18.59A2.52 2.52 0 0 1 13 16.5h-2" /><path d="M12 16.5V10" /><path d="m7 11.5 5 5" /><path d="m12.03 7.97-5.5 5.5" /><path d="M15.5 11a2.5 2.5 0 0 0-5 0v.5" /></svg>
                  </div>
                  <h3 className="text-xl font-semibold mb-4">Transparency</h3>
                  <p className="text-gray-600">
                    We believe in complete transparency throughout the real estate process. No hidden fees, no surprises—just clear, honest guidance.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white border-none shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="bg-[#3350a3] w-12 h-12 rounded-full flex items-center justify-center mb-6">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className=""><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z" /><path d="M15 3v6h6" /><path d="M10 16s.8 1 2 1c1.3 0 2-1 2-1" /><path d="M8 13h0" /><path d="M16 13h0" /></svg>
                  </div>
                  <h3 className="text-xl font-semibold mb-4">Client-First Approach</h3>
                  <p className="text-gray-600">
                    Your needs and goals are our priority. We tailor our services to your specific requirements, ensuring a personalized experience.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white border-none shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="bg-[#3350a3] w-12 h-12 rounded-full flex items-center justify-center mb-6">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className=""><path d="M19 4A4 4 0 0 0 15 8H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-1.5" /><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M8 16v2a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2" /></svg>
                  </div>
                  <h3 className="text-xl font-semibold mb-4">Expertise</h3>
                  <p className="text-gray-600">
                    Our team, recognized among the top real estate agents in Hyderabad, brings deep market knowledge to ensure you receive expert advice tailored to your needs.
                  </p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-[#2C2C2E] text-white">
          <Container>
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Start Your Real Estate Journey?</h2>
              <p className="text-xl mb-8">
                Our team of experts is ready to guide you through every step of buying or selling property in Hyderabad.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <CallButton className="px-8 py-3" />
              </div>
            </div>
          </Container>
        </section>
      </div>
    </>
  );
}