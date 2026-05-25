import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, Settings, MapPin, Building, TrendingUp, Users, Star } from "lucide-react";
import { Helmet } from "react-helmet";

const GridScoreExplainedPage = () => {
  const scoringFactors = [
    {
      factor: "Builder Credibility & Delivery Timeline Record",
      icon: <Building className="h-6 w-6" />,
      description: "We evaluate the builder's track record and reliability",
      howToScore: [
        "Check RERA portal for project registrations and compliance",
        "Analyze past delivery timelines and project completion rates",
        "Review legal cases filed against the builder",
        "Assess if this is their first project or they have established history",
        "Examine possession records of previous projects"
      ],
      status: "Done",
      remarks: "Source updated from RERA to PR articles for comprehensive analysis",
      color: "bg-blue-50 border-blue-200"
    },
    {
      factor: "Location & Connectivity",
      icon: <MapPin className="h-6 w-6" />,
      description: "Comprehensive commute and connectivity analysis",
      howToScore: [
        "Analyze proximity to ORR (Outer Ring Road) exits",
        "Evaluate highway connectivity and access points",
        "Calculate commute time to nearest metro station during peak hours",
        "Assess bus station accessibility and public transport options",
        "Review traffic patterns and congestion levels during peak times"
      ],
      status: "Done",
      remarks: "Benchmark details established for accurate scoring",
      color: "bg-green-50 border-green-200"
    },
    {
      factor: "Construction & Amenities",
      icon: <Settings className="h-6 w-6" />,
      description: "Quality assessment of construction and facility offerings",
      howToScore: [
        "Conduct detailed site visit reports",
        "Analyze project brochures and specifications",
        "Evaluate materials used in construction",
        "Assess quality of amenities and facilities",
        "Review construction standards and certifications"
      ],
      status: "Default for now",
      remarks: "Currently assigned default score",
      color: "bg-yellow-50 border-yellow-200"
    },
    {
      factor: "Value for Money",
      icon: <TrendingUp className="h-6 w-6" />,
      description: "Price comparison and value assessment",
      howToScore: [
        "Compare per sq.ft rates with nearby similar projects",
        "Analyze pricing trends in the locality",
        "Evaluate project specifications relative to price point",
        "Assess overall value proposition",
        "Review market positioning and competitive pricing"
      ],
      status: "Done",
      remarks: "Comprehensive price analysis completed",
      color: "bg-green-50 border-green-200"
    },
    {
      factor: "Surroundings & Livability",
      icon: <CheckCircle className="h-6 w-6" />,
      description: "Environmental and safety assessment",
      howToScore: [
        "Monitor AQI (Air Quality Index) levels in the area",
        "Analyze water level data and supply reliability",
        "Review crime percentage and safety index at area level",
        "Assess overall pollution levels",
        "Evaluate neighborhood quality and livability factors"
      ],
      status: "Done",
      remarks: "Water supply benchmarks need detailed documentation",
      color: "bg-green-50 border-green-200"
    },
    {
      factor: "Property Living Experience",
      icon: <Star className="h-6 w-6" />,
      description: "Quality of living experience within the property",
      howToScore: [
        "Floor to ceiling height measurements",
        "Balcony width and usability assessment",
        "Saleable to carpet area percentage analysis",
        "Open area and ground vehicle movement evaluation",
        "Population density and space utilization"
      ],
      status: "Default for now",
      remarks: "Detailed scoring methodology under development",
      color: "bg-yellow-50 border-yellow-200"
    },
    {
      factor: "Investment Potential",
      icon: <TrendingUp className="h-6 w-6" />,
      description: "Future growth and investment viability analysis",
      howToScore: [
        "Analyze area growth trends over past 5 years",
        "Review government land bank and infrastructure announcements",
        "Assess SEZ areas and industry development plans",
        "Evaluate big builders' land bank and expansion plans",
        "Compare apartment construction trends year-over-year",
        "Analyze commercial building development patterns"
      ],
      status: "Done",
      remarks: "Need 20+ years historical data for predictive scoring",
      color: "bg-green-50 border-green-200"
    },
    {
      factor: "Customer Feedback about the Builder",
      icon: <Users className="h-6 w-6" />,
      description: "Real customer experiences and builder reputation",
      howToScore: [
        "Collect feedback from actual property buyers",
        "Analyze online reviews and ratings",
        "Review RELAI site visit forms and customer interactions",
        "Assess builder responsiveness and customer service quality",
        "Evaluate post-possession support and maintenance"
      ],
      status: "Done",
      remarks: "Comprehensive feedback system implemented",
      color: "bg-green-50 border-green-200"
    }
  ];

  const getStatusBadge = (status: string) => {
    if (status === "Done") {
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Completed</Badge>;
    }
    return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">In Progress</Badge>;
  };

  const getProgressValue = (status: string) => {
    return status === "Done" ? 100 : 50;
  };

  return (
    <>
      <Helmet>
        <title>GRID Score Explained | Relai's Real Estate Analysis Tool Hyderabad</title>
        <meta 
          name="description" 
          content="Understand the GRID Score with Relai's easy-to-use property rating tool. Make confident real estate decisions in Hyderabad with clear insights and expert guidance" 
        />
        <meta name="keywords" content="GRID Score, property rating, real estate analysis, Hyderabad properties, property evaluation, home buying guide" />
        
        {/* Open Graph Tags */}
        <meta property="og:title" content="GRID Score Explained | Relai's Real Estate Analysis Tool Hyderabad" />
        <meta property="og:description" content="Understand the GRID Score with Relai's easy-to-use property rating tool. Make confident real estate decisions in Hyderabad with clear insights and expert guidance" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://www.relai.world/grid-score-explained" />
        
        {/* Additional SEO */}
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.relai.world/grid-score-explained" />
      </Helmet>
      
      <div className="min-h-screen bg-gray-50 pt-20">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              GRID Score Explained
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 mb-4">
              <strong>Genuine Real-estate Index by Data</strong>
            </p>
            <p className="text-lg text-blue-100 mb-8">
              Understanding our comprehensive 23-factor property evaluation methodology
            </p>
            <div className="flex items-center justify-center gap-8 text-blue-100">
              <div className="text-center">
                <div className="text-3xl font-bold">23</div>
                <div className="text-sm">Evaluation Factors</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">750+</div>
                <div className="text-sm">Properties Evaluated</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Introduction */}
          <div className="mb-12">
            <Card className="p-8">
              <CardContent className="p-0">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                  What is GRID Score?
                </h2>
                <p className="text-lg text-gray-600 mb-2">
                  <strong>GRID</strong> stands for <strong>Genuine Real-estate Index by Data</strong> - Relai's proprietary evaluation methodology that assesses properties across eight critical factors.
                </p>
                <p className="text-lg text-gray-600 mb-6">
                  Our comprehensive analysis helps you make informed property decisions by providing transparent, data-driven insights into every aspect of a property investment without bias or influence from builders or developers.
                </p>
                <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                  <h3 className="font-semibold text-blue-800 mb-2">Why Trust Our GRID Score?</h3>
                  <ul className="space-y-2 text-blue-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Data-driven analysis from multiple verified sources
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Regular updates based on real market conditions
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Transparent methodology with clear scoring criteria
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Independent evaluation free from builder influence
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Scoring Factors */}
          <div className="space-y-8">
            <h2 className="text-3xl font-bold text-gray-800 text-center mb-8">
              Our 23-Factor Evaluation System
            </h2>
            
            {scoringFactors.map((factor, index) => (
              <Card key={index} className={`${factor.color} transition-all duration-300 hover:shadow-lg`}>
                <CardContent className="p-8">
                  <div className="grid md:grid-cols-3 gap-6">
                    {/* Left Column - Factor Info */}
                    <div className="md:col-span-1">
                      <div className="flex items-start gap-3 mb-4">
                        <div className="p-2 bg-white rounded-lg shadow-sm">
                          {factor.icon}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800 mb-3">
                            {factor.factor}
                          </h3>
                          {getStatusBadge(factor.status)}
                        </div>
                      </div>
                      <p className="text-gray-700 mb-4">
                        {factor.description}
                      </p>
                    </div>

                    {/* Right Column - How We Score */}
                    <div className="md:col-span-2">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4">
                        How We Evaluate This Factor:
                      </h4>
                      <ul className="space-y-3 mb-6">
                        {factor.howToScore.map((method, methodIndex) => (
                          <li key={methodIndex} className="flex items-start gap-3">
                            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <span className="text-gray-700">{method}</span>
                          </li>
                        ))}
                      </ul>
                      
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Call to Action */}
          <div className="mt-16">
            <Card className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <CardContent className="p-8 text-center">
                <h2 className="text-2xl font-bold mb-4">
                  Ready to Explore Properties with GRID Scores?
                </h2>
                <p className="text-blue-100 mb-6 text-lg">
                  Browse our verified property listings and make informed decisions with our comprehensive GRID Score analysis.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <a 
                    href="/all-properties" 
                    className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
                  >
                    View All Properties
                  </a>
                  <a 
                    href="/contact-us" 
                    className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors"
                  >
                    Speak to an Expert
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

export default GridScoreExplainedPage;