import { motion } from "framer-motion";
import { Link, useParams, useLocation } from "wouter";
import { useEffect } from "react";
import { Helmet } from "react-helmet";
import {
  Check,
  ArrowRight,
  Globe,
  Landmark,
  Banknote,
  Shield,
  CalendarClock,
  FileText,
  Info,
  Phone,
  ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Container from "@/components/ui/container";
import WhatsAppButton from "@/components/layout/WhatsAppButton";

interface TabDetail {
  title: string;
  seoTitle: string;
  seoDesc: string;
  icon: any;
  intro: string;
  checklist: string[];
  faqs: { q: string; a: string }[];
}

const TAB_DATA: Record<string, TabDetail> = {
  "tenant-management": {
    title: "Tenant & Property Management",
    seoTitle: "NRI Property & Tenant Management Services Hyderabad | Relai",
    seoDesc: "Professional property management for NRIs in Hyderabad. Relai handles tenant background verification, rent collection, property maintenance, and physical inspections.",
    icon: Shield,
    intro: "Managing a property from abroad is challenging. Our dedicated property management team becomes your local custodian in Hyderabad, handling everything from tenant verification to regular maintenance and compliance checks.",
    checklist: [
      "Rigorous tenant background checks and document verification.",
      "Drafting and execution of legal rental agreements.",
      "Monthly rent collection and transfer to NRO/NRE accounts.",
      "Bi-annual physical inspections with detailed video/photo reports.",
      "Handling plumbing, electrical, painting, and general maintenance."
    ],
    faqs: [
      { q: "How do you select tenants?", a: "We advertise on premium portals, filter applicants by employment profiles, and perform background verification on selected tenants." },
      { q: "Who pays for property repairs?", a: "Minor repairs can be paid from a security deposit/maintenance fund. Major repairs are quoted to you first and executed upon your approval." }
    ]
  },
  "repatriation": {
    title: "Repatriation of Funds",
    seoTitle: "Repatriation of Sale Proceeds and Rental Income for NRIs | Relai",
    seoDesc: "Guide on repatriation of funds (rental income & sale proceeds) from India. Relai assists with FEMA compliance, Form 15CA/15CB preparation, and bank transfers.",
    icon: Banknote,
    intro: "Transferring rental income or property sale proceeds out of India requires compliance with FEMA regulations. We help you navigate the documentation, bank requirements, and tax forms required to repatriate funds safely.",
    checklist: [
      "Assistance with Form 15CA and Form 15CB tax clearances.",
      "Guidance on NRE/NRO repatriation limits (up to $1 million USD/year).",
      "Coordination with authorized dealer banks for outward remittance.",
      "Documenting source of funds (rental agreements, sale deeds).",
      "Tax withholding (TDS) optimization on capital gains."
    ],
    faqs: [
      { q: "Can I repatriate money from a property sale?", a: "Yes, you can repatriate the sale proceeds of up to two residential properties. You must show the purchase was funded from NRE/FCNR accounts or housing loans." },
      { q: "How long does the repatriation process take?", a: "Typically 7-14 business days once Form 15CA/CB is generated and submitted to your bank." }
    ]
  },
  "legal-compliance": {
    title: "Legal & FEMA Compliance",
    seoTitle: "NRI Real Estate Legal Compliance & FEMA Regulations | Relai",
    seoDesc: "Ensure legal safety for your property investments in India. Relai provides title verification, FEMA guidance, RERA validation, and contract review services.",
    icon: Landmark,
    intro: "Indian real estate transactions by non-residents must comply with RERA regulations and the Foreign Exchange Management Act (FEMA). Our legal experts review documents and verify titles to protect your hard-earned capital.",
    checklist: [
      "30-year title search and chain deed verification.",
      "Verification of RERA registration and building approval permits.",
      "FEMA compliance checks on capital inflows and transaction structures.",
      "Review of builder-buyer agreements before signing.",
      "Filing and clearing property tax records with local municipalities."
    ],
    faqs: [
      { q: "What property types can an NRI buy?", a: "NRIs can purchase residential and commercial properties. Agricultural land, plantation properties, and farmhouses cannot be purchased." },
      { q: "Do I need RBI permission to buy a flat?", a: "No, general permission is granted by the RBI to NRIs to purchase residential/commercial property." }
    ]
  },
  "taxation": {
    title: "NRI Real Estate Taxation",
    seoTitle: "NRI Property Tax, TDS on Sale, and Rental Taxation in India | Relai",
    seoDesc: "Complete taxation guide for NRI property buyers and sellers. Learn about TDS rates, lower tax deduction certificates, capital gains tax, and double taxation treaty benefits.",
    icon: FileText,
    intro: "Taxes on Indian property differ for NRIs, particularly on TDS (Tax Deducted at Source) during a property sale. We provide clear, compliance-focused advice to help you minimize tax liabilities.",
    checklist: [
      "Taxation on rental income (deductions, NRO account declarations).",
      "Calculating Short-Term vs Long-Term Capital Gains.",
      "Assistance in filing for a Lower Tax Deduction Certificate (TDS reduction).",
      "Double Taxation Avoidance Agreement (DTAA) filings.",
      "Calculating indexation benefits on property acquisition costs."
    ],
    faqs: [
      { q: "What is the TDS rate when an NRI sells a property?", a: "The buyer must deduct TDS at 20% (+ surcharge/cess) on the total sale price, not just the capital gains. Sellers should apply for a lower tax certificate to reduce this." },
      { q: "Is rental income earned in India taxable?", a: "Yes, rental income is taxable in India and is subject to standard deductions of 30% for repairs, plus municipal tax deductions." }
    ]
  },
  "poa-setup": {
    title: "Power of Attorney (PoA)",
    seoTitle: "Power of Attorney (PoA) Guide for NRI Property Buyers | Relai",
    seoDesc: "How to execute a Power of Attorney (PoA) from abroad to buy or sell property in India. Relai provides drafting, embassy attestation, and local adjudication support.",
    icon: CalendarClock,
    intro: "If you cannot travel to India to register a property, you can nominate a trusted representative via a Power of Attorney. We guide you through drafting, consular attestation in your home country, and local registration.",
    checklist: [
      "Drafting Specific or General Power of Attorney formats.",
      "Guidance on consular / embassy attestation in your country of residence.",
      "Apostillation support for countries under the Hague Convention.",
      "Local registration and adjudication with sub-registrars in Hyderabad.",
      "Ensuring PoA clauses are restricted to prevent misuse."
    ],
    faqs: [
      { q: "Does the PoA holder need to be a relative?", a: "For specific real estate transactions (registration), it is highly recommended to nominate a close relative to minimize stamp duty and registration hurdles." },
      { q: "Can a PoA be revoked?", a: "Yes, you can revoke a Power of Attorney at any time by executing a cancellation deed and notifying the holder and local sub-registrar." }
    ]
  }
};

export default function NriPage() {
  const params = useParams<{ tab?: string }>();
  const [, setLocation] = useLocation();
  const currentTab = params.tab;

  // Sync scroll on tab changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentTab]);

  const activeTabInfo = currentTab ? TAB_DATA[currentTab] : null;

  // Title and Meta Configurations
  const pageTitle = activeTabInfo
    ? activeTabInfo.seoTitle
    : "NRI Real Estate Services in Hyderabad | Legal, Tax & Property Support – Relai";
  const metaDescription = activeTabInfo
    ? activeTabInfo.seoDesc
    : "Relai helps NRIs invest in RERA verified properties in Hyderabad with full support: documentation, legal checks, home loans, FEMA compliance, and resale assistance. Schedule a free NRI consultation today.";
  const canonicalUrl = activeTabInfo
    ? `https://www.relai.world/nri-services/${currentTab}`
    : "https://www.relai.world/nri-services";

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={metaDescription} />
      </Helmet>

      <div className="pt-24 pb-20 bg-slate-50/50 min-h-screen">
        <Container>
          {/* Sub-page Specific Navigation Back Header */}
          {activeTabInfo && (
            <div className="mb-8">
              <Link href="/nri-services">
                <a className="inline-flex items-center gap-2 text-sm font-bold text-[#3350a3] hover:text-[#284080] transition-colors">
                  <ArrowLeft className="h-4 w-4" />
                  Back to NRI Hub
                </a>
              </Link>
            </div>
          )}

          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-16 text-center"
          >
            <div className="mb-6 flex justify-center">
              <div className="rounded-full bg-[#3350a3]/10 p-5">
                <Globe className="h-12 w-12 text-[#3350a3]" />
              </div>
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-gray-900 mb-6 tracking-tight">
              {activeTabInfo ? activeTabInfo.title : "NRI Property Services in Hyderabad"}
            </h1>
            <p className="text-gray-500 max-w-3xl mx-auto mb-8 text-base md:text-lg leading-relaxed">
              {activeTabInfo 
                ? activeTabInfo.intro 
                : "Expert end-to-end property solutions tailored for Non-Resident Indians. We handle everything from property selection to legal documentation, maintenance, and rental management."}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/contact-us">
                <Button size="lg" className="bg-[#3350a3] hover:bg-[#284080] w-full sm:w-auto rounded-xl">
                  Schedule a Consultation
                </Button>
              </Link>
              <WhatsAppButton fixed={false} size="lg" className="w-full sm:w-auto">
                Chat on WhatsApp
              </WhatsAppButton>
            </div>
          </motion.div>

          {/* Render Tab Contents */}
          {activeTabInfo ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
              {/* Checklist */}
              <div className="lg:col-span-7 bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
                <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                  <Check className="h-6 w-6 text-green-500" />
                  Service Checklist
                </h2>
                <ul className="space-y-4">
                  {activeTabInfo.checklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="h-6 w-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                        {idx + 1}
                      </div>
                      <span className="text-gray-600 text-sm md:text-base leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Sidebar Tabs Navigation & FAQs */}
              <div className="lg:col-span-5 space-y-6">
                {/* Switcher Navigation */}
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
                    Other NRI Services
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(TAB_DATA).map(([slug, detail]) => {
                      if (slug === currentTab) return null;
                      return (
                        <Link key={slug} href={`/nri-services/${slug}`}>
                          <a className="flex justify-between items-center p-3 hover:bg-[#3350a3]/5 rounded-xl border border-transparent hover:border-blue-100 transition-all text-sm font-bold text-gray-700">
                            {detail.title}
                            <ArrowRight className="h-4 w-4 text-[#3350a3]" />
                          </a>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Sub-FAQs */}
                {activeTabInfo.faqs.length > 0 && (
                  <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <Info className="h-5 w-5 text-[#3350a3]" />
                      Quick Q&A
                    </h3>
                    <div className="space-y-4">
                      {activeTabInfo.faqs.map((faq, i) => (
                        <div key={i} className="border-b border-gray-50 pb-3 last:border-b-0 last:pb-0">
                          <h4 className="font-bold text-sm text-gray-800 mb-1">{faq.q}</h4>
                          <p className="text-xs text-gray-500 leading-relaxed">{faq.a}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* General NRI Hub Grid Cards */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mb-20"
            >
              <h2 className="text-2xl md:text-3xl font-extrabold text-center mb-10 text-gray-900 tracking-tight">
                Our Specialized NRI Modules
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { slug: "legal-compliance", title: "Legal & FEMA Compliance", desc: "Title clearance search, FEMA compliance guidelines, and RERA approval check-deeds before buying.", icon: Landmark },
                  { slug: "taxation", title: "Taxation & TDS Advisory", desc: "Form 15CA/CB documentation support, capital gains indices, and Lower Tax Certificate applications.", icon: FileText },
                  { slug: "poa-setup", title: "Power of Attorney (PoA)", desc: "Drafting Specific Power of Attorney templates, embassy attestation checklists, and registration in Hyderabad.", icon: CalendarClock }
                ].map((service, i) => {
                  const Icon = service.icon;
                  return (
                    <motion.div
                      key={service.slug}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.5, delay: i * 0.1 }}
                      className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow group h-full"
                    >
                      <div>
                        <div className="bg-[#3350a3] rounded-full w-12 h-12 flex items-center justify-center mb-4 text-white shadow-lg shadow-blue-900/10">
                          <Icon className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-3">{service.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed mb-6">{service.desc}</p>
                      </div>
                      <Link href={`/nri-services/${service.slug}`}>
                        <Button variant="outline" className="w-full justify-between hover:bg-[#3350a3] hover:text-white rounded-xl border-blue-100 text-[#3350a3] font-bold">
                          Explore Module
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
                {[
                  { slug: "tenant-management", title: "Tenant & Property Custodian", desc: "Full physical checkups, background-verified tenant match cycles, monthly rent remittance, and maintenance management.", icon: Shield },
                  { slug: "repatriation", title: "Repatriation of Income", desc: "Repatriation of rental receipts and resale proceed payouts via authorized dealer banks under FEMA guidelines.", icon: Banknote }
                ].map((service, i) => {
                  const Icon = service.icon;
                  return (
                    <motion.div
                      key={service.slug}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.5, delay: 0.3 + (i * 0.1) }}
                      className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow group h-full"
                    >
                      <div>
                        <div className="bg-[#3350a3] rounded-full w-12 h-12 flex items-center justify-center mb-4 text-white shadow-lg shadow-blue-900/10">
                          <Icon className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-3">{service.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed mb-6">{service.desc}</p>
                      </div>
                      <Link href={`/nri-services/${service.slug}`}>
                        <Button variant="outline" className="w-full justify-between hover:bg-[#3350a3] hover:text-white rounded-xl border-blue-100 text-[#3350a3] font-bold">
                          Explore Module
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Process Section */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mb-20"
          >
            <h2 className="text-2xl md:text-3xl font-extrabold text-center mb-10 tracking-tight text-gray-900">
              Our NRI Service Process
            </h2>

            <div className="relative">
              {/* Connection Line */}
              <div className="absolute left-[21px] md:left-1/2 top-10 bottom-10 w-0.5 bg-[#3350a3]/20 hidden md:block" />

              {/* Steps */}
              <div className="space-y-12 relative">
                {[
                  { step: 1, title: "Initial Consultation", desc: "Schedule a virtual consultation to discuss your property requirements, investment goals, budget, and timeline. Our NRI specialists will guide you through the entire process." },
                  { step: 2, title: "Property Shortlisting", desc: "Based on your requirements, we shortlist properties that match your criteria. We conduct virtual property tours and provide detailed analysis reports of each property." },
                  { step: 3, title: "Legal Due Diligence", desc: "Our legal team verifies all property documents, ensures FEMA compliance, and handles all legal paperwork. We also assist with Power of Attorney if required." },
                  { step: 4, title: "Purchase & Registration", desc: "We handle negotiations, payment facilitation, and complete the registration process. Our team ensures all documentation is properly executed even in your absence." },
                  { step: 5, title: "Ongoing Management", desc: "After purchase, we provide comprehensive property management services including maintenance, tenant management, and regular updates on your investment." }
                ].map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className={`flex flex-col md:flex-row gap-6 md:gap-10 items-start relative ${idx % 2 === 0 ? "" : "md:flex-row-reverse"}`}
                  >
                    <div className="flex-shrink-0 z-10 flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-[#3350a3] text-white flex items-center justify-center font-bold text-sm shadow-md border-4 border-slate-50">
                        {item.step}
                      </div>
                    </div>
                    <div className="flex-grow bg-white p-6 rounded-2xl shadow-sm border border-gray-100 ml-6 md:ml-0 md:w-1/2">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">{item.title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                    </div>
                    <div className="hidden md:block w-1/2" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* General FAQs Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="mb-16"
          >
            <h2 className="text-2xl md:text-3xl font-extrabold text-center mb-10 tracking-tight text-gray-900">
              General NRI FAQs
            </h2>

            <div className="max-w-3xl mx-auto bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <Accordion type="single" collapsible className="space-y-4">
                <AccordionItem
                  value="item-1"
                  className="border rounded-2xl overflow-hidden border-gray-100 bg-slate-50/20"
                >
                  <AccordionTrigger className="px-5 py-4 hover:no-underline font-bold text-sm text-gray-800">
                    <div className="flex items-center text-left">
                      <Info className="h-5 w-5 text-[#3350a3] mr-3 shrink-0" />
                      <span>Can NRIs buy property in India?</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-4 pt-0 text-sm text-gray-500 leading-relaxed">
                    Yes, NRIs can purchase residential or commercial properties in
                    India. However, they cannot purchase agricultural land,
                    plantation properties, or farmhouses. All transactions must
                    comply with FEMA (Foreign Exchange Management Act)
                    regulations.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="item-2"
                  className="border rounded-2xl overflow-hidden border-gray-100 bg-slate-50/20"
                >
                  <AccordionTrigger className="px-5 py-4 hover:no-underline font-bold text-sm text-gray-800">
                    <div className="flex items-center text-left">
                      <Info className="h-5 w-5 text-[#3350a3] mr-3 shrink-0" />
                      <span>What documents do NRIs need to buy property?</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-4 pt-0 text-sm text-gray-500 leading-relaxed">
                    NRIs need a valid passport, PAN card, visa or resident permit,
                    NRE/NRO account details, and passport-sized photographs.
                    Additional documents like Power of Attorney may be required if
                    the NRI cannot be present during the transaction process.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="item-3"
                  className="border rounded-2xl overflow-hidden border-gray-100 bg-slate-50/20"
                >
                  <AccordionTrigger className="px-5 py-4 hover:no-underline font-bold text-sm text-gray-800">
                    <div className="flex items-center text-left">
                      <Info className="h-5 w-5 text-[#3350a3] mr-3 shrink-0" />
                      <span>Can NRIs get home loans in India?</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-4 pt-0 text-sm text-gray-500 leading-relaxed">
                    Yes, NRIs can avail home loans from Indian banks and financial
                    institutions. The loan amount is generally up to 80% of the
                    property value. NRIs need to provide income proof, bank
                    statements, and tax returns along with standard property
                    documents.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </motion.div>

          {/* CTA Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="rounded-3xl bg-gradient-to-r from-[#3350a3] to-[#3672ff] p-8 md:p-12 text-white shadow-xl"
          >
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-2xl md:text-4xl font-extrabold mb-4 tracking-tight">
                Ready to Invest in Indian Real Estate?
              </h2>
              <p className="mb-8 text-white/80 leading-relaxed text-sm md:text-base">
                Our NRI property specialists are here to guide you every step of
                the way. Schedule a consultation today to discuss your investment
                goals and explore premium property options.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/contact-us">
                  <Button className="bg-white text-[#3350a3] hover:bg-slate-100 font-extrabold px-8 py-6 rounded-2xl shadow-lg w-full sm:w-auto">
                    <Phone className="mr-2 h-4 w-4" />
                    Schedule a Free Consultation
                  </Button>
                </Link>
                <WhatsAppButton
                  fixed={false}
                  className="text-white border-white bg-transparent hover:bg-white/20 w-full sm:w-auto font-bold px-8 py-6 rounded-2xl"
                >
                  Contact on WhatsApp
                </WhatsAppButton>
              </div>
            </div>
          </motion.div>
        </Container>
      </div>
    </>
  );
}
