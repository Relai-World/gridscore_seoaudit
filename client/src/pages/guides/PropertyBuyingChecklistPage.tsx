import { motion } from "framer-motion";
import { Helmet } from "react-helmet";
import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, CheckCircle, AlertTriangle, FileText, Calculator, Home, Users, Key } from "lucide-react";
import { Link } from "wouter";

export default function PropertyBuyingChecklistPage() {
  const phases = [
    {
      title: "Pre-Purchase Research",
      icon: Calculator,
      color: "bg-blue-500",
      items: [
        "Define your budget and get home loan pre-approval",
        "Research neighborhoods and compare property prices",
        "Shortlist properties based on location and amenities",
        "Check developer reputation and past projects",
        "Verify RERA registration for new projects",
        "Visit properties multiple times at different hours"
      ]
    },
    {
      title: "Legal Verification",
      icon: Shield,
      color: "bg-green-500",
      items: [
        "Verify clear and marketable title of the property",
        "Check all necessary approvals (building plan, occupation certificate)",
        "Ensure no pending legal cases or disputes",
        "Verify property tax payments are up to date",
        "Check encumbrance certificate for past 15-20 years",
        "Confirm seller's ownership through sale deed"
      ]
    },
    {
      title: "Financial Planning",
      icon: FileText,
      color: "bg-yellow-500",
      items: [
        "Finalize home loan with best interest rates",
        "Arrange funds for down payment (10-20% of value)",
        "Budget for registration costs (7-10% of property value)",
        "Plan for stamp duty, legal fees, and brokerage",
        "Set aside funds for possession and immediate expenses",
        "Get property insurance and home loan insurance"
      ]
    },
    {
      title: "Agreement & Documentation",
      icon: Users,
      color: "bg-purple-500",
      items: [
        "Draft and sign Agreement to Sell with legal counsel",
        "Pay token amount as per agreement terms",
        "Ensure all terms and conditions are clearly mentioned",
        "Include possession timeline and penalty clauses",
        "Verify all documents before signing sale deed",
        "Keep copies of all signed documents safely"
      ]
    },
    {
      title: "Registration Process",
      icon: Home,
      color: "bg-red-500",
      items: [
        "Book appointment at registrar office",
        "Pay stamp duty and registration fees",
        "Complete sale deed registration with witnesses",
        "Obtain registered sale deed and possession letter",
        "Transfer property utilities (electricity, water, gas)",
        "Update property records with local authorities"
      ]
    },
    {
      title: "Post-Purchase",
      icon: Key,
      color: "bg-indigo-500",
      items: [
        "Complete physical possession with inventory check",
        "Get possession certificate and building completion certificate",
        "Join society and pay maintenance deposits",
        "Register for property tax in your name",
        "Get home insurance policy in your name",
        "Keep all documents in bank locker or safe place"
      ]
    }
  ];

  const importantDocs = [
    "Sale Deed (Original)",
    "Title Documents",
    "Approved Building Plans",
    "Occupation Certificate",
    "Property Tax Receipts",
    "Encumbrance Certificate",
    "Home Loan Documents",
    "Insurance Policies",
    "Society/Builder NOCs",
    "Utility Transfer Docs"
  ];

  const redFlags = [
    "Unrealistic pricing (too high or too low)",
    "Pressure to make immediate decisions",
    "Incomplete or missing legal documents",
    "No RERA registration for new projects",
    "Developer with poor track record",
    "Property in litigation or legal disputes",
    "Unclear ownership or title issues",
    "No proper approvals from authorities",
    "Hidden charges not disclosed upfront",
    "Possession delays without valid reasons"
  ];

  return (
    <>
      <Helmet>
        <title>Property Buying Checklist in Hyderabad | Step-by-Step Guide – Relai</title>
        <meta
          name="description"
          content="Use Relai's property buying checklist to make smarter decisions. From documentation to legal checks, ensure your Hyderabad property purchase is stress-free."
        />
        {/* Schema.org HowTo Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org/",
            "@type": "HowTo",
            "name": "property-buying-checklist",
            "description": "Use Relai's property buying checklist to make smarter decisions. From documentation to legal checks, ensure your Hyderabad property purchase is stress-free.",
            "step": {
              "@type": "HowToStep",
              "text": "",
              "name": "property-buying-checklist",
              "url": "https://hello.relai.world/guides/property-buying-checklist"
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
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <Link href="/guides" className="text-[#3350a3] hover:underline text-sm">
                  ← Back to Guides
                </Link>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                  Property Buying Checklist
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full font-medium">Intermediate</span>
              <span>12 min read</span>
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
                  Your Complete Property Buying Roadmap
                </h2>
                <p className="text-lg text-gray-700 leading-relaxed">
                  Buying a property is one of life's biggest decisions. This comprehensive checklist
                  ensures you don't miss any crucial step in your property buying journey. From initial
                  research to final possession, follow this guide to make informed decisions and avoid
                  common pitfalls.
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Phase-wise Checklist */}
          <div className="space-y-8 mb-12">
            {phases.map((phase, index) => {
              const IconComponent = phase.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
                >
                  <Card className="border-0 shadow-md overflow-hidden">
                    <div className={`h-2 ${phase.color.replace('bg-', 'bg-')}`}></div>
                    <CardContent className="p-8">
                      <div className="flex items-center gap-3 mb-6">
                        <div className={`w-12 h-12 ${phase.color} rounded-lg flex items-center justify-center`}>
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            Phase {index + 1}: {phase.title}
                          </h3>
                          <p className="text-sm text-gray-600">{phase.items.length} essential steps</p>
                        </div>
                      </div>
                      <ul className="space-y-3">
                        {phase.items.map((item, itemIndex) => (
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

          {/* Important Documents */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12"
          >
            <Card className="bg-gradient-to-r from-[#3350a3]/5 to-[#3350a3]/10 border-l-4 border-l-[#3350a3]">
              <CardContent className="p-8">
                <div className="flex items-center gap-3 mb-6">
                  <FileText className="h-6 w-6 text-[#3350a3]" />
                  <h3 className="text-xl font-bold text-gray-900">Essential Documents</h3>
                </div>
                <ul className="space-y-2">
                  {importantDocs.map((doc, index) => (
                    <li key={index} className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-[#3350a3] rounded-full"></div>
                      <span className="text-gray-700">{doc}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-red-50/50 to-red-50/30 border-l-4 border-l-red-400">
              <CardContent className="p-8">
                <div className="flex items-center gap-3 mb-6">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                  <h3 className="text-xl font-bold text-gray-900">Red Flags to Avoid</h3>
                </div>
                <ul className="space-y-2">
                  {redFlags.map((flag, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-red-400 rounded-full mt-2 flex-shrink-0"></div>
                      <span className="text-gray-700 text-sm leading-relaxed">{flag}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>

          {/* Summary & Action */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <Card className="bg-gradient-to-br from-[#3350a3] to-[#284080] text-white border-0">
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-3">Need Legal Support?</h3>
                <p className="mb-4 opacity-90">
                  Get expert legal verification and documentation support for your property purchase
                </p>
                <Link href="/guides/legal-documentation-guide">
                  {/* <Button variant="secondary" size="sm" className="bg-white text-[#3350a3] hover:bg-gray-100">
                  Legal Documentation Guide →
                </Button> */}
                </Link>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-3 text-gray-900">Ready to Start?</h3>
                <p className="mb-4 text-gray-600">
                  Use our property search tools to find your perfect home
                </p>
                <Link href="/property-wizard">
                  <Button size="sm" className="bg-[#3350a3] hover:bg-[#284080]">
                    Find Properties →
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