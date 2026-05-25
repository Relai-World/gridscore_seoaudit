import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Container from "@/components/ui/container";
import { useToast } from "@/hooks/use-toast";
import { Helmet } from "react-helmet";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { 
  MapPin, 
  Calculator, 
  FileText, 
  Shield, 
  Users, 
  Phone, 
  Mail, 
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Building,
  Zap,
  Star,
  MessageCircle,
  Calendar,
  X
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const WebinarPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: ""
  });
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds
  const [showStickyCTA, setShowStickyCTA] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [campaignContent, setCampaignContent] = useState({
    headline: "Save Yourself From Regretting Your Right Home Purchase",
    copy: "Price & location aren't enough. One wrong choice could cost you lakhs. Join our exclusive webinar and discover the real parameters of homebuying."
  });
  const { toast } = useToast();
  
  // Campaign content mapping
  const campaignMapping = {
    'regret': {
      headline: "Save yourself from From Regretting Your Home Purchase",
      copy: "Price & location aren't enough. One wrong choice could cost you lakhs. Join our exclusive webinar and discover the real parameters of homebuying."
    },
    'mistake': {
      headline: "One Decision. Two Outcomes.",
      copy: "The difference? Knowing the right parameters before buying. Don't risk regret — join our webinar."
    },
    'data-and-emotions': {
      headline: "Dreams Choose Homes. Data Protects Them.",
      copy: "Beyond price and location — learn the 45+ data points that decide whether your dream home becomes a nightmare. Join our webinar."
    },
    'limited-spots': {
      headline: "Think you're ready to buy? Not until you know these hidden parameters. [Limited Spots Available]",
      copy: "Our webinar could save you from costly mistakes. Register before seats fill!"
    }
  };

  // Detect UTM campaign and set content
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const utmCampaign = urlParams.get('utm_campaign')?.toLowerCase();
    
    if (utmCampaign && campaignMapping[utmCampaign as keyof typeof campaignMapping]) {
      setCampaignContent(campaignMapping[utmCampaign as keyof typeof campaignMapping]);
    }
  }, []);

  // Removed reCAPTCHA integration as requested

  // reCAPTCHA removed as requested

  // Phone number masking function
  const formatPhoneNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    const limited = cleaned.slice(0, 10);
    if (limited.length >= 6) {
      return `${limited.slice(0, 5)} ${limited.slice(5)}`;
    } else if (limited.length >= 1) {
      return limited;
    }
    return '';
  };

  // Validation functions
  const validateName = (name: string) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    return "";
  };

  const validateEmail = (email: string) => {
    if (!email.trim()) return "Email is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return "";
  };

  const validatePhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    if (!cleaned) return "Phone number is required";
    if (cleaned.length !== 10) return "Please enter a valid 10-digit phone number";
    if (!cleaned.match(/^[6-9]/)) return "Please enter a valid Indian mobile number";
    return "";
  };

  // Real-time validation
  const handleFieldChange = (field: string, value: string) => {
    let processedValue = value;
    
    // Apply phone masking
    if (field === 'phone') {
      processedValue = formatPhoneNumber(value);
    }
    
    setFormData(prev => ({ ...prev, [field]: processedValue }));
    
    // Clear previous error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
    
    // Real-time validation for better UX
    let error = '';
    if (field === 'name' && value.trim()) {
      error = validateName(value);
    } else if (field === 'email' && value.trim()) {
      error = validateEmail(value);
    } else if (field === 'phone' && value.trim()) {
      error = validatePhone(value);
    }
    
    if (error) {
      setFormErrors(prev => ({ ...prev, [field]: error }));
    }
  };

  // Function to initiate PayU payment
  const initiatePayUPayment = async () => {
    try {
      // Call Supabase Edge Function for payment initiation
      const { callEdgeFunction } = await import('@/lib/edgeFunctionClient');
      const result = await callEdgeFunction('payment', {
        action: 'initiate',
        name: formData.name,
        email: formData.email,
        phone: formData.phone.replace(/\s/g, ''),
      });

      // Debug logging
      console.log('💳 Payment Response:', result);
      console.log('💳 Payment URL:', result.paymentUrl);
      console.log('💳 Form Data Keys:', result.formData ? Object.keys(result.formData) : 'No formData');

      if (result.success) {
        // IMPORTANT: Use server-side redirect for more reliable PayU redirection
        // This avoids client-side form submission issues and ensures proper redirection
        if (result.redirectUrl) {
          console.log('💳 Using server-side redirect for PayU payment');
          console.log('💳 Redirect URL:', result.redirectUrl);
          // Direct navigation to server-side redirect endpoint
          window.location.href = result.redirectUrl;
          return; // Exit early to prevent form submission below
        }
        
        // Fallback: Create and submit form to PayU (only if server redirect not available)
        console.log('💳 Fallback: Using client-side form submission');
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = result.paymentUrl;
        form.style.display = 'none';
        form.target = '_self'; // Ensure same window navigation
        form.id = 'payuPaymentForm';
        
        console.log('💳 Form Action Set To:', form.action);
        console.log('💳 Expected URL should contain: payu.in/_payment');

        // Add all form fields
        Object.keys(result.formData).forEach(key => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = result.formData[key];
          form.appendChild(input);
          console.log(`💳 Added Field: ${key} = ${key === 'hash' ? '[HIDDEN]' : result.formData[key]}`);
        });

        document.body.appendChild(form);
        console.log('💳 Submitting Form to PayU...');
        console.log('💳 Final form.action before submit:', form.action);
        
        // Submit form immediately without delay
        form.submit();
      } else {
        throw new Error(result.error || 'Failed to initiate payment');
      }
    } catch (error: any) {
      console.error('Payment initiation error:', error);
      toast({
        title: "Payment Error",
        description: error.message || "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  // Show sticky CTA after scrolling
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > window.innerHeight * 0.25;
      setShowStickyCTA(scrolled);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const errors: {[key: string]: string} = {};
    errors.name = validateName(formData.name);
    errors.email = validateEmail(formData.email);
    errors.phone = validatePhone(formData.phone);
    
    setFormErrors(errors);
    
    // Check if there are any validation errors
    const hasErrors = Object.values(errors).some(error => error !== '');
    if (hasErrors) {
      toast({
        title: "Please fix the errors",
        description: "Check the highlighted fields and try again.",
        variant: "destructive",
      });
      return;
    }
    
    // reCAPTCHA check removed as requested
    
    setIsSubmitting(true);

    try {
      // Submit to Zoho CRM first
      const zohoFormData = {
        ...formData,
        serviceType: 'Webinar Registration',
        amount: '₹99',
        webinarType: 'Home Buying Webinar + FREE Consultation'
      };
      
      const zohoResult = await submitToZoho(zohoFormData, FORM_TYPES.WEBINAR_REGISTRATION);
      
      if (zohoResult.success) {
        // Initiate PayU payment
        await initiatePayUPayment();
      } else {
        throw new Error(zohoResult.error || 'Failed to submit to CRM');
      }
    } catch (error: any) {
      console.error('Form submission error:', error);
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  // Countdown timer effect
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  // Format time for display
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;


  return (
    <>
      <Helmet>
        <title>{campaignContent.headline} | Relai</title>
        <meta 
          name="description" 
          content={`${campaignContent.copy} Join our exclusive webinar for just ₹99 and get a FREE one-on-one expert consultation included.`}
        />
        <meta name="keywords" content="home buying webinar, property investment, real estate consultation, home buying guide, property legal verification, GRID score, Hyderabad real estate" />
        
        {/* Open Graph Tags */}
        <meta property="og:title" content={`${campaignContent.headline} | Relai`} />
        <meta property="og:description" content={`${campaignContent.copy} Join our exclusive webinar for just ₹99 and get FREE expert consultation.`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://www.relai.world/webinar" />
        <meta property="og:image" content="https://www.relai.world/assets/webinar-preview.jpg" />
        <meta property="og:site_name" content="Relai - For Right Home" />
        
        {/* Twitter Card Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${campaignContent.headline} | Relai`} />
        <meta name="twitter:description" content={`${campaignContent.copy} Join our exclusive webinar for ₹99 + FREE consultation.`} />
        <meta name="twitter:image" content="https://www.relai.world/assets/webinar-preview.jpg" />
        
        {/* Additional SEO */}
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.relai.world/webinar" />
        <meta name="author" content="Relai" />
      </Helmet>
      
      <div className="min-h-screen py-16 md:py-24 pt-24" style={{background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)'}}>
        <Container>
        {/* Hero Section */}
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-[#3350a3] text-white px-4 py-2 text-sm">
            HOME BUYING WEBINAR - ₹99 + FREE 1:1
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-6">
            {campaignContent.headline}
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            {campaignContent.copy}
          </p>
          <div className="mb-6">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                <Calendar className="h-5 w-5 text-yellow-300" />
                <span className="text-white font-semibold">Dec 7th</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                <Clock className="h-5 w-5 text-blue-400" />
                <span className="text-white font-semibold">11:00 AM to 12:30 PM</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-400" />
              <span className="text-gray-300">45+ Data Points Covered</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-400" />
              <span className="text-gray-300">Interactive Q&A Session</span>
            </div>
          </div>
        </div>

        {/* Sticky CTA */}
        {showStickyCTA && (
          <div className="fixed top-4 right-4 z-50 lg:block hidden">
            <Button 
              onClick={() => document.getElementById('webinar-registration-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] hover:from-[#284080] hover:to-[#3a4fa3] text-white shadow-lg"
              data-testid="sticky-cta-button"
            >
              <Phone className="mr-2 h-4 w-4" />
              Join Webinar - ₹99
            </Button>
          </div>
        )}

        {/* Mobile Sticky CTA */}
        {showStickyCTA && (
          <div className="fixed bottom-4 left-4 right-4 z-50 lg:hidden">
            <Button 
              onClick={() => document.getElementById('webinar-registration-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] hover:from-[#284080] hover:to-[#3a4fa3] text-white shadow-lg py-3"
              data-testid="sticky-cta-mobile"
            >
              <Phone className="mr-2 h-4 w-4" />
              Join Webinar - ₹99
            </Button>
          </div>
        )}

        {/* Countdown Timer and Special Offer */}
        <div className="mb-16">
          <Card className="max-w-4xl mx-auto border-2 border-yellow-400 bg-gradient-to-r from-yellow-50 to-orange-50">
            <CardContent className="p-8 text-center">
              <Badge className="mb-4 bg-red-600 text-white animate-pulse">
                🔥 LIMITED TIME SPECIAL OFFER 🔥
              </Badge>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">
                Early Bird Discount Expires Soon!
              </h3>
              <div className="flex justify-center items-center gap-4 mb-6">
                <div className="bg-red-600 text-white px-4 py-3 rounded-lg text-center min-w-[80px]">
                  <div className="text-2xl font-bold">{minutes.toString().padStart(2, '0')}</div>
                  <div className="text-xs">MINUTES</div>
                </div>
                <div className="text-2xl font-bold text-red-600">:</div>
                <div className="bg-red-600 text-white px-4 py-3 rounded-lg text-center min-w-[80px]">
                  <div className="text-2xl font-bold">{seconds.toString().padStart(2, '0')}</div>
                  <div className="text-xs">SECONDS</div>
                </div>
              </div>
              <p className="text-lg text-gray-700 mb-6">
                Join our exclusive webinar at <span className="font-bold text-green-600">90% OFF</span> + get <span className="font-bold text-blue-600">FREE consultation</span>!
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 45+ Data Points Section */}
        <div className="mb-16">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              45+ Data Points for Each Property
            </h2>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 mb-8">
              <p className="text-lg md:text-xl text-gray-200 leading-relaxed">
                It's <span className="font-bold text-yellow-300">45+ Data points for each property</span> you need to see before making a decision. From floor to ceiling height to Density, From Ground Vehicular Movement to Water & Air pollution, we cover <span className="font-bold text-yellow-300">45+ data points for each property</span> in this webinar.
              </p>
            </div>
            
            {/* Key Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-center">
                <Building className="h-8 w-8 text-yellow-300 mx-auto mb-3" />
                <h4 className="font-semibold text-white mb-2">Structural Analysis</h4>
                <p className="text-sm text-gray-300">Floor to ceiling height, construction quality</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-center">
                <MapPin className="h-8 w-8 text-yellow-300 mx-auto mb-3" />
                <h4 className="font-semibold text-white mb-2">Location Factors</h4>
                <p className="text-sm text-gray-300">Density, vehicular movement, accessibility</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-center">
                <AlertCircle className="h-8 w-8 text-yellow-300 mx-auto mb-3" />
                <h4 className="font-semibold text-white mb-2">Environmental Impact</h4>
                <p className="text-sm text-gray-300">Water & air pollution levels</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-center">
                <TrendingUp className="h-8 w-8 text-yellow-300 mx-auto mb-3" />
                <h4 className="font-semibold text-white mb-2">Investment Potential</h4>
                <p className="text-sm text-gray-300">Growth prospects, ROI analysis</p>
              </div>
            </div>

            {/* CTA to Book */}
            <Button 
              onClick={() => document.getElementById('webinar-registration-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold py-4 px-8 rounded-full text-lg shadow-lg transform hover:scale-105 transition-all"
              data-testid="main-cta-button"
            >
              <Calendar className="mr-2 h-5 w-5" />
              Join Webinar Now - ₹99 Only + FREE Consultation
            </Button>
          </div>
        </div>

        {/* Mid-page CTA with Trust Badges */}
        <div className="mb-16">
          <Card className="border-2 border-[#3350a3]/30 bg-gradient-to-br from-[#3350a3]/5 to-[#4a5fc4]/5">
            <CardContent className="p-8 text-center">
              <div className="mb-6">
                <Badge className="mb-4 bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] text-white">
                  LIMITED TIME OFFER
                </Badge>
                <h3 className="text-2xl font-bold mb-4">
                  Ready to Master Home Buying?
                </h3>
                <p className="text-gray-600 mb-6">
                  Join our comprehensive webinar and get personalized expert consultation absolutely FREE!
                </p>
              </div>

              {/* Trust Indicators */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="text-center">
                  <div className="flex justify-center mb-2">
                    <Star className="h-5 w-5 text-yellow-500 fill-current" />
                    <Star className="h-5 w-5 text-yellow-500 fill-current" />
                    <Star className="h-5 w-5 text-yellow-500 fill-current" />
                    <Star className="h-5 w-5 text-yellow-500 fill-current" />
                    <Star className="h-5 w-5 text-yellow-500 fill-current" />
                  </div>
                  <p className="text-sm font-semibold">500+ Happy Clients</p>
                  <p className="text-xs text-gray-600">Successful Home Purchases</p>
                </div>
                <div className="text-center">
                  <Building className="h-8 w-8 text-[#3350a3] mx-auto mb-2" />
                  <p className="text-sm font-semibold">45+ Data Points</p>
                  <p className="text-xs text-gray-600">Comprehensive Property Analysis</p>
                </div>
                <div className="text-center">
                  <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold">Money-Back Guarantee</p>
                  <p className="text-xs text-gray-600">If Not Completely Satisfied</p>
                </div>
              </div>

              {/* Price Comparison */}
              <div className="bg-white p-6 rounded-lg shadow-sm mb-6 max-w-md mx-auto">
                <div className="text-center">
                  <p className="text-gray-600 mb-2">Regular Webinar Fee</p>
                  <p className="text-2xl text-gray-400 line-through">₹999</p>
                  <p className="text-sm text-green-600 font-semibold mb-2">Early Bird Special</p>
                  <p className="text-4xl font-bold text-[#3350a3]">₹99</p>
                  <p className="text-xs text-gray-500 mt-2">Save 90% + FREE Consultation!</p>
                </div>
              </div>

              <Button 
                onClick={() => document.getElementById('webinar-registration-form')?.scrollIntoView({ behavior: 'smooth' })}
                size="lg"
                className="bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] hover:from-[#284080] hover:to-[#3a4fa3] text-white px-8 py-3"
                data-testid="mid-page-cta-button"
              >
                <Phone className="mr-2 h-5 w-5" />
                Join Webinar Now - ₹99 + FREE Consultation
              </Button>
            </CardContent>
          </Card>
        </div>

        <Separator className="my-16" />

        {/* Webinar Registration Form Section */}
        <div id="webinar-registration-form" className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Benefits Section */}
          <div>
            <div className="mb-8">
              <h3 className="text-2xl md:text-3xl font-bold mb-4 text-white">
                Join Our Exclusive Webinar!
              </h3>
              <p className="text-gray-300 mb-6">
                Reserve your spot in our comprehensive home buying webinar and receive a FREE personalized one-on-one consultation with our experts - absolutely no additional cost!
              </p>
            </div>

            <Card className="border-2 border-[#3350a3]/20">
              <CardContent className="p-6">
                <h4 className="font-bold text-lg mb-4 text-[#3350a3]">What's Included with Your Webinar Registration:</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    <span className="text-sm">Personalized property analysis & GRID Score review</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calculator className="h-5 w-5 text-blue-500" />
                    <span className="text-sm">Custom financial planning & affordability assessment</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-green-500" />
                    <span className="text-sm">Legal document verification checklist</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-red-500" />
                    <span className="text-sm">Area-specific insights & future growth analysis</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-purple-500" />
                    <span className="text-sm">Risk assessment & mitigation strategies</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-indigo-500" />
                    <span className="text-sm">45-60 minutes FREE consultation session</span>
                  </div>
                </div>
                
                <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-5 w-5 text-green-600" />
                    <span className="font-semibold text-green-800">Special Offer</span>
                  </div>
                  <p className="text-sm text-green-700">
                    Webinar fee only <span className="font-bold text-lg">₹99</span> + FREE consultation (worth ₹999)!
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Consultation Form */}
          <Card className="border-2 border-[#3350a3]">
            <CardHeader className="bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] text-white">
              <CardTitle className="text-center">
                Register for Webinar
              </CardTitle>
              <p className="text-center text-blue-100 text-sm">
                Join for ₹99 + Get FREE Expert Consultation
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name" className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#3350a3]" />
                    Full Name *
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    required
                    className={`mt-1 ${formErrors.name ? 'border-red-500 focus:ring-red-500' : ''}`}
                    data-testid="input-webinar-name"
                  />
                  {formErrors.name && (
                    <p className="text-red-500 text-xs mt-1" data-testid="error-name">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#3350a3]" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter your 10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    required
                    className={`mt-1 ${formErrors.phone ? 'border-red-500 focus:ring-red-500' : ''}`}
                    data-testid="input-webinar-phone"
                  />
                  {formErrors.phone && (
                    <p className="text-red-500 text-xs mt-1" data-testid="error-phone">
                      {formErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[#3350a3]" />
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    required
                    className={`mt-1 ${formErrors.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                    data-testid="input-webinar-email"
                  />
                  {formErrors.email && (
                    <p className="text-red-500 text-xs mt-1" data-testid="error-email">
                      {formErrors.email}
                    </p>
                  )}
                </div>




                <div className="pt-4">
                  <div className="flex items-center justify-between mb-4 p-3 bg-gray-50 rounded-lg" data-testid="webinar-price-display">
                    <span className="font-semibold">Webinar Fee:</span>
                    <div className="text-right">
                      <span className="text-gray-500 line-through text-sm" data-testid="price-original">₹999</span>
                      <span className="text-2xl font-bold text-[#3350a3] ml-2" data-testid="price-current">₹99</span>
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-[#3350a3] to-[#4a5fc4] hover:from-[#284080] hover:to-[#3a4fa3] text-white py-3 text-lg"
                    data-testid="button-register-webinar"
                  >
                    {isSubmitting ? (
                      <>
                        <Clock className="mr-2 h-5 w-5 animate-spin" />
                        Processing Payment...
                      </>
                    ) : (
                      <>
                        <Phone className="mr-2 h-5 w-5" />
                        Pay ₹99 & Join Webinar
                      </>
                    )}
                  </Button>
                  
                  <p className="text-xs text-gray-500 text-center mt-3">
                    * You'll receive a call within 24 hours to schedule your personalized session
                  </p>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Additional Information */}
        <div className="mt-16 text-center">
          <Card className="bg-gradient-to-br from-[#3350a3]/5 to-[#4a5fc4]/5 border-[#3350a3]/20">
            <CardContent className="p-8">
              <h3 className="text-xl font-bold mb-4">Why Choose Relai for Your Home Buying Journey?</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                <div className="text-center">
                  <Shield className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">Trusted Expertise</h4>
                  <p className="text-gray-600">Over 500+ successful home purchases guided in Hyderabad</p>
                </div>
                <div className="text-center">
                  <Calculator className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">GRID Score Technology</h4>
                  <p className="text-gray-600">Proprietary 23-factor analysis for every property</p>
                </div>
                <div className="text-center">
                  <Users className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">End-to-End Support</h4>
                  <p className="text-gray-600">From property search to final registration - we're with you</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Success Screen Modal */}
        {showSuccessScreen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card className="max-w-lg w-full mx-auto">
              <CardHeader className="text-center bg-gradient-to-r from-green-500 to-green-600 text-white relative">
                <Button
                  onClick={() => setShowSuccessScreen(false)}
                  className="absolute top-2 right-2 h-8 w-8 p-0 bg-white/20 hover:bg-white/30"
                  data-testid="close-success-screen"
                >
                  <X className="h-4 w-4" />
                </Button>
                <CheckCircle className="h-16 w-16 mx-auto mb-4" />
                <CardTitle className="text-2xl">Consultation Booked Successfully! 🎉</CardTitle>
                <p className="text-green-100 mt-2">
                  We've received your request and will contact you within 24 hours.
                </p>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="text-center">
                  <h3 className="text-lg font-semibold mb-2">What's Next?</h3>
                  <div className="text-sm text-gray-600 space-y-2">
                    <p>✅ Our expert will call you within 24 hours</p>
                    <p>✅ We'll schedule your FREE 45-60 minute consultation</p>
                    <p>✅ Get personalized advice for your home buying journey</p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-semibold text-center">Need Immediate Help?</h4>
                  
                  {/* WhatsApp CTA */}
                  <Button
                    onClick={() => {
                      const message = encodeURIComponent(
                        "Hi! I just booked a consultation through your webinar page. I'm interested in getting personalized home buying advice. Can you help me with my questions?"
                      );
                      window.open(`https://wa.me/919000000000?text=${message}`, '_blank');
                    }}
                    className="w-full bg-green-500 hover:bg-green-600 text-white py-3"
                    data-testid="whatsapp-cta-button"
                  >
                    <MessageCircle className="mr-2 h-5 w-5" />
                    Chat with us on WhatsApp
                  </Button>

                  {/* Add to Calendar */}
                  <Button
                    onClick={() => {
                      const webinarDate = new Date('2025-11-15T11:00:00');
                      const webinarEndDate = new Date('2025-11-15T12:30:00');
                      const event = {
                        title: "Relai Right Home Webinar - Home Buying Masterclass",
                        details: "Join our exclusive FREE right home webinar on home buying! Learn 45+ data points for making the right home purchase decision. Includes FREE consultation.",
                        start: webinarDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
                        end: webinarEndDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
                      };
                      const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${event.start}/${event.end}&details=${encodeURIComponent(event.details)}`;
                      window.open(googleCalendarUrl, '_blank');
                    }}
                    variant="outline"
                    className="w-full py-3"
                    data-testid="add-to-calendar-button"
                  >
                    <Calendar className="mr-2 h-5 w-5" />
                    Add Reminder to Calendar
                  </Button>
                </div>

                <div className="bg-[#3350a3]/10 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Phone className="h-5 w-5 text-[#3350a3]" />
                    <span className="font-semibold text-[#3350a3]">Your Consultation Details:</span>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><strong>Fee:</strong> ₹99 (90% off)</p>
                    <p><strong>Duration:</strong> 45-60 minutes</p>
                    <p><strong>Call Timeline:</strong> Within 24 hours</p>
                    <p><strong>Includes:</strong> Personalized property analysis, financial planning, and legal guidance</p>
                  </div>
                </div>

                <Button
                  onClick={() => setShowSuccessScreen(false)}
                  variant="outline"
                  className="w-full"
                  data-testid="continue-browsing-button"
                >
                  Continue Browsing
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </Container>
    </div>
    
    {/* Thank You Modal */}
    <Dialog open={showThankYouModal} onOpenChange={setShowThankYouModal}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <MessageCircle className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold text-gray-900">
            Message Sent Successfully!
          </DialogTitle>
          <DialogDescription className="text-gray-600 mt-2">
            Thank you for contacting us. We've received your message and our team will get back to you within 24 hours.
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-6">
          <Button 
            variant="outline" 
            className="w-full mb-3" 
            onClick={() => {
              // Go back to Contact Us (in this case, back to webinar page)
              window.history.pushState({}, '', '/webinar');
              setShowThankYouModal(false);
            }}
            data-testid="contact-us-form-button"
          >
            Contact Us Form
          </Button>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-3">What's Next?</h4>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5">1</div>
                <span>Our customer support team will review your message</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5">2</div>
                <span>You'll receive a response within 24 hours</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5">3</div>
                <span>Check your email for our reply including next steps</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5">4</div>
                <span>For urgent matters, feel free to call us directly</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2 mt-4">
            <Button 
              className="flex-1 bg-[#3350a3] hover:bg-[#284080] text-white"
              onClick={() => {
                window.location.href = '/properties';
              }}
              data-testid="explore-properties-button"
            >
              Explore Properties
            </Button>
            
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => {
                // Chat with AI Assistant functionality
                window.location.href = '/ai-assistant';
              }}
              data-testid="chat-ai-assistant-button"
            >
              Chat with AI Assistant
            </Button>
          </div>
          
          <div className="text-center text-sm text-gray-500 mt-4">
            <p>Need help? Contact our support team at <span className="text-[#3350a3]">support@relai.world</span> or call <span className="text-[#3350a3]">+91 98765 43210</span></p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default WebinarPage;