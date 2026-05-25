import { useState } from "react";
import { Helmet } from "react-helmet";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Shield,
  TrendingUp,
  Users,
  Calendar,
  Mail,
  Phone,
  User,
  MessageSquare,
  Star,
  Award,
  Target,
  ArrowRight,
  Sparkles,
  IndianRupee
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import Container from "@/components/ui/container";
import { useToast } from "@/hooks/use-toast";
import { nameSchema, emailSchema, phoneSchema, formatPhoneNumber } from "@/utils/validation";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { useLocation } from "wouter";

const expertFormSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  sessionDate: z.string().min(1, "Please select a session date"),
  sessionTime: z.string().min(1, "Please select a session time"),
  enquiry: z.string().optional(),
});

type FormValues = z.infer<typeof expertFormSchema>;

const timeSlots = [
  "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM",
  "05:00 PM", "06:00 PM", "07:00 PM"
];

export default function ExpertPropertyGuidancePage() {
  const [budgetValue, setBudgetValue] = useState([10000000]);
  const [monthlyIncome, setMonthlyIncome] = useState([100000]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<FormValues>({
    resolver: zodResolver(expertFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: {
        countryCode: "+91",
        phoneNumber: "",
      },
      sessionDate: "",
      sessionTime: "",
      enquiry: "",
    },
  });

  const formatCurrency = (value: number) => {
    if (value >= 10000000) {
      return `₹${(value / 10000000).toFixed(2)} Cr`;
    } else if (value >= 100000) {
      return `₹${(value / 100000).toFixed(2)} L`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  const calculateSavings = () => {
    const baseSavings = 585000;
    const budgetMultiplier = budgetValue[0] / 10000000;
    return Math.round(baseSavings * budgetMultiplier);
  };

  const scrollToForm = () => {
    const formElement = document.getElementById('expert-form-section');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      await submitToZoho({
        fullName: data.fullName,
        email: data.email,
        phone: formatPhoneNumber(data.phone.countryCode, data.phone.phoneNumber),
        sessionDate: data.sessionDate,
        sessionTime: data.sessionTime,
        enquiry: data.enquiry || "Expert Property Guidance Request",
        utmSource: new URLSearchParams(window.location.search).get('utm_source') || 'direct',
        utmMedium: new URLSearchParams(window.location.search).get('utm_medium') || 'none',
        utmCampaign: new URLSearchParams(window.location.search).get('utm_campaign') || 'expert-property-guidance',
      }, FORM_TYPES.EXPERT_CONSULTATION);

      toast({
        title: "Consultation Booked Successfully!",
        description: "Our expert will contact you shortly to confirm your session.",
      });

      form.reset();
      setLocation('/thank-you-expertsession');
    } catch (error) {
      console.error('Form submission error:', error);
      toast({
        title: "Submission Failed",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <>
      <Helmet>
        <title>Expert Property Guidance | Personalized Real Estate Advice in Hyderabad – Relai</title>
        <meta 
          name="description" 
          content="Get expert property guidance from Relai. Our advisors help you find, evaluate, and choose the right home in Hyderabad with complete transparency and trust." 
        />
        <meta property="og:title" content="Expert Property Guidance | Personalized Real Estate Advice in Hyderabad – Relai" />
        <meta property="og:description" content="Get expert property guidance from Relai. Our advisors help you find, evaluate, and choose the right home in Hyderabad with complete transparency and trust." />
        <meta property="og:type" content="website" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        {/* Hero Section */}
        <section className="relative bg-gradient-to-br from-primary/10 via-primary/5 to-background pt-32 pb-20 overflow-hidden">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-4xl mx-auto text-center"
            >
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-6">
                <Sparkles className="h-4 w-4" />
                <span className="text-sm font-medium">Expert Property Guidance</span>
              </div>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
                Confused by too many property options?<br />
                <span className="text-primary">Let experts shortlist the right ones for you.</span>
              </h1>
              
              <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                Our local experts help you compare, shortlist, and visit only the properties that truly match your needs — saving your time, effort, and money.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button 
                  size="lg" 
                  className="text-lg px-8"
                  onClick={scrollToForm}
                  data-testid="button-book-session-hero"
                >
                  Book a Free Expert Session
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="text-lg px-8"
                  onClick={() => window.open('https://wa.me/919014424242', '_blank')}
                  data-testid="button-chat-genie"
                >
                  Chat with AI Relai Genie
                </Button>
              </div>
            </motion.div>
          </Container>
          
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white to-transparent"></div>
        </section>

        {/* The Real Problem Section */}
        <section className="py-16 bg-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="max-w-4xl mx-auto"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 text-center">
                Buying a home in today's market isn't easy
              </h2>
              
              <p className="text-lg text-gray-600 mb-4 text-center">
                Every brochure looks perfect — until you visit the site. You can't visit every project, but you can't take chances either.
              </p>
              
              <p className="text-lg font-semibold text-gray-900 mb-6 text-center">
                Most buyers struggle because:
              </p>
              
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <Card className="border-l-4 border-l-primary">
                  <CardContent className="pt-6">
                    <p className="text-gray-700">
                      They rely on <span className="font-semibold">brochures instead of real insights</span>
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="border-l-4 border-l-primary">
                  <CardContent className="pt-6">
                    <p className="text-gray-700">
                      They spend <span className="font-semibold">weekends on endless site visits</span>
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="border-l-4 border-l-primary">
                  <CardContent className="pt-6">
                    <p className="text-gray-700">
                      They get <span className="font-semibold">biased advice from brokers</span> focused on closing deals
                    </p>
                  </CardContent>
                </Card>
              </div>
              
              <div className="text-center">
                <p className="text-xl font-semibold text-primary">
                  Relai solves this by helping you make decisions based on data, not guesswork.
                </p>
              </div>
            </motion.div>
          </Container>
        </section>

        {/* Savings Comparison Widget */}
        <section className="py-16 bg-gradient-to-br from-primary/5 to-background">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Save 20+ weekends and 100+ hours by buying smarter with Relai
                </h2>
                <p className="text-lg text-gray-600">
                  Here's how Relai helps you skip the chaos and focus only on properties that match your needs perfectly.
                </p>
              </div>
              
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <Card>
                    <CardContent className="p-6">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-2 border-gray-200">
                              <th className="text-left py-3 px-4 font-semibold text-gray-900">Stage</th>
                              <th className="text-center py-3 px-4 font-semibold text-gray-900">Old Way</th>
                              <th className="text-center py-3 px-4 font-semibold text-primary">With Relai</th>
                              <th className="text-center py-3 px-4 font-semibold text-green-600">Time Saved</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-gray-100">
                              <td className="py-3 px-4 text-gray-700">Property Search</td>
                              <td className="py-3 px-4 text-center text-gray-600">30 hrs</td>
                              <td className="py-3 px-4 text-center text-primary font-semibold">1 hr</td>
                              <td className="py-3 px-4 text-center text-green-600 font-semibold">29 hrs</td>
                            </tr>
                            <tr className="border-b border-gray-100">
                              <td className="py-3 px-4 text-gray-700">Relevant Visits</td>
                              <td className="py-3 px-4 text-center text-gray-600">20 hrs</td>
                              <td className="py-3 px-4 text-center text-primary font-semibold">20 hrs</td>
                              <td className="py-3 px-4 text-center text-gray-400">0 hrs</td>
                            </tr>
                            <tr className="border-b border-gray-100">
                              <td className="py-3 px-4 text-gray-700">Irrelevant Visits</td>
                              <td className="py-3 px-4 text-center text-gray-600">50 hrs</td>
                              <td className="py-3 px-4 text-center text-primary font-semibold">0 hrs</td>
                              <td className="py-3 px-4 text-center text-green-600 font-semibold">50 hrs</td>
                            </tr>
                            <tr className="border-b border-gray-100">
                              <td className="py-3 px-4 text-gray-700">Deep Research</td>
                              <td className="py-3 px-4 text-center text-gray-600">25 hrs</td>
                              <td className="py-3 px-4 text-center text-primary font-semibold">0 hrs</td>
                              <td className="py-3 px-4 text-center text-green-600 font-semibold">25 hrs</td>
                            </tr>
                            <tr className="border-b border-gray-100">
                              <td className="py-3 px-4 text-gray-700">Builder Talks</td>
                              <td className="py-3 px-4 text-center text-gray-600">25 hrs</td>
                              <td className="py-3 px-4 text-center text-primary font-semibold">10 hrs</td>
                              <td className="py-3 px-4 text-center text-green-600 font-semibold">15 hrs</td>
                            </tr>
                            <tr className="bg-primary/5">
                              <td className="py-4 px-4 text-gray-900 font-bold">Total</td>
                              <td className="py-4 px-4 text-center text-gray-900 font-bold">150 hrs</td>
                              <td className="py-4 px-4 text-center text-primary font-bold">31 hrs</td>
                              <td className="py-4 px-4 text-center text-green-600 font-bold text-lg">119 hrs saved</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <div className="lg:col-span-1">
                  <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 h-full">
                    <CardContent className="p-6 flex flex-col justify-center h-full">
                      <div className="flex items-start gap-3 mb-4">
                        <Star className="h-6 w-6 text-yellow-500 flex-shrink-0 mt-1" />
                        <div>
                          <p className="text-gray-700 italic mb-3">
                            "Found my home in 3 weeks instead of 3 months — Relai's approach saved me time and endless confusion."
                          </p>
                          <p className="text-sm font-semibold text-gray-900">— Harish R., Hyderabad Homebuyer</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
              
              <p className="text-center text-lg text-gray-600 mt-8 italic">
                Every hour you save brings you closer to peace of mind — and a smarter investment.
              </p>
            </motion.div>
          </Container>
        </section>

        {/* What Makes Relai Different */}
        <section className="py-16 bg-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  What Makes Relai Different
                </h2>
                <p className="text-lg text-gray-600 max-w-3xl mx-auto">
                  We're not brokers. We're your real estate partners. Our approach blends technology, local expertise, and complete transparency.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <Target className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">Personalized Property Matches</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">
                      Forget browsing through 100s of listings. We handpick properties that fit your exact budget, preferences, and lifestyle.
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <Users className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">End-to-End Guidance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">
                      From your first consultation to site visits, negotiation, and documentation — we're with you every step of the way.
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <TrendingUp className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">Market-Backed Advice</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">
                      Our experts use real data and local market intelligence to give unbiased insights, so your decisions are confident, not emotional.
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <Shield className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">Zero Pressure, Always</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">
                      We guide. You decide. Our goal is your satisfaction, not a quick deal.
                    </p>
                  </CardContent>
                </Card>
              </div>
              
              <div className="text-center mt-10">
                <p className="text-lg text-gray-600">
                  <span className="font-semibold text-primary">Trusted by 1000+ homebuyers</span> across Hyderabad who found their perfect home with Relai.
                </p>
              </div>
            </motion.div>
          </Container>
        </section>

        {/* CTA Before How It Works */}
        <section className="py-12 bg-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <Button 
                size="lg" 
                className="text-lg px-10 py-6 shadow-lg hover:shadow-xl transition-shadow"
                onClick={scrollToForm}
                data-testid="button-book-session-mid"
              >
                Ready to Find Your Perfect Home?
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </motion.div>
          </Container>
        </section>

        {/* How It Works */}
        <section className="py-16 bg-gradient-to-br from-gray-50 to-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  How It Works
                </h2>
                <p className="text-lg text-gray-600">
                  We make property buying simple and transparent. Here's how your journey unfolds:
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="h-16 w-16 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4">
                      1
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Tell us what you're looking for</h3>
                    <p className="text-gray-600">
                      Share your goals, budget, and preferences through our form or via WhatsApp Genie.
                    </p>
                  </div>
                </div>
                
                <div className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="h-16 w-16 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4">
                      2
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">We shortlist verified properties</h3>
                    <p className="text-gray-600">
                      Using our database and expert screening, we identify only the most relevant projects.
                    </p>
                  </div>
                </div>
                
                <div className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="h-16 w-16 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4">
                      3
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Visit only top matches</h3>
                    <p className="text-gray-600">
                      Save time and energy by visiting properties that truly fit your expectations.
                    </p>
                  </div>
                </div>
                
                <div className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="h-16 w-16 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4">
                      4
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">We guide you till you buy</h3>
                    <p className="text-gray-600">
                      From negotiations to paperwork — our experts ensure your deal is fair, clear, and stress-free.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="text-center mt-10">
                <p className="text-xl font-semibold text-primary">
                  Result: You make smarter decisions, faster.
                </p>
              </div>
            </motion.div>
          </Container>
        </section>

        {/* ROI Value Calculator */}
        <section className="py-16 bg-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  You're about to invest ₹1 Cr+. Don't do it blindly.
                </h2>
                <p className="text-lg text-gray-600">
                  Use our simple ROI calculator to see what you gain with expert guidance — in time, money, and peace of mind.
                </p>
              </div>
              
              <Card className="max-w-3xl mx-auto bg-gradient-to-br from-primary/5 to-white border-primary/20">
                <CardContent className="p-8">
                  <div className="space-y-8">
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-3 block flex items-center gap-2">
                        <IndianRupee className="h-4 w-4" />
                        Your Budget: <span className="text-primary font-bold">{formatCurrency(budgetValue[0])}</span>
                      </label>
                      <Slider
                        value={budgetValue}
                        onValueChange={setBudgetValue}
                        min={2000000}
                        max={50000000}
                        step={500000}
                        className="w-full"
                        data-testid="slider-budget"
                      />
                      <div className="flex justify-between text-xs text-gray-500 mt-2">
                        <span>₹20 L</span>
                        <span>₹5 Cr</span>
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-3 block flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Monthly Income: <span className="text-primary font-bold">{formatCurrency(monthlyIncome[0])}</span>
                      </label>
                      <Slider
                        value={monthlyIncome}
                        onValueChange={setMonthlyIncome}
                        min={50000}
                        max={500000}
                        step={10000}
                        className="w-full"
                        data-testid="slider-income"
                      />
                      <div className="flex justify-between text-xs text-gray-500 mt-2">
                        <span>₹50k</span>
                        <span>₹5 L</span>
                      </div>
                    </div>
                    
                    <div className="bg-white rounded-lg p-6 border-2 border-primary/30">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">Your Benefits with Expert Guidance</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                          <span className="text-gray-700 font-medium">Estimated Financial Savings:</span>
                          <span className="text-green-600 font-bold text-lg">{formatCurrency(calculateSavings())}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                          <span className="text-gray-700 font-medium">Time Reclaimed:</span>
                          <span className="text-blue-600 font-bold text-lg">119 hours</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                          <span className="text-gray-700 font-medium">Your Peace of Mind:</span>
                          <span className="text-purple-600 font-bold text-lg">Simply Priceless</span>
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full mt-6" 
                        size="lg"
                        onClick={scrollToForm}
                        data-testid="button-book-session-calculator"
                      >
                        Book My Expert Session
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <p className="text-center text-lg text-gray-600 mt-8 italic">
                Because when it comes to property, the smallest decisions can make the biggest difference.
              </p>
            </motion.div>
          </Container>
        </section>

        {/* Why Homebuyers Trust Relai */}
        <section className="py-16 bg-gradient-to-br from-gray-50 to-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Why Homebuyers Trust Relai
                </h2>
                <p className="text-lg text-gray-600">
                  When you put your trust in Relai, you get more than property advice — you get peace of mind.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 gap-8 mb-12">
                <Card className="bg-gradient-to-br from-white to-primary/5">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-3">
                      <Star className="h-6 w-6 text-yellow-500 flex-shrink-0 mt-1" />
                      <div>
                        <p className="text-gray-700 italic mb-2">
                          "Relai helped us cut through the chaos. We finalized our home after just 3 site visits."
                        </p>
                        <p className="text-sm font-semibold text-gray-900">— Suresh & Meena, Gachibowli</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-gradient-to-br from-white to-primary/5">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-3">
                      <Star className="h-6 w-6 text-yellow-500 flex-shrink-0 mt-1" />
                      <div>
                        <p className="text-gray-700 italic mb-2">
                          "Finally, advice that's not biased. They genuinely wanted us to find the right home."
                        </p>
                        <p className="text-sm font-semibold text-gray-900">— Rahul, NRI Investor</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="grid md:grid-cols-3 gap-6">
                <Card className="text-center hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-3xl font-bold text-primary mb-2">90%</h3>
                    <p className="text-gray-600">of buyers finalize within 3 site visits</p>
                  </CardContent>
                </Card>
                
                <Card className="text-center hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Award className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-3xl font-bold text-primary mb-2">4.8★</h3>
                    <p className="text-gray-600">average satisfaction rating</p>
                  </CardContent>
                </Card>
                
                <Card className="text-center hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-3xl font-bold text-primary mb-2">1000+</h3>
                    <p className="text-gray-600">homebuyers guided successfully</p>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          </Container>
        </section>

        {/* Expert Property Guidance Form Section */}
        <section id="expert-form-section" className="py-16 bg-white">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Your Personalized Property Journey Starts Here
                </h2>
                <p className="text-lg text-gray-600">
                  Get Expert Property Guidance — Free, Honest, and Personalized
                </p>
              </div>
              
              <Card className="max-w-2xl mx-auto shadow-xl">
                <CardHeader className="bg-gradient-to-r from-primary to-primary/80 text-white">
                  <CardTitle className="text-2xl text-center">Book Your Free Expert Consultation</CardTitle>
                  <CardDescription className="text-gray-100 text-center">
                    Consult with our certified real estate experts to find the perfect property that matches your needs and budget.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <User className="h-4 w-4" />
                              Your Name
                            </FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Enter your full name" 
                                {...field} 
                                data-testid="input-fullname"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="phone.phoneNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Phone className="h-4 w-4" />
                              WhatsApp Number
                            </FormLabel>
                            <FormControl>
                              <div className="flex gap-2">
                                <Input 
                                  value="+91" 
                                  disabled 
                                  className="w-20" 
                                />
                                <Input 
                                  placeholder="Enter 10-digit mobile number" 
                                  {...field} 
                                  data-testid="input-phone"
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Mail className="h-4 w-4" />
                              Email Address
                            </FormLabel>
                            <FormControl>
                              <Input 
                                type="email" 
                                placeholder="your.email@example.com" 
                                {...field} 
                                data-testid="input-email"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="sessionDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Session Date
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="date" 
                                  min={getMinDate()}
                                  {...field} 
                                  data-testid="input-session-date"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="sessionTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                Session Time
                              </FormLabel>
                              <FormControl>
                                <select 
                                  {...field} 
                                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                  data-testid="select-session-time"
                                >
                                  <option value="">Select time</option>
                                  {timeSlots.map((time) => (
                                    <option key={time} value={time}>{time}</option>
                                  ))}
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="enquiry"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <MessageSquare className="h-4 w-4" />
                              Tell us what kind of help you're looking for
                            </FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="e.g., confused between projects, need expert shortlisting, looking for properties in specific area..."
                                rows={4}
                                {...field} 
                                data-testid="textarea-enquiry"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-green-50 rounded-lg">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                          <span>Free Consultation</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                          <span>No Pressure</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                          <span>Expert Advice</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                          <span>Zero Spam</span>
                        </div>
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full" 
                        size="lg"
                        disabled={isSubmitting}
                        data-testid="button-submit-form"
                      >
                        {isSubmitting ? "Booking..." : "Book My Free Session"}
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </motion.div>
          </Container>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-gradient-to-r from-primary to-primary/80 text-white">
          <Container>
            <div className="text-center max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Let's Join Together to Bring Change to the World of Real Estate
              </h2>
              <p className="text-lg mb-8 text-gray-100">
                Experience transparent, expert-led property guidance that puts your needs first.
              </p>
              <Button 
                size="lg" 
                variant="secondary" 
                className="text-lg px-8"
                onClick={scrollToForm}
                data-testid="button-get-started-cta"
              >
                Get Started Today
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </Container>
        </section>
      </div>
    </>
  );
}
