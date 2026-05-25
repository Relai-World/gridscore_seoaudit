import { useState } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Container from "@/components/ui/container";
import { Search, Calendar, Clock, ArrowRight, BookOpen, Scale, TrendingUp, Shield } from "lucide-react";
import { Link } from "wouter";

interface Guide {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  icon: any;
  category: string;
  readTime: string;
  difficulty: string;
  topics: string[];
}

const guides: Guide[] = [
  {
    id: "1",
    title: "Real Estate Basics 101",
    slug: "real-estate-basics-101",
    excerpt: "A comprehensive beginner's guide to understanding real estate fundamentals, property types, market dynamics, and essential terminology.",
    icon: BookOpen,
    category: "Property Buying",
    readTime: "15 min",
    difficulty: "Beginner",
    topics: ["Property Types", "Market Basics", "Terminology", "Investment Fundamentals"]
  },
  {
    id: "2",
    title: "Property Buying Checklist",
    slug: "property-buying-checklist",
    excerpt: "Step-by-step checklist covering every aspect of property purchase from initial search to final registration and possession.",
    icon: Shield,
    category: "Property Buying",
    readTime: "12 min",
    difficulty: "Intermediate",
    topics: ["Documentation", "Legal Verification", "Financial Planning", "Registration Process"]
  },
  {
    id: "3",
    title: "Legal Documentation Guide",
    slug: "legal-documentation-guide",
    excerpt: "Complete guide to property legal documents, verification process, and red flags to watch out for during property transactions.",
    icon: Scale,
    category: "Legal Documentation",
    readTime: "20 min",
    difficulty: "Advanced",
    topics: ["Title Verification", "Approvals", "NOCs", "Registration Documents"]
  },
  {
    id: "4",
    title: "Investment Strategy Guide",
    slug: "investment-strategy-guide",
    excerpt: "Smart investment strategies for real estate, market analysis techniques, ROI calculations, and portfolio diversification tips.",
    icon: TrendingUp,
    category: "Investment",
    readTime: "18 min",
    difficulty: "Advanced",
    topics: ["Market Analysis", "ROI Calculations", "Portfolio Strategy", "Risk Management"]
  }
];

export default function GuidesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const filteredGuides = guides.filter(guide => {
    const matchesSearch = guide.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         guide.excerpt.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         guide.topics.some(topic => topic.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === "all" || guide.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ["all", ...Array.from(new Set(guides.map(guide => guide.category)))];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Beginner": return "bg-green-100 text-green-800";
      case "Intermediate": return "bg-yellow-100 text-yellow-800";
      case "Advanced": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <>
      <Helmet>
        <title>Real Estate Buying Guides | Property Investment Tips – Relai</title>
        <meta name="description" content="Explore expert real estate guides covering property buying basics, legal documentation, investment strategies, and home loan tips. Start your informed property journey with Relai." />
        <link rel="canonical" href="https://www.relai.world/guides" />
      </Helmet>
      <div className="pt-24 pb-20">
      <Container>
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <div className="mb-8 flex justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#3350a3] to-[#284080] rounded-full flex items-center justify-center shadow-lg">
              <BookOpen className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Property <span className="text-[#3350a3]">Guides</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Expert guides to help you navigate the real estate market with confidence. From basics to advanced strategies.
          </p>
        </motion.div>

        {/* Search and Filter */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search guides..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(category => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                  className={selectedCategory === category ? "bg-[#3350a3] hover:bg-[#284080]" : ""}
                >
                  {category === "all" ? "All Guides" : category}
                </Button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Guides Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
          {filteredGuides.map((guide, index) => {
            const IconComponent = guide.icon;
            return (
              <motion.div
                key={guide.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 * index }}
              >
                <Link href={`/guides/${guide.slug}`}>
                  <Card className="h-full hover:shadow-lg transition-all duration-300 cursor-pointer group border-0 bg-white shadow-md">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-[#3350a3] rounded-lg flex items-center justify-center group-hover:bg-[#284080] transition-colors">
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(guide.difficulty)}`}>
                            {guide.difficulty}
                          </span>
                        </div>
                      </div>
                      
                      <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-[#3350a3] transition-colors">
                        {guide.title}
                      </h3>
                      
                      <p className="text-gray-600 mb-4 line-clamp-3">
                        {guide.excerpt}
                      </p>
                      
                      <div className="flex flex-wrap gap-1 mb-4">
                        {guide.topics.slice(0, 3).map((topic, topicIndex) => (
                          <span 
                            key={topicIndex}
                            className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                          >
                            {topic}
                          </span>
                        ))}
                        {guide.topics.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                            +{guide.topics.length - 3} more
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-1" />
                          <span>{guide.readTime} read</span>
                        </div>
                        <div className="flex items-center text-[#3350a3] font-medium group-hover:text-[#284080] transition-colors">
                          <span className="mr-1">Read Guide</span>
                          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>

        {filteredGuides.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No guides found</h3>
            <p className="text-gray-600">Try adjusting your search or filter criteria.</p>
          </motion.div>
        )}

        {/* Call to Action */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-16 bg-gradient-to-r from-[#3350a3] to-[#284080] rounded-2xl p-8 text-white text-center"
        >
          <h2 className="text-3xl font-bold mb-4">Need Personalized Guidance?</h2>
          <p className="text-xl mb-6 opacity-90">
            Our property experts are ready to guide you through your real estate journey
          </p>
          <Link href="/contact-us">
            <Button size="lg" variant="secondary" className="bg-white text-[#3350a3] hover:bg-gray-100">
              Talk to Our Experts
            </Button>
          </Link>
        </motion.div>
      </Container>
    </div>
    </>
  );
}