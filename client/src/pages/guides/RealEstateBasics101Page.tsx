import { motion } from "framer-motion";
import { Helmet } from "react-helmet";
import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Home, Building, MapPin, Calculator, TrendingUp, AlertCircle, CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function RealEstateBasics101Page() {
  const sections = [
    {
      title: "Understanding Property Types",
      icon: Building,
      content: [
        "Residential Properties: Apartments, villas, independent houses, plots",
        "Commercial Properties: Offices, retail spaces, warehouses",
        "Mixed-Use Properties: Combination of residential and commercial",
        "Investment Properties: Properties bought for rental income or appreciation"
      ]
    },
    {
      title: "Key Real Estate Terms",
      icon: BookOpen,
      content: [
        "Carpet Area: Actual usable area inside the apartment",
        "Built-up Area: Carpet area + walls + balcony",
        "Super Built-up Area: Built-up area + common areas share",
        "RERA: Real Estate Regulatory Authority - ensures transparency",
        "EMI: Equated Monthly Installment for home loans",
        "FSI/FAR: Floor Space Index/Floor Area Ratio"
      ]
    },
    {
      title: "Location Factors",
      icon: MapPin,
      content: [
        "Connectivity: Metro, bus routes, highways, airports",
        "Social Infrastructure: Schools, hospitals, malls, markets",
        "Work Proximity: Distance to IT hubs, business districts",
        "Future Development: Upcoming infrastructure projects",
        "Neighborhood Safety: Crime rates, lighting, security"
      ]
    },
    {
      title: "Financial Planning",
      icon: Calculator,
      content: [
        "Budget Assessment: Calculate affordable EMI (max 40% of income)",
        "Down Payment: Typically 10-20% of property value",
        "Additional Costs: Registration (7-10%), stamp duty, legal fees",
        "Home Loan Eligibility: Based on income, credit score, age",
        "Interest Rates: Fixed vs floating rates comparison"
      ]
    },
    {
      title: "Market Dynamics",
      icon: TrendingUp,
      content: [
        "Demand & Supply: Affects pricing and availability",
        "Market Cycles: Understanding boom and correction phases",
        "Price Appreciation: Historical trends and future prospects",
        "Rental Yields: Annual rental income as % of property value",
        "Capital Gains: Long-term (>2 years) vs short-term taxation"
      ]
    }
  ];

  const tips = [
    "Always verify RERA registration for new projects",
    "Check clear title and all necessary approvals",
    "Compare prices with similar properties in the area",
    "Consider future resale value and liquidity",
    "Factor in maintenance costs and society charges",
    "Get pre-approved for home loan before property search"
  ];

  return (
    <>
      <Helmet>
        <title>Real Estate Basics 101 | Beginner's Guide – Relai</title>
        <meta 
          name="description" 
          content="New to real estate? Read Relai's Real Estate Basics 101 guide to understand key concepts, terms, and processes before investing in property."
        />
        {/* Schema.org HowTo Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org/",
            "@type": "HowTo",
            "name": "real-estate-basics-101",
            "description": "New to real estate? Read Relai's Real Estate Basics 101 guide to understand key concepts, terms, and processes before investing in property.",
            "step": {
              "@type": "HowToStep",
              "text": "",
              "name": "real-estate-basics-101",
              "url": "https://hello.relai.world/guides/real-estate-basics-101"
            }
          })}
        </script>
      </Helmet>
      <div className="pt-24 pb-20">
        <Container>
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-[#3350a3] rounded-lg flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <Link href="/guides" className="text-[#3350a3] hover:underline text-sm">
                ← Back to Guides
              </Link>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                Real Estate Basics 101
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium">Beginner</span>
            <span>15 min read</span>
            <span>Last updated: August 2025</span>
          </div>
        </motion.div>

        {/* Introduction */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <Card className="bg-gradient-to-r from-[#3350a3]/5 to-[#3350a3]/10 border-0">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Welcome to Real Estate Fundamentals
              </h2>
              <p className="text-lg text-gray-700 leading-relaxed">
                Whether you're a first-time homebuyer or new to property investment, understanding 
                real estate basics is crucial for making informed decisions. This comprehensive guide 
                covers essential concepts, terminology, and factors that influence property values 
                in the Indian real estate market.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content Sections */}
        <div className="space-y-8 mb-12">
          {sections.map((section, index) => {
            const IconComponent = section.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
              >
                <Card className="border-0 shadow-md">
                  <CardContent className="p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-[#3350a3] rounded-lg flex items-center justify-center">
                        <IconComponent className="h-5 w-5 text-white" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {section.title}
                      </h3>
                    </div>
                    <ul className="space-y-3">
                      {section.content.map((item, itemIndex) => (
                        <li key={itemIndex} className="flex items-start gap-3">
                          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                          <span className="text-gray-700 leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Key Tips */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="mb-12"
        >
          <Card className="bg-gradient-to-r from-yellow-50/50 to-yellow-50/30 border-l-4 border-l-yellow-400">
            <CardContent className="p-8">
              <div className="flex items-center gap-3 mb-6">
                <AlertCircle className="h-6 w-6 text-yellow-600" />
                <h3 className="text-xl font-bold text-gray-900">Pro Tips for Beginners</h3>
              </div>
              <ul className="space-y-3">
                {tips.map((tip, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">{index + 1}</span>
                    </div>
                    <span className="text-gray-700 leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>

        {/* Next Steps */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.9 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <Card className="bg-gradient-to-br from-[#3350a3] to-[#284080] text-white border-0">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-3">Ready for Next Step?</h3>
              <p className="mb-4 opacity-90">
                Learn the complete property buying process with our detailed checklist
              </p>
              <Link href="/guides/property-buying-checklist">
                <Button variant="secondary" size="sm" className="bg-white text-[#3350a3] hover:bg-gray-100">
                  Property Buying Checklist →
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-3 text-gray-900">Need Expert Help?</h3>
              <p className="mb-4 text-gray-600">
                Connect with our property consultants for personalized guidance
              </p>
              <Link href="/contact-us">
                <Button size="sm" className="bg-[#3350a3] hover:bg-[#284080]">
                  Talk to Expert →
                </Button>
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    </div>
    </>
  );
}