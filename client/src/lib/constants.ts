export const NAVIGATION = {
  properties: {
    title: "Explore Properties",
    items: [
      { label: "New Launches", href: "/properties-hyderabad?possession=new-launches" },
      { label: "Ready To Move", href: "/properties-hyderabad?possession=ready-to-move" },
      { label: "All Properties", href: "/properties-hyderabad" },
      { label: "Start Comparing", href: "/compare-properties" },
    ],
  },
  services: {
    title: "Services",
    items: [
      // { label: "NRI Services", href: "/nri-services" },
      { label: "Second Opinion Services", href: "/second-opinion-services" },
      { label: "Expert Advisory", href: "/expert_session" },
    ],
  },
  tools: {
    title: "Tools",
    items: [
      { label: "Home Loan Eligibility Calculator", href: "/tools/loan-calculator" },
      { label: "Property EMI Calculator", href: "/tools/emi-calculator" },
      { label: "Area Converter", href: "/tools/area-converter" },
    ],
  },
  guides: {
    title: "Guides",
    items: [
      { label: "Real Estate Basics 101", href: "/guides/real-estate-basics-101" },
      { label: "Property Buying Checklist", href: "/guides/property-buying-checklist" },
      { label: "Blog", href: "/blog" },
    ],
  },
  aboutUs: {
    title: "About Us",
    href: "/about-us",
  },
  contactUs: {
    title: "Get In Touch",
    href: "/contact-us",
  },
};

export const PARTNERS = {
  RESIDENTIAL: {
    name: "Residential Properties",
    logo: "/placeholder-logo.png",
    services: ["Apartments", "Houses", "Villas"],
  },
  COMMERCIAL: {
    name: "Commercial Properties",
    logo: "/placeholder-logo.png",
    services: ["Office Spaces", "Retail Spaces", "Warehouses"],
  },
  INVESTMENT: {
    name: "Investment Options",
    logo: "/placeholder-logo.png",
    services: ["REITs", "Property Funds", "Fractional Ownership"],
  },
};

export const FAQS = [
  {
    question: "What is relai?",
    answer: "We empower home buyers and investors with data-driven insights, expert guidance and seamless property transactions, delivering a transparent, efficient, and hassle-free real estate experience.",
  },
  {
    question: "How does relai help property buyers?",
    answer: "We provide unbaised advisory, comprehensive property listings, personalized search options, guided property tours, and expert assistance throughout the buying process to ensure you find your perfect property.",
  },
];

export const FOOTER_LINKS = {
  propertyServices: [
    { label: "All Properties", href: "/properties-hyderabad" },
    { label: "NRI Services", href: "/nri-services" },
  ],
  company: [
    { label: "About Us", href: "/about-us" },
    { label: "Get In Touch", href: "/contact-us" },
    { label: "FAQ", href: "/faq" },
  ],
  resources: [
    { label: "Home Loan Eligibility Calculator", href: "/tools/loan-calculator" },
    { label: "Area Converter", href: "/tools/area-converter" },
  ],
  guides: [
    { label: "Real Estate Basics 101", href: "/guides/real-estate-basics-101" },
    { label: "Property Buying Checklist", href: "/guides/property-buying-checklist" },
    { label: "Blog", href: "/blog" },
  ],
  social: [
    { label: "X", href: "https://x.com/relaiworld", icon: "x" },
    { label: "Instagram", href: "https://www.instagram.com/relai.world/", icon: "instagram" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/relaiworld/", icon: "linkedin" },
    { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61575099697345", icon: "facebook" },
  ],
};
