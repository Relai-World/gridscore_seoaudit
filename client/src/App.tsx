import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "./components/ui/toaster";
import { useEffect, lazy, Suspense } from "react";
import NotFound from "@/pages/not-found";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollToTop from "@/components/layout/ScrollToTop";

// Dynamic page imports (code splitting)
const HomePage = lazy(() => import("@/pages/HomePage"));
const AboutUsPage = lazy(() => import("@/pages/AboutUsPage"));
const TeamsPage = lazy(() => import("@/pages/TeamsPage"));
const CareersPage = lazy(() => import("@/pages/CareersPage"));
const PropertyFormPage = lazy(() => import("@/pages/PropertyFormPage"));
const PropertyWizardPage = lazy(() => import("@/pages/PropertyWizardPage"));
const PropertyDetailPageSEO = lazy(() => import("@/pages/PropertyDetailPageSEO"));
const PropertyDebugPage = lazy(() => import("@/pages/PropertyDebugPage"));
const GroupBuyingPage = lazy(() => import("@/pages/GroupBuyingPage"));
const ContactUsPage = lazy(() => import("@/pages/ContactUsPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const FaqPage = lazy(() => import("@/pages/FaqPage"));
const AIChatbotPage = lazy(() => import("@/pages/AIChatbotPage"));
const WebBotPageNew = lazy(() => import("@/pages/WebBotPageNew"));
const WebBotPageFixed = lazy(() => import("@/pages/WebBotPageFixed"));
const BenefitsPage = lazy(() => import("@/pages/BenefitsPage"));

// Property Pages
const ResidentialPage = lazy(() => import("@/pages/properties/ResidentialPage"));
const CommercialPage = lazy(() => import("@/pages/properties/CommercialPage"));
const PlotsPage = lazy(() => import("@/pages/properties/PlotsPage"));
const AllPropertiesPage = lazy(() => import("@/pages/AllPropertiesPage"));

// NRI Page
const NriPage = lazy(() => import("@/pages/NriPage"));

// Second Opinion Page
const SecondOpinionPage = lazy(() => import("@/pages/SecondOpinionPage"));

// Expert Property Guidance Page
const ExpertPropertyGuidancePage = lazy(() => import("@/pages/ExpertPropertyGuidancePage"));

// Expert Session Page
const ExpertSessionPage = lazy(() => import("@/pages/ExpertSessionPage"));

// Tools Pages
const LoanCalculatorPage = lazy(() => import("@/pages/tools/LoanCalculatorPage"));
const EMICalculatorPage = lazy(() => import("@/pages/tools/EMICalculatorPage"));
const AreaConverterPage = lazy(() => import("@/pages/tools/AreaConverterPage"));

// Test Pages
const FaviconTestPage = lazy(() => import("@/pages/FaviconTestPage"));
const PropertyImageTestPage = lazy(() => import("@/pages/PropertyImageTestPage"));
const DatabaseInspectionPage = lazy(() => import("@/pages/DatabaseInspectionPage"));

// GRID Score Page
const GridScoreExplainedPage = lazy(() => import("@/pages/GridScoreExplainedPage"));
const GridScoreBreakdownPDF = lazy(() => import("@/pages/GridScoreBreakdownPDF"));

// Property Comparison Page
const PropertyComparisonPage = lazy(() => import("@/pages/PropertyComparisonTable"));
const PropertyComparisonSimple = lazy(() => import("@/pages/PropertyComparisonSimple"));

// Blog Pages
const BlogPage = lazy(() => import("@/pages/BlogPage"));
const BlogPostPage = lazy(() => import("@/pages/BlogPostPage"));
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage"));
const AdminBlogPage = lazy(() => import("@/pages/admin/AdminBlogPage"));
const ZohoTokenManager = lazy(() => import("@/pages/admin/ZohoTokenManager"));

// Guide Pages
const GuidesPage = lazy(() => import("@/pages/GuidesPage"));
const RealEstateBasics101Page = lazy(() => import("@/pages/guides/RealEstateBasics101Page"));
const PropertyBuyingChecklistPage = lazy(() => import("@/pages/guides/PropertyBuyingChecklistPage"));

// Agent Pages
const AgentLoginPage = lazy(() => import("@/pages/AgentLoginPage"));
const AgentWizardPage = lazy(() => import("@/pages/AgentWizardPage"));
const PropertyResultsPage = lazy(() => import("@/pages/PropertyResultsPage"));

// Thank You Pages
const ThankYouExpertSessionPage = lazy(() => import("@/pages/ThankYouExpertSessionPage"));
const ThankYouPropertyInquiryPage = lazy(() => import("@/pages/ThankYouPropertyInquiryPage"));
const ThankYouSecondOpinionPage = lazy(() => import("@/pages/ThankYouSecondOpinionPage"));
const ThankYouPdfDownloadPage = lazy(() => import("@/pages/ThankYouPdfDownloadPage"));
const ThankYouScheduleVisitPage = lazy(() => import("@/pages/ThankYouScheduleVisitPage"));
const ThankYouPropertyWizardPage = lazy(() => import("@/pages/ThankYouPropertyWizardPage"));
const ThankYouAgentWizardPage = lazy(() => import("@/pages/ThankYouAgentWizardPage"));
const ThankYouAdvisoryProcessPage = lazy(() => import("@/pages/ThankYouAdvisoryProcessPage"));
const ThankYouExpertSession = lazy(() => import("@/pages/ThankYouExpertSession"));

// Webinar Page
const WebinarPage = lazy(() => import("@/pages/WebinarPage"));
const FreeWebinarPage = lazy(() => import("@/pages/FreeWebinarPage"));

import { PropertyComparisonProvider } from "@/context/PropertyComparisonContext";

// Payment Pages
const PaymentSuccessPage = lazy(() => import("@/pages/PaymentSuccessPage"));
const PaymentFailurePage = lazy(() => import("@/pages/PaymentFailurePage"));

// Community Insights
const TellapurReportPage = lazy(() => import("@/pages/localityinsights/TellapurReportPage"));

// SEO Landing Pages (area × config × budget)
const SeoLandingPage = lazy(() => import("@/pages/SeoLandingPage"));

// Woxsen Landing Page (hidden, accessible at /woxsen)
const WoxsenPage = lazy(() => import("@/pages/WoxsenPage"));

// Locality Detail Page (M5)
const LocalityDetailPage = lazy(() => import("@/pages/LocalityDetailPage"));

// Blog Author Page (M8)
const BlogAuthorPage = lazy(() => import("@/pages/BlogAuthorPage"));

const PropertyRateAnalyzerPage = () => (
  <div className="pt-24 pb-20 text-center">
    <h1 className="text-3xl font-bold mb-4">Property Rate Analyzer</h1>
    <p className="text-gray-600">Coming soon! This tool will help you analyze property rates in different areas.</p>
  </div>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/about-us" component={AboutUsPage} />
      <Route path="/teams" component={TeamsPage} />
      <Route path="/careers" component={CareersPage} />
      <Route path="/property-form" component={PropertyFormPage} />
      <Route path="/property-wizard" component={PropertyWizardPage} />
      {/* SEO-friendly property URL: /properties/{location}/{slug}/{id} */}
      <Route path="/properties/hyderabad/:slug/:id" component={PropertyDetailPageSEO} />
      {/* Legacy property URLs - redirect to SEO-friendly URL */}
      <Route path="/property/hyderabad/:slug/:id" component={PropertyDetailPageSEO} />
      <Route path="/property/:id" component={PropertyDetailPageSEO} />
      <Route path="/property-debug/:id" component={PropertyDebugPage} />

      {/* Property Pages */}
      <Route path="/properties" component={AllPropertiesPage} />
      <Route path="/properties-hyderabad" component={AllPropertiesPage} />
      <Route path="/all-properties" component={AllPropertiesPage} />
      <Route path="/properties/all" component={AllPropertiesPage} />
      <Route path="/properties/residential-properties" component={ResidentialPage} />
      <Route path="/properties/commercial-properties" component={CommercialPage} />
      <Route path="/properties/plots" component={PlotsPage} />

      {/* New Property Filter Routes */}
      <Route path="/new-launch-properties-hyderabad" component={AllPropertiesPage} />
      <Route path="/ready-to-move-properties-hyderabad" component={AllPropertiesPage} />
      <Route path="/pet-friendly-properties-hyderabad" component={AllPropertiesPage} />

      {/* NRI Page */}
      <Route path="/nri-services/:tab?" component={NriPage} />

      {/* Second Opinion Page */}
      <Route path="/second-opinion-services" component={SecondOpinionPage} />

      {/* Expert Property Guidance Page */}
      <Route path="/expert-property-guidance" component={ExpertPropertyGuidancePage} />

      {/* Expert Session Page */}
      <Route path="/expert_session" component={ExpertSessionPage} />

      {/* Group Buying Page */}
      <Route path="/group-buying" component={GroupBuyingPage} />

      {/* Contact Us Page */}
      <Route path="/contact-us" component={ContactUsPage} />

      {/* Tools Pages */}
      <Route path="/tools/loan-calculator" component={LoanCalculatorPage} />
      <Route path="/tools/emi-calculator" component={EMICalculatorPage} />
      <Route path="/tools/comparison-tool" component={PropertyComparisonPage} />
      <Route path="/tools/area-converter" component={AreaConverterPage} />
      <Route path="/tools/rate-analyzer" component={PropertyRateAnalyzerPage} />

      {/* Property Comparison Page */}
      <Route path="/compare" component={PropertyComparisonPage} />
      <Route path="/compare-properties" component={PropertyComparisonPage} />
      <Route path="/compare-simple" component={PropertyComparisonSimple} />

      {/* AI Assistant Page */}
      <Route path="/ai-assistant" component={AIChatbotPage} />

      {/* Web Bot Pages */}
      <Route path="/web-bot" component={WebBotPageFixed} />
      <Route path="/chat-bot" component={WebBotPageNew} />

      {/* Benefits Page */}
      <Route path="/benefits" component={BenefitsPage} />

      {/* Webinar Page */}
      <Route path="/webinar" component={FreeWebinarPage} />
      <Route path="/paid-webinar" component={WebinarPage} />

      {/* Payment Pages */}
      <Route path="/payment/success" component={PaymentSuccessPage} />
      <Route path="/payment/failure" component={PaymentFailurePage} />
      <Route path="/home-buying-webinar" component={FreeWebinarPage} />

      {/* PayU Redirect Handler - catches malformed PayU URLs */}
      <Route path="/:payuSession/_payment">
        {(params) => {
          // Redirect to payment failure with session info
          window.location.href = `/payment/failure?error=payu_redirect&session=${params.payuSession}`;
          return <div>Redirecting...</div>;
        }}
      </Route>

      {/* Blog Pages */}
      <Route path="/blog" component={BlogPage} />
      <Route path="/blog/author/:authorId" component={BlogAuthorPage} />
      <Route path="/blog/:slug" component={BlogPostPage} />

      {/* Guide Pages */}
      <Route path="/guides" component={GuidesPage} />
      <Route path="/guides/real-estate-basics-101" component={RealEstateBasics101Page} />
      <Route path="/guides/real-estate-basics" component={RealEstateBasics101Page} />
      <Route path="/guides/property-buying-checklist" component={PropertyBuyingChecklistPage} />
      <Route path="/guides/property-buying-checklist-hyderabad" component={PropertyBuyingChecklistPage} />

      {/* Admin Pages (hidden from navigation) */}
      <Route path="/admin/login" component={AdminLoginPage} />
      <Route path="/admin/blog" component={AdminBlogPage} />
      <Route path="/admin/zoho-tokens" component={ZohoTokenManager} />

      {/* Agent Pages (hidden from navigation) */}
      <Route path="/agent/login" component={AgentLoginPage} />
      <Route path="/agent/wizard" component={AgentWizardPage} />
      <Route path="/agent/results" component={PropertyResultsPage} />

      {/* Thank You Pages */}
      <Route path="/thank-you-propertyexpert" component={ThankYouExpertSessionPage} />
      <Route path="/thank-you-contactus" component={ContactUsPage} />
      <Route path="/thank-you-propertyinquiry" component={ThankYouPropertyInquiryPage} />
      <Route path="/thank-you-secondopinion" component={ThankYouSecondOpinionPage} />
      <Route path="/thank-you-pdfdownload" component={ThankYouPdfDownloadPage} />
      <Route path="/thank-you-schedulevisit" component={ThankYouScheduleVisitPage} />
      <Route path="/thank-you-propertywizard" component={ThankYouPropertyWizardPage} />
      <Route path="/thank-you-agentwizard" component={ThankYouAgentWizardPage} />
      <Route path="/thank-you-advisoryprocess" component={ThankYouAdvisoryProcessPage} />
      <Route path="/thank-you-expertsession" component={ThankYouExpertSession} />

      {/* Legal Pages */}
      <Route path="/terms" component={TermsPage} />
      <Route path="/terms-and-conditions" component={TermsPage} />
      <Route path="/privacy-policy" component={PrivacyPolicyPage} />
      <Route path="/faqs" component={FaqPage} />
      <Route path="/faq" component={FaqPage} />
      <Route path="/grid-score-explained" component={GridScoreExplainedPage} />
      <Route path="/grid-score-breakdown" component={GridScoreBreakdownPDF} />

      {/* Test Pages */}
      <Route path="/favicon-test" component={FaviconTestPage} />
      <Route path="/property-image-test" component={PropertyImageTestPage} />
      <Route path="/database-inspection" component={DatabaseInspectionPage} />

      {/* Community Insights */}
      <Route path="/localityinsights/tellapur" component={TellapurReportPage} />
      <Route path="/hyderabad/:locality" component={LocalityDetailPage} />

      {/* Campus drive landing page (hidden from navigation) */}
      <Route path="/campusdrive" component={WoxsenPage} />

      {/* SEO landing pages: /2-bhk-flats-under-1-crore-in-gachibowli-hyderabad */}
      <Route path="/:slug" component={SeoLandingPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [location] = useLocation();
  const isWebBotPage = location === "/web-bot" || location === "/chat-bot" || location === "/webinar";
  const isTellapurPage = location === "/localityinsights/tellapur";
  const isWoxsenPage = location === "/campusdrive";
  const isPaymentSuccessPage = location.startsWith("/payment/success");

  // Anti-scraping initialization - disabled to prevent page refresh issues
  useEffect(() => {
    // initAntiScraping(); // Completely disabled to prevent auto-refresh issues
    console.log('Anti-scraping disabled to prevent refresh issues');
  }, []);

  // Global error handler for unhandled promise rejections - prevent refresh on errors
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      // Prevent the error from causing page refresh
      event.preventDefault();
    };

    const handleError = (event: ErrorEvent) => {
      console.error('Runtime error:', event.error);
      // Prevent the error from causing page refresh
      event.preventDefault();
    };

    // Add listeners
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <PropertyComparisonProvider>
        <div className="flex flex-col min-h-screen">
          <ScrollToTop /> {/* Add ScrollToTop component here */}
          {!isWebBotPage && !isPaymentSuccessPage && !isTellapurPage && !isWoxsenPage && <Header />}
          <main className={isWebBotPage || isPaymentSuccessPage || isWoxsenPage ? "h-screen" : "flex-grow"}>
            <Suspense fallback={
              <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3350a3]" />
              </div>
            }>
              <Router />
            </Suspense>
          </main>
          {!isWebBotPage && !isPaymentSuccessPage && !isTellapurPage && !isWoxsenPage && <Footer />}
        </div>
        <Toaster />
      </PropertyComparisonProvider>
    </QueryClientProvider>
  );
}

export default App;
