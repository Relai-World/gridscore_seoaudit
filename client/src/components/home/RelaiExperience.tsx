import { Check, MessageSquare, Phone, Handshake, Search, Route, ClipboardCheck, Shield, FileText, Banknote, FileSignature, UserCheck2, Home, ArrowRight, Users, Calendar, Clock, Bot, Zap, Brain } from "lucide-react";
import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { calendarService, TimeSlot } from "@/utils/calendarService";
import { useRecaptcha } from "@/hooks/useRecaptcha";

export default function RelaiExperience() {
  const [showEndToEndProcess, setShowEndToEndProcess] = useState(false);
  const [showExpertSessionForm, setShowExpertSessionForm] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const endToEndProcessRef = useRef<HTMLDivElement>(null);

  // reCAPTCHA hook (v2 visible widget)
  const { renderRecaptcha, resetRecaptcha, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();

  // Render reCAPTCHA when modal opens
  useEffect(() => {
    if (showExpertSessionForm && isConfigured) {
      const timer = setTimeout(() => {
        renderRecaptcha('expert-session-recaptcha-container');
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showExpertSessionForm, isConfigured, renderRecaptcha]);
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    date: undefined as Date | undefined,
    time: "",
    recaptcha: ""
  });
  
  const [availableTimeSlots, setAvailableTimeSlots] = useState<TimeSlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  
  const [formErrors, setFormErrors] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    recaptcha: ""
  });
  
  // Validation functions
  const validateName = (name: string) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    return "";
  };
  
  const validatePhone = (phone: string) => {
    if (!phone.trim()) return "Phone number is required";
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) return "Please enter a valid 10-digit Indian mobile number";
    return "";
  };
  
  const validateEmail = (email: string) => {
    if (!email.trim()) return "Email is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return "";
  };
  
  const validateForm = () => {
    const nameError = validateName(formData.name);
    const phoneError = validatePhone(formData.phone);
    const emailError = validateEmail(formData.email);
    const dateError = !formData.date ? "Date is required" : "";
    const timeError = !formData.time ? "Time is required" : "";
    const recaptchaError = isConfigured && !isRecaptchaVerified ? "Please complete the security verification" : "";
    
    setFormErrors({
      name: nameError,
      phone: phoneError,
      email: emailError,
      date: dateError,
      time: timeError,
      recaptcha: recaptchaError
    });
    
    return !nameError && !phoneError && !emailError && !dateError && !timeError && !recaptchaError;
  };
  
  // Load available time slots when date changes
  const loadAvailableTimeSlots = async (selectedDate: Date) => {
    setIsLoadingSlots(true);
    try {
      const slots = await calendarService.getAvailableTimeSlots(selectedDate);
      setAvailableTimeSlots(slots);
    } catch (error) {
      console.error('Error loading time slots:', error);
      // Fallback to all slots available
      setAvailableTimeSlots([]);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleSubmit = async (event?: React.FormEvent | React.MouseEvent) => {
    // Prevent default form submission
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (validateForm()) {
      try {
        // reCAPTCHA verification is now handled in submitToZoho function
        console.log('🚀 RelaiExperience: handleSubmit called - processing expert session booking...');
        // Create calendar event first
        if (formData.date && formData.time) {
          const { start, end } = calendarService.parseTimeSlotToDateTime(formData.date, formData.time);
          const calendarResult = await calendarService.createAppointment({
            title: `Expert Property Session - ${formData.name}`,
            start,
            end,
            attendeeEmail: formData.email,
            attendeeName: formData.name,
            description: `Property expert consultation scheduled via Relai platform. Contact: ${formData.phone}`
          });
          
          if (calendarResult.success) {
            console.log('Calendar event created:', calendarResult.eventId);
          } else {
            console.warn('Failed to create calendar event:', calendarResult.error);
          }
        }
        
        // Submit to Zoho CRM
        const zohoResult = await submitToZoho({
          ...formData,
          appointmentDate: formData.date?.toISOString(),
          appointmentTime: formData.time
        }, FORM_TYPES.EXPERT_CONSULTATION);
        
        if (zohoResult.success) {
          console.log('Expert consultation request submitted to Zoho CRM successfully');
        } else {
          console.warn('Failed to submit to Zoho CRM:', zohoResult.error);
        }
        
        // Redirect to thank you page
        console.log('🎉 Redirecting to thank you page...');
        window.location.href = "/thank-you-expertsession";
      } catch (error) {
        console.error('Error during expert consultation form submission:', error);
        // Still redirect for consistent UX
        console.log('🎉 Redirecting to thank you page...');
        window.location.href = "/thank-you-expertsession";
      }
    }
  };

  // Handle scrolling to the process section when it becomes visible
  useEffect(() => {
    if (showEndToEndProcess && endToEndProcessRef.current) {
      setTimeout(() => {
        endToEndProcessRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 100); // Small timeout to ensure the DOM has updated
    }
  }, [showEndToEndProcess]);

  // End-to-End Process steps with icons
  const processSteps = [
    {
      icon: <Search className="h-8 w-8 text-white" />,
      title: "Curated Property Recommendations",
      description: "We begin by understanding your requirements and shortlist 1 to 3 properties that best match your needs."
    },
    {
      icon: <Route className="h-8 w-8 text-white" />,
      title: "Property Visits & Virtual Tours",
      description: "Our team arranges physical site visits for you. If you're an NRI, we also provide live video tours so you can explore the properties remotely."
    },
    {
      icon: <ClipboardCheck className="h-8 w-8 text-white" />,
      title: "Property Selection",
      description: "Once you've reviewed the options, you finalize the property that suits you best."
    },
    {
      icon: <Shield className="h-8 w-8 text-white" />,
      title: "Legal Due Diligence",
      description: "We conduct a comprehensive legal verification of the property through authorized third-party legal firms and share the documentation with you."
    },
    {
      icon: <Banknote className="h-8 w-8 text-white" />,
      title: "Home Loan Assistance",
      description: "If you're planning to purchase the property through a loan, we handle the entire loan application and processing on your behalf."
    },
    {
      icon: <FileText className="h-8 w-8 text-white" />,
      title: "Token Payment",
      description: "You proceed with paying the token amount to reserve the property."
    },
    {
      icon: <FileSignature className="h-8 w-8 text-white" />,
      title: "Agreement of Sale (AOS)",
      description: "We walk you through the Agreement of Sale, explain all key details, and assist with the signing process."
    },
    {
      icon: <UserCheck2 className="h-8 w-8 text-white" />,
      title: "Property Registration Support",
      description: "One of our dedicated executives will accompany you to the Sub-Registrar Office to support you throughout the registration process."
    },
    {
      icon: <Handshake className="h-8 w-8 text-white" />,
      title: "Post-Purchase Assistance",
      description: "Our support doesn't end at registration. We provide continued assistance with any post-purchase requirements."
    }
  ];

  return (
    <section className="py-8 md:py-12">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <span className="inline-block text-xs font-semibold tracking-widest text-[#3350a3] uppercase bg-[#3350a3]/10 px-3 py-1 rounded-full mb-3">How it works</span>
          <h2 className="text-2xl md:text-4xl font-bold text-gray-900">The Relai Experience</h2>
          <div className="mt-3 flex justify-center">
            <motion.div
              className="h-1 w-16 bg-gradient-to-r from-[#3350a3] to-[#3350a3] rounded-full"
              initial={{ width: 0 }}
              animate={{ width: 64 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            />
          </div>
        </motion.div>
        

        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1: AI Property Match Making */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ scale: 1.03 }}
            className="h-full"
          >
            <Card className="shadow-lg h-full border-t-4 border-t-[#3350a3] hover:shadow-xl transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex justify-center mb-6">
                  <motion.div 
                    className="bg-gradient-to-r from-[#3350a3] to-[#3350a3] bg-opacity-10 rounded-full p-4 w-16 h-16 flex items-center justify-center"
                    whileHover={{ rotate: 5 }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <Bot className="h-8 w-8 text-white" />
                  </motion.div>
                </div>
                
                <h3 className="text-xl font-semibold mb-3 text-center">AI Property Match Making</h3>
                
                <p className="text-gray-600 mb-6 text-center">
                  Experience intelligent property assistance with our AI-powered bots available on both web and WhatsApp. Get instant responses, property recommendations, and expert guidance 24/7 to help you find your right home.
                </p>
                
                <div className="space-y-3 mb-6">
                  {/* AI Chat Web Bot Button */}
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Link href="/chat-bot">
                      <Button 
                        className="w-full bg-gradient-to-r from-[#3350a3] to-[#3350a3] hover:bg-[#3350a3] text-white group"
                      >
                        <Brain className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                        AI Chat
                      </Button>
                    </Link>
                  </motion.div>

                  {/* WhatsApp AI Bot Button */}
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button 
                      className="w-full bg-[#4A9B8E] hover:bg-[#3A7A6F] text-white group"
                      onClick={() => window.open("https://wa.me/917331112955", "_blank")}
                    >
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform"
                        viewBox="0 0 24 24"
                        fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      AI Relai Genie
                    </Button>
                  </motion.div>
                </div>
                
                <div className="flex flex-wrap gap-2 justify-center">
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Zap size={12} className="text-[#3350a3]" />
                      Instant Response
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Clock size={12} className="text-[#3350a3]" />
                      24/7 Available
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Brain size={12} className="text-[#3350a3]" />
                      Smart AI
                    </Badge>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          
          {/* Step 2: Expert Property Guidance */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ scale: 1.03 }}
            className="h-full"
          >
            <Card className="shadow-lg h-full border-t-4 border-t-[#3350a3] hover:shadow-xl transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex justify-center mb-6">
                  <motion.div 
                    className="bg-gradient-to-r from-[#3350a3] to-[#3350a3] bg-opacity-10 rounded-full p-4 w-16 h-16 flex items-center justify-center"
                    whileHover={{ rotate: 5 }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2, delay: 0.3 }}
                  >
                    <Home className="h-8 w-8 text-white" />
                  </motion.div>
                </div>
                
                <h3 className="text-xl font-semibold mb-3 text-center">Expert Property Guidance</h3>
                
                <p className="text-gray-600 mb-6 text-center">
                  Consult with our certified real estate experts to find the perfect property that matches your needs and budget with personalized advice expert local market insights, end-to-end buying assistance, and complete post-purchase support.
                </p>
                
                <div className="space-y-3 mb-6">
                  {/* Book Expert Session Button - Show Contact Form */}
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button 
                      className="w-full bg-gradient-to-r from-[#3350a3] to-[#3350a3] hover:bg-[#3350a3] text-white group"
                      onClick={() => setShowExpertSessionForm(true)}
                    >
                      <Phone className="h-4 w-4 mr-2 group-hover:rotate-12 transition-transform" />
                      Book a free expert session
                    </Button>
                  </motion.div>
                  
                  {/* WhatsApp Button */}
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button 
                      className="w-full bg-[#4A9B8E] hover:bg-[#3A7A6F] text-white group"
                      onClick={() => window.open("https://wa.me/917331112955", "_blank")}
                    >
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform"
                        viewBox="0 0 24 24"
                        fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      AI Relai Genie
                    </Button>
                  </motion.div>
                </div>
                
                <div className="flex flex-wrap gap-2 justify-center">
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Free Consultation
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      No Pressure
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Expert Advice
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Zero Spam
                    </Badge>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          
          {/* Step 3: End-to-End Process Support */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ scale: 1.03 }}
            className="h-full"
          >
            <Card className="shadow-lg h-full border-t-4 border-t-[#3350a3] hover:shadow-xl transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex justify-center mb-6">
                  <motion.div 
                    className="bg-gradient-to-r from-[#3350a3] to-[#3350a3] bg-opacity-10 rounded-full p-4 w-16 h-16 flex items-center justify-center"
                    whileHover={{ rotate: 5 }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2, delay: 0.6 }}
                  >
                    <ClipboardCheck className="h-8 w-8 text-white" />
                  </motion.div>
                </div>
                
                <h3 className="text-xl font-semibold mb-3 text-center">End-to-End Process Support</h3>
                
                <p className="text-gray-600 mb-6 text-center">
                  At relai, we guide you through every step of the property buying journey—from personalized property shortlisting and legal checks to loan assistance, registration, and post-purchase support.
                </p>
                
                <motion.div 
                  whileHover={{ scale: 1.02 }} 
                  whileTap={{ scale: 0.98 }}
                  className="mb-6"
                >
                  <Button 
                    variant="default" 
                    className="w-full bg-gradient-to-r from-[#3350a3] to-[#3350a3] hover:bg-[#3350a3] text-white group"
                    onClick={() => setShowEndToEndProcess(!showEndToEndProcess)}
                  >
                    <ArrowRight className="h-4 w-4 mr-2 group-hover:translate-x-1 transition-transform" />
                    End-to-End process
                  </Button>
                </motion.div>
                
                <div className="flex flex-wrap gap-2 justify-center">
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Full Support
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Legal Assistance
                    </Badge>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }}>
                    <Badge variant="outline" className="bg-[#F5F5DC] px-3 py-1 rounded flex items-center gap-1">
                      <Check size={12} className="text-[#3350a3]" />
                      Loan Guidance
                    </Badge>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        
        
        {/* End-to-End Process Workflow - Only visible when button is clicked */}
        {showEndToEndProcess && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            ref={endToEndProcessRef} 
            className="mt-8 bg-white rounded-lg p-6 shadow-lg border border-[#F2F2F2]"
          >
            <h3 className="text-2xl font-bold text-center mb-8">Our End-to-End Process</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {processSteps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  whileHover={{ y: -5, shadow: "lg" }}
                  className="border border-[#F2F2F2] rounded-lg p-5 bg-white shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-center mb-4">
                    <motion.div 
                      className="p-3 bg-gradient-to-r from-[#3350a3] to-[#3350a3] bg-opacity-10 rounded-full mr-4"
                      whileHover={{ rotate: 5 }}
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ repeat: Infinity, duration: 2, delay: index * 0.2 }}
                    >
                      {step.icon}
                    </motion.div>
                    <div className="flex items-center">
                      <h4 className="font-semibold text-lg text-[#3350a3]">Step {index + 1}</h4>
                    </div>
                  </div>
                  <h5 className="text-md font-medium mb-2 text-[#2C2C2E]">{step.title.split(':')[1]}</h5>
                  <p className="text-gray-600 text-sm">{step.description}</p>
                  
                  {/* Add a visual connector between steps */}
                  {index < processSteps.length - 1 && (
                    <div className="flex justify-center mt-4 md:hidden">
                      <motion.div
                        animate={{ y: [0, 5, 0] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                      >
                        <ArrowRight className="h-6 w-6 text-[#3350a3]" />
                      </motion.div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
            
            <div className="mt-8 flex justify-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  variant="outline" 
                  className="border-[#3350a3] text-[#3350a3] hover:bg-gradient-to-r from-[#3350a3] to-[#3350a3] hover:text-white"
                  onClick={() => setShowEndToEndProcess(false)}
                >
                  Close
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}
        
      </Container>

      {/* Expert Session Form Dialog */}
      <Dialog open={showExpertSessionForm} onOpenChange={setShowExpertSessionForm}>
        <DialogContent
          className="sm:max-w-[600px] max-w-[95vw] mx-4 max-h-[95vh] overflow-y-auto"
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-900">
              Book Your Expert Session
            </DialogTitle>
            <p className="text-center text-gray-600 mt-2">
              Schedule a free consultation with our property experts
            </p>
          </DialogHeader>
          
          <div className="bg-green-50 p-4 rounded-lg border border-green-200 mb-6">
            <p className="text-center text-green-800 font-medium">
              Get personalized property guidance from certified experts
            </p>
            <p className="text-center text-green-600 text-sm mt-1">
              Our experts will help you navigate the property market and find your ideal investment.
            </p>
          </div>

          <form id="expert-consultation-form">
          <div className="space-y-4 px-1">
            <div>
              <Label htmlFor="session-name" className="flex items-center text-gray-700 mb-2">
                <Users className="h-4 w-4 mr-2 text-green-600" />
                Your Name
              </Label>
              <Input
                id="session-name"
                placeholder="Enter your full name"
                className={`w-full ${formErrors.name ? 'border-red-500' : ''}`}
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
              {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
            </div>

            <div>
              <Label htmlFor="session-phone" className="flex items-center text-gray-700 mb-2">
                <Phone className="h-4 w-4 mr-2 text-green-600" />
                WhatsApp Number
              </Label>
              <Input
                id="session-phone"
                placeholder="Enter your 10-digit mobile number"
                className={`w-full ${formErrors.phone ? 'border-red-500' : ''}`}
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
              {formErrors.phone && <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>}
              <p className="text-xs text-gray-500 mt-1">
                We'll send session details to this WhatsApp number
              </p>
            </div>

            <div>
              <Label htmlFor="session-email" className="flex items-center text-gray-700 mb-2">
                <MessageSquare className="h-4 w-4 mr-2 text-green-600" />
                Email Address
              </Label>
              <Input
                id="session-email"
                type="email"
                placeholder="Enter your email address"
                className={`w-full ${formErrors.email ? 'border-red-500' : ''}`}
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
              {formErrors.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
              <p className="text-xs text-gray-500 mt-1">
                We'll send session confirmation to this email
              </p>
            </div>

            <div className="mb-8">
              <Label className="flex items-center text-gray-700 mb-2">
                <Calendar className="h-4 w-4 mr-2 text-green-600" />
                Session Date
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full justify-start text-left font-normal ${formErrors.date ? 'border-red-500' : ''}`}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {formData.date ? format(formData.date, "PPP") : "Select a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 z-50" align="center" side="top" sideOffset={8}>
                  <CalendarComponent
                    mode="single"
                    selected={formData.date}
                    onSelect={(selectedDate) => {
                      setFormData({...formData, date: selectedDate, time: ''});
                      if (selectedDate) {
                        loadAvailableTimeSlots(selectedDate);
                      }
                    }}
                    initialFocus
                    disabled={(date) => {
                      // Disable past dates and Sundays only
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const compareDate = new Date(date);
                      compareDate.setHours(0, 0, 0, 0);
                      const dayOfWeek = date.getDay();
                      return compareDate < today || dayOfWeek === 0;
                    }}
                  />
                </PopoverContent>
              </Popover>
              {formErrors.date && <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>}
              <p className="text-xs text-gray-500 mt-1">
                Select any future date (excluding Sundays)
              </p>
            </div>

            <div>
              <Label htmlFor="session-time" className="flex items-center text-gray-700 mb-2">
                <Clock className="h-4 w-4 mr-2 text-green-600" />
                Session Time
              </Label>
              <select 
                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 ${formErrors.time ? 'border-red-500' : ''}`}
                value={formData.time}
                onChange={(e) => setFormData({...formData, time: e.target.value})}
                disabled={!formData.date || isLoadingSlots}
              >
                <option value="">
                  {isLoadingSlots ? 'Loading available slots...' : 'Select a time slot'}
                </option>
                {availableTimeSlots.map((slot) => (
                  <option 
                    key={slot.value} 
                    value={slot.value} 
                    disabled={!slot.available}
                    style={!slot.available ? { color: '#ccc' } : {}}
                  >
                    {slot.label}{!slot.available ? ' (Booked)' : ''}
                  </option>
                ))}
              </select>
              {formErrors.time && <p className="text-red-500 text-xs mt-1">{formErrors.time}</p>}
              <p className="text-xs text-gray-500 mt-1">
                Our property experts are available from 9 AM to 8 PM (IST)
                {formData.date && availableTimeSlots.length > 0 && (
                  <span className="block text-green-600">
                    {availableTimeSlots.filter(slot => slot.available).length} slots available
                  </span>
                )}
              </p>
            </div>

            {/* reCAPTCHA Security Verification */}
            {isConfigured && (
              <div className="space-y-2">
                <Label className="flex items-center text-gray-700 mb-2">
                  <Shield className="h-4 w-4 mr-2 text-green-600" />
                  Security Verification
                </Label>
                <div 
                  id="expert-session-recaptcha-container" 
                  className="flex justify-start mb-2"
                  data-testid="expert-session-recaptcha-widget"
                />
                {formErrors.recaptcha && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.recaptcha}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Please complete the security check above to proceed
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => setShowExpertSessionForm(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              >
                Schedule Session →
              </Button>
            </div>
          </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Success Message Dialog */}
      <Dialog open={showSuccessMessage} onOpenChange={setShowSuccessMessage}>
        <DialogContent className="sm:max-w-[400px] max-w-[90vw] mx-4">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-green-700">
              Session Scheduled Successfully!
            </DialogTitle>
          </DialogHeader>
          
          <div className="text-center py-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4"
            >
              <Check className="h-8 w-8 text-green-600" />
            </motion.div>
            
            <p className="text-gray-700 mb-2">
              Thank you for booking an expert session with us!
            </p>
            <p className="text-sm text-gray-600">
              Our property expert will contact you within 24 hours to confirm your session details.
            </p>
          </div>
          
          <div className="flex justify-center">
            <Button
              onClick={() => setShowSuccessMessage(false)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}