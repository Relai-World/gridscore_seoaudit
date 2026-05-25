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
  Building,
  Zap,
  Star,
  MessageCircle,
  Calendar,
  X
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const FreeWebinarPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: ""
  });
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(253835); // 2 days 22 hours 30 minutes 35 seconds
  const [showStickyCTA, setShowStickyCTA] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [campaignContent, setCampaignContent] = useState({
    headline: "Save Yourself From Regretting A Wrong Home Purchase",
    copy: "Price & location aren't enough. One wrong choice could cost you lakhs. It's 45+ Data points you need to consider to end up in right home. Join our exclusive live right home webinar and discover the real parameters."
  });
  const { toast } = useToast();
  
  // Campaign content mapping
  const campaignMapping = {
    'regret': {
      headline: "Save Yourself From Regretting A Wrong Home Purchase",
      copy: "Price & location aren't enough. One wrong choice could cost you lakhs. It's 45+ Data points you need to consider to end up in right home. Join our exclusive live right home webinar and discover the real parameters."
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
    
    setIsSubmitting(true);

    try {
      // Submit to Zoho CRM
      const zohoFormData = {
        ...formData,
        serviceType: 'Free Webinar Registration',
        amount: 'FREE',
        webinarType: 'Home Buying Webinar + FREE Consultation'
      };
      
      const zohoResult = await submitToZoho(zohoFormData, FORM_TYPES.WEBINAR_REGISTRATION);
      
      if (zohoResult.success) {
        setShowSuccessScreen(true);
        toast({
          title: "Registration Successful! 🎉",
          description: "Check your email for webinar details and joining link.",
        });
        
        // Reset form
        setFormData({
          name: "",
          phone: "",
          email: ""
        });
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
  const days = Math.floor(timeLeft / (24 * 60 * 60));
  const hours = Math.floor((timeLeft % (24 * 60 * 60)) / (60 * 60));
  const minutes = Math.floor((timeLeft % (60 * 60)) / 60);
  const seconds = timeLeft % 60;

  return (
    <>
      <Helmet>
        <title>{campaignContent.headline} | Relai</title>
        <meta 
          name="description" 
          content={`${campaignContent.copy} Join our exclusive FREE webinar and get expert consultation included at no cost.`}
        />
        <meta name="keywords" content="free home buying webinar, property investment, real estate consultation, home buying guide, property legal verification, GRID score, Hyderabad real estate" />
        
        {/* Open Graph Tags */}
        <meta property="og:title" content={`${campaignContent.headline} | Relai`} />
        <meta property="og:description" content={`${campaignContent.copy} Join our exclusive FREE webinar with expert consultation.`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://www.relai.world/webinar" />
        <meta property="og:image" content="https://www.relai.world/assets/webinar-preview.jpg" />
        <meta property="og:site_name" content="Relai - For Right Home" />
        
        {/* Twitter Card Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${campaignContent.headline} | Relai`} />
        <meta name="twitter:description" content={`${campaignContent.copy} Join our exclusive FREE webinar.`} />
        <meta name="twitter:image" content="https://www.relai.world/assets/webinar-preview.jpg" />
        
        {/* Additional SEO */}
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.relai.world/webinar" />
        <meta name="author" content="Relai" />
      </Helmet>
      
      <div className="min-h-screen py-16 md:py-24 pt-24 relative" style={{background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)'}}>
        {/* No UpSell Sticker */}
        <div className="fixed top-20 md:top-24 right-2 md:right-8 z-50">
          <div 
            className="relative bg-gradient-to-r from-green-500 via-green-400 to-green-600 text-white px-3 md:px-6 py-2 md:py-3 rounded-full shadow-2xl"
            style={{
              animation: 'stickerBounce 2s ease-in-out infinite, stickerWiggle 3s ease-in-out infinite',
              transform: 'rotate(12deg)',
            }}
          >
            <span className="font-bold text-sm md:text-lg tracking-wider drop-shadow-md">🎯 NO UPSELL 🎯</span>
            <div className="absolute -top-1 -right-1 h-3 md:h-4 w-3 md:w-4 bg-yellow-400 rounded-full animate-ping"></div>
            <div className="absolute -bottom-1 -left-1 h-2 md:h-3 w-2 md:w-3 bg-red-500 rounded-full animate-pulse"></div>
          </div>
        </div>
        
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes stickerBounce {
            0%, 100% {
              transform: translateY(0) rotate(12deg) scale(1);
            }
            25% {
              transform: translateY(-4px) rotate(14deg) scale(1.02);
            }
            50% {
              transform: translateY(-6px) rotate(10deg) scale(1.05);
            }
            75% {
              transform: translateY(-4px) rotate(8deg) scale(1.02);
            }
          }
          
          @keyframes stickerWiggle {
            0%, 100% {
              transform: rotate(12deg);
            }
            20% {
              transform: rotate(10deg);
            }
            40% {
              transform: rotate(14deg);
            }
            60% {
              transform: rotate(11deg);
            }
            80% {
              transform: rotate(13deg);
            }
          }
          
          @media (max-width: 640px) {
            @keyframes stickerBounce {
              0%, 100% {
                transform: translateY(0) rotate(12deg) scale(0.9);
              }
              50% {
                transform: translateY(-3px) rotate(10deg) scale(0.95);
              }
            }
          }
        ` }} />
        
        <Container>
        {/* Hero Section */}
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-yellow-400 text-gray-900 px-4 md:px-6 py-2 md:py-3 text-sm md:text-base font-semibold">
            <Calendar className="h-5 w-5 mr-2 inline" />
            Join FREE Webinar + Consultation
          </Badge>
          <h1 className="text-2xl md:text-5xl font-bold text-white mb-6">
            {campaignContent.headline}
          </h1>
          <p className="text-base md:text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            {campaignContent.copy}
          </p>
          <div className="mb-6">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                <Calendar className="h-5 w-5 text-yellow-300" />
                <span className="text-white font-semibold">7th December</span>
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
              <span className="text-sm md:text-base text-gray-300">45+ Data Points Covered</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-400" />
              <span className="text-sm md:text-base text-gray-300">Interactive Q&A Session</span>
            </div>
          </div>
        </div>

        {/* Sticky CTA */}
        {showStickyCTA && (
          <div className="fixed top-4 right-4 z-50 lg:block hidden">
            <Button 
              onClick={() => document.getElementById('register-form-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg"
              data-testid="sticky-cta-button"
            >
              <Phone className="mr-2 h-4 w-4" />
              Join FREE Webinar
            </Button>
          </div>
        )}

        {/* Mobile Sticky CTA */}
        {showStickyCTA && (
          <div className="fixed bottom-4 left-4 right-4 z-50 lg:hidden">
            <Button 
              onClick={() => document.getElementById('register-form-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg py-3"
              data-testid="sticky-cta-mobile"
            >
              <Phone className="mr-2 h-4 w-4" />
              Join FREE Webinar
            </Button>
          </div>
        )}

        {/* Combined Countdown Timer and Trust Badges Card */}
        <div className="mb-16">
          <Card className="max-w-5xl mx-auto bg-white">
            <CardContent className="p-4 md:p-8">
              {/* Timer Section */}
              <div className="text-center mb-8">
                <Badge className="mb-4 bg-red-600 text-white animate-pulse">
                  🔥 LIMITED TIME SPECIAL OFFER 🔥
                </Badge>
                <h3 className="text-xl md:text-3xl font-bold text-gray-800 mb-4">
                  Early Bird Discount Expires Soon!
                </h3>
                <div className="flex justify-center items-center gap-1 md:gap-3 mb-6">
                  <div className="bg-red-600 text-white px-2 md:px-3 py-1 md:py-2 rounded-lg text-center min-w-[50px] md:min-w-[70px]">
                    <div className="text-lg md:text-2xl font-bold">{days.toString().padStart(2, '0')}</div>
                    <div className="text-[10px] md:text-xs">DAYS</div>
                  </div>
                  <div className="text-sm md:text-xl font-bold text-red-600">:</div>
                  <div className="bg-red-600 text-white px-2 md:px-3 py-1 md:py-2 rounded-lg text-center min-w-[50px] md:min-w-[70px]">
                    <div className="text-lg md:text-2xl font-bold">{hours.toString().padStart(2, '0')}</div>
                    <div className="text-[10px] md:text-xs">HOURS</div>
                  </div>
                  <div className="text-sm md:text-xl font-bold text-red-600">:</div>
                  <div className="bg-red-600 text-white px-2 md:px-3 py-1 md:py-2 rounded-lg text-center min-w-[50px] md:min-w-[70px]">
                    <div className="text-lg md:text-2xl font-bold">{minutes.toString().padStart(2, '0')}</div>
                    <div className="text-[10px] md:text-xs">MINUTES</div>
                  </div>
                  <div className="text-sm md:text-xl font-bold text-red-600">:</div>
                  <div className="bg-red-600 text-white px-2 md:px-3 py-1 md:py-2 rounded-lg text-center min-w-[50px] md:min-w-[70px]">
                    <div className="text-lg md:text-2xl font-bold">{seconds.toString().padStart(2, '0')}</div>
                    <div className="text-[10px] md:text-xs">SECONDS</div>
                  </div>
                </div>
                <p className="text-sm md:text-lg text-gray-700 mb-2">
                  Join our exclusive webinar at <span className="font-bold text-green-600">100% OFF</span> + get <span className="font-bold text-blue-600">FREE consultation</span>!
                </p>
              </div>

              <Separator className="my-6" />

              {/* Trust and Features Section */}
              <div className="text-center">
                <Badge className="mb-4 bg-gradient-to-r from-green-600 to-green-700 text-white">
                  LIMITED TIME - 100% FREE
                </Badge>
                <h3 className="text-xl md:text-2xl font-bold mb-4">
                  Ready to Master Home Buying?
                </h3>
                <p className="text-gray-600 mb-6">
                  Join our comprehensive webinar and get personalized expert consultation absolutely FREE!
                </p>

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
                    <p className="text-sm font-semibold">Post one-on-one free Relai expert session</p>
                    <p className="text-xs text-gray-600">Personalized Consultation</p>
                  </div>
                </div>

                {/* Price Comparison */}
                <div className="bg-gray-50 p-6 rounded-lg mb-6 max-w-md mx-auto">
                  <div className="text-center">
                    <p className="text-gray-600 mb-2">Regular Webinar Fee</p>
                    <p className="text-2xl text-gray-400 line-through">₹999</p>
                    <p className="text-sm text-green-600 font-semibold mb-2">Limited Time Special</p>
                    <p className="text-4xl font-bold text-green-600">FREE</p>
                    <p className="text-xs text-gray-500 mt-2">100% OFF + FREE Consultation!</p>
                  </div>
                </div>

                <Button 
                  onClick={() => document.getElementById('register-form-card')?.scrollIntoView({ behavior: 'smooth' })}
                  size="lg"
                  className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-8 py-3"
                  data-testid="mid-page-cta-button"
                >
                  <Phone className="mr-2 h-5 w-5" />
                  Join FREE Webinar + Consultation
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 45+ Data Points Section */}
        <div className="mb-16">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-2xl md:text-4xl font-bold text-white mb-8">
              45+ Data Points for Each Property
            </h2>
          </div>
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
                Reserve your spot in our comprehensive home buying webinar and receive a FREE personalized one-on-one consultation with our experts - absolutely no cost!
              </p>
            </div>

            <Card className="border-2 border-[#3350a3]/20">
              <CardContent className="p-6">
                <h4 className="font-bold text-lg mb-4 text-[#3350a3]">What's Included with Your FREE Webinar Registration:</h4>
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
                    Webinar completely <span className="font-bold text-lg">FREE</span> + FREE consultation (worth ₹999)!
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Consultation Form */}
          <Card id="register-form-card" className="border-2 border-green-600">
            <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white">
              <CardTitle className="text-center">
                Register for FREE Webinar
              </CardTitle>
              <p className="text-center text-green-100 text-sm">
                100% FREE + Expert Consultation Included
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name" className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-green-600" />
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
                    <Phone className="h-4 w-4 text-green-600" />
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
                    <Mail className="h-4 w-4 text-green-600" />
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
                  <div className="flex items-center justify-between mb-4 p-3 bg-green-50 rounded-lg" data-testid="webinar-price-display">
                    <span className="font-semibold">Webinar Fee:</span>
                    <div className="text-right">
                      <span className="text-gray-500 line-through text-sm" data-testid="price-original">₹999</span>
                      <span className="text-2xl font-bold text-green-600 ml-2" data-testid="price-current">FREE</span>
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white py-3 text-lg"
                    data-testid="button-register-webinar"
                  >
                    {isSubmitting ? (
                      <>
                        <Clock className="mr-2 h-5 w-5 animate-spin" />
                        Registering...
                      </>
                    ) : (
                      <>
                        <Phone className="mr-2 h-5 w-5" />
                        Register for FREE Webinar
                      </>
                    )}
                  </Button>
                  
                  <p className="text-xs text-gray-500 text-center mt-3">
                    * You'll receive a call within 24 hours after webinar to schedule your personalized session
                  </p>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Additional Information */}
        <div className="mt-16 text-center">
          <Card className="bg-gradient-to-br from-[#3350a3]/5 to-[#4a5fc4]/5 border-[#3350a3]/20">
            <CardContent className="p-4 md:p-8">
              <h3 className="text-xl font-bold mb-4">Why Choose Relai for Your Home Buying Journey?</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                <div className="text-center">
                  <Shield className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">Trusted Expertise</h4>
                  <p className="text-gray-600">Over 500+ successful home purchases guided in Hyderabad</p>
                </div>
                <div className="text-center">
                  <Calculator className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">Unbiased Property Matching</h4>
                  <p className="text-gray-600">We Help in Finding Your Right Home From 1200+ properties</p>
                </div>
                <div className="text-center">
                  <Users className="h-12 w-12 text-[#3350a3] mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">End-to-End Support</h4>
                  <p className="text-gray-600">From property search to livingggggg</p>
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
                <CardTitle className="text-2xl">Registration Successful! 🎉</CardTitle>
                <p className="text-green-100 mt-2">
                  We've received your registration and will contact you within 24 hours.
                </p>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="text-center">
                  <h3 className="text-lg font-semibold mb-2">What's Next?</h3>
                  <div className="text-sm text-gray-600 space-y-2">
                    <p>✅ Join Our WhatsApp Group to get Webinar Details</p>
                    <p>✅ Our expert will call you within 24 hours</p>
                    <p>✅ We'll Schedule your FREE 45-60 minute consultation POST Webinar</p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-semibold text-center">To Get All Webinar Details, Please join the below WhatsApp Group</h4>
                  
                  {/* WhatsApp CTA */}
                  <Button
                    onClick={() => {
                      window.open('https://chat.whatsapp.com/EFdEYq58qH47uRbbTuPf2R?mode=ems_wa_t', '_blank');
                    }}
                    className="w-full bg-green-500 hover:bg-green-600 text-white py-3"
                    data-testid="whatsapp-cta-button"
                  >
                    <MessageCircle className="mr-2 h-5 w-5" />
                    Join Our WhatsApp Group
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

export default FreeWebinarPage;