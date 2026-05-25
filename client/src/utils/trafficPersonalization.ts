export interface TrafficSource {
  source: 'google' | 'facebook' | 'organic' | 'direct';
  campaign?: string;
  keyword?: string;
  medium?: string;
  content?: string;
}

export interface PersonalizedContent {
  heroTitle: string;
  heroSubtitle: string;
  ctaText: string;
  benefits: string[];
  testimonial?: {
    text: string;
    author: string;
    role: string;
  };
}

// Detect traffic source from URL parameters
export function detectTrafficSource(): TrafficSource {
  if (typeof window === 'undefined') {
    return { source: 'direct' };
  }

  const urlParams = new URLSearchParams(window.location.search);
  const referrer = document.referrer?.toLowerCase() || '';
  
  // Google Ads / Search parameters
  const utmSource = urlParams.get('utm_source')?.toLowerCase() || undefined;
  const utmMedium = urlParams.get('utm_medium')?.toLowerCase() || undefined;
  const utmCampaign = urlParams.get('utm_campaign') || undefined;
  const utmContent = urlParams.get('utm_content') || undefined;
  const gclid = urlParams.get('gclid'); // Google Click ID
  const fbclid = urlParams.get('fbclid'); // Facebook Click ID
  const keyword = urlParams.get('keyword') || urlParams.get('q') || undefined;

  // Facebook traffic detection
  if (fbclid || utmSource?.includes('facebook') || utmSource?.includes('fb') || 
      referrer.includes('facebook.com') || referrer.includes('fb.com')) {
    return {
      source: 'facebook',
      campaign: utmCampaign || 'fb-campaign',
      medium: utmMedium || 'social',
      content: utmContent,
    };
  }

  // Google traffic detection
  if (gclid || utmSource?.includes('google') || utmMedium?.includes('cpc') || 
      utmMedium?.includes('search') || referrer.includes('google.com')) {
    return {
      source: 'google',
      campaign: utmCampaign || 'google-ads',
      keyword: keyword,
      medium: utmMedium || 'cpc',
      content: utmContent,
    };
  }

  // Organic search from various search engines
  if (referrer.includes('google.com') || referrer.includes('bing.com') || 
      referrer.includes('yahoo.com') || referrer.includes('duckduckgo.com')) {
    return {
      source: 'organic',
      medium: 'organic-search',
      keyword: keyword,
    };
  }

  // Default to direct traffic
  return { source: 'direct' };
}

// Get personalized content based on traffic source
export function getPersonalizedContent(trafficSource: TrafficSource, page: 'second-opinion'): PersonalizedContent {
  const baseContent = getBaseContent(page);
  
  switch (trafficSource.source) {
    case 'google':
      return getGooglePersonalization(trafficSource, baseContent);
    
    case 'facebook':
      return getFacebookPersonalization(trafficSource, baseContent);
    
    case 'organic':
      return getOrganicPersonalization(trafficSource, baseContent);
    
    default:
      return baseContent;
  }
}

// Base content for different pages
function getBaseContent(page: 'second-opinion'): PersonalizedContent {
  const contentMap = {
    'second-opinion': {
      heroTitle: "Not Just Any Property. The Right Choice.",
      heroSubtitle: "Get expert second opinions on your shortlisted properties from certified real estate professionals with 45+ data point analysis.",
      ctaText: "Get Expert Validation",
      benefits: [
        "RERA Verified Analysis",
        "45+ Data Point Assessment", 
        "Legal Compliance Review",
        "Market Value Analysis",
        "Future Growth Potential",
        "24-Hour Expert Response"
      ],
      testimonial: {
        text: "Relai's second opinion saved me from a costly mistake. Their detailed analysis revealed hidden issues I never would have found.",
        author: "Priya Sharma",
        role: "Property Buyer, Hyderabad"
      }
    }
  };
  
  return contentMap[page];
}

// Google-specific personalization
function getGooglePersonalization(trafficSource: TrafficSource, base: PersonalizedContent): PersonalizedContent {
  const keyword = trafficSource.keyword?.toLowerCase() || '';
  
  // Keyword-based customization
  if (keyword.includes('property review') || keyword.includes('property advice')) {
    return {
      ...base,
      heroTitle: "Professional Property Review Service",
      heroSubtitle: "Avoid costly property mistakes with expert reviews from RERA-certified real estate professionals. Get detailed analysis of your shortlisted properties.",
      ctaText: "Get Property Review Now",
      benefits: [
        "Professional Property Assessment",
        "RERA Compliance Verification",
        "Legal Document Review",
        "Market Price Validation",
        "Investment Viability Analysis",
        "Risk Assessment Report"
      ]
    };
  }
  
  if (keyword.includes('property consultant') || keyword.includes('real estate expert')) {
    return {
      ...base,
      heroTitle: "Expert Real Estate Consultation",
      heroSubtitle: "Make informed property decisions with guidance from experienced real estate consultants. Professional analysis of your property choices.",
      ctaText: "Consult Our Experts",
      benefits: [
        "Certified Property Consultants",
        "Comprehensive Property Analysis", 
        "Investment Risk Assessment",
        "Legal Compliance Check",
        "Market Trend Analysis",
        "Personalized Recommendations"
      ]
    };
  }
  
  if (keyword.includes('property verification') || keyword.includes('property check')) {
    return {
      ...base,
      heroTitle: "Complete Property Verification Service",
      heroSubtitle: "Ensure your property investment is secure with thorough verification services. Check legal documents, pricing, and compliance.",
      ctaText: "Verify Property Now",
      benefits: [
        "Document Verification",
        "RERA Registration Check",
        "Title Clearance Verification",
        "Price Comparison Analysis",
        "Builder Background Check",
        "Possession Timeline Review"
      ]
    };
  }

  return {
    ...base,
    heroTitle: "Smart Property Investment Decisions",
    heroSubtitle: "Don't invest blindly. Get professional property analysis and avoid costly mistakes with expert second opinions.",
    ctaText: "Get Expert Analysis"
  };
}

// Facebook-specific personalization
function getFacebookPersonalization(_trafficSource: TrafficSource, base: PersonalizedContent): PersonalizedContent {
  return {
    ...base,
    heroTitle: "Trusted by 10,000+ Property Buyers",
    heroSubtitle: "Join thousands of smart property buyers who got expert validation before making their investment. Social proof matters in real estate.",
    ctaText: "Join Smart Buyers",
    benefits: [
      "Trusted by 10,000+ Buyers",
      "5-Star Rated Service",
      "Social Media Verified Reviews",
      "Community Recommended",
      "Transparent Process",
      "Quick 24-Hour Response"
    ],
    testimonial: {
      text: "So glad I found Relai through Facebook! Their team helped me avoid a property with legal issues. Saved me ₹50 lakhs!",
      author: "Rajesh Kumar",
      role: "Verified Facebook User, Hyderabad"
    }
  };
}

// Organic search personalization
function getOrganicPersonalization(_trafficSource: TrafficSource, base: PersonalizedContent): PersonalizedContent {
  return {
    ...base,
    heroTitle: "Independent Property Assessment",
    heroSubtitle: "Get unbiased, professional property opinions from certified experts. Make confident real estate decisions with detailed analysis.",
    ctaText: "Get Independent Review",
    benefits: [
      "Unbiased Expert Opinion",
      "Independent Assessment",
      "No Hidden Agendas",
      "Transparent Analysis",
      "Professional Credentials",
      "Detailed Written Report"
    ]
  };
}

// Store traffic source in localStorage for analytics
export function trackTrafficSource(trafficSource: TrafficSource): void {
  try {
    localStorage.setItem('relai_traffic_source', JSON.stringify({
      ...trafficSource,
      timestamp: new Date().toISOString(),
      url: window.location.href,
    }));
  } catch (error) {
    console.error('Failed to store traffic source:', error);
  }
}