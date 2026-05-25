import { Plane, Building2, Shield, Phone, Globe, Video } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Users, Calendar, Clock } from "lucide-react";
import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import WhatsAppChatButton from "@/components/shared/WhatsAppChatButton";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { calendarService, TimeSlot } from "@/utils/calendarService";
import { useRecaptcha } from "@/hooks/useRecaptcha";

export default function NriPropertySection() {
  const [showAdvisoryForm, setShowAdvisoryForm] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  
  // reCAPTCHA integration
  const { renderRecaptcha, resetRecaptcha, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    date: undefined as Date | undefined,
    time: ""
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
  
  // Render reCAPTCHA widget when modal opens and reset when it closes
  useEffect(() => {
    if (showAdvisoryForm && isConfigured) {
      const timer = setTimeout(() => {
        renderRecaptcha('advisory-recaptcha');
      }, 100);
      return () => clearTimeout(timer);
    } else if (!showAdvisoryForm) {
      // Reset reCAPTCHA when dialog closes to prevent conflicts
      resetRecaptcha();
    }
  }, [showAdvisoryForm, isConfigured, renderRecaptcha, resetRecaptcha]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      try {
        // Create calendar event first
        if (formData.date && formData.time) {
          const { start, end } = calendarService.parseTimeSlotToDateTime(formData.date, formData.time);
          const calendarResult = await calendarService.createAppointment({
            title: `NRI Property Advisory Session - ${formData.name}`,
            start,
            end,
            attendeeEmail: formData.email,
            attendeeName: formData.name,
            description: `NRI property consultation scheduled via Relai platform. Contact: ${formData.phone}`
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
          appointmentTime: formData.time,
          recaptchaToken: recaptchaToken
        }, FORM_TYPES.NRI_ADVISORY);
        
        if (zohoResult.success) {
          console.log('NRI advisory request submitted to Zoho CRM successfully');
        } else {
          console.warn('Failed to submit to Zoho CRM:', zohoResult.error);
        }
        
        // Redirect to advisory process thank you page
        window.location.href = "/thank-you-advisoryprocess";
        
        setShowAdvisoryForm(false);
        // Reset form
        setFormData({ name: "", phone: "", email: "", date: undefined, time: "" });
        setFormErrors({ name: "", phone: "", email: "", date: "", time: "", recaptcha: "" });
        resetRecaptcha();
      } catch (error) {
        console.error('Error during NRI advisory form submission:', error);
        // Still redirect to advisory process thank you page for consistent UX
        window.location.href = "/thank-you-advisoryprocess";
        
        setShowAdvisoryForm(false);
        setFormData({ name: "", phone: "", email: "", date: undefined, time: "" });
        setFormErrors({ name: "", phone: "", email: "", date: "", time: "", recaptcha: "" });
        resetRecaptcha();
      }
    }
  };
  const services = [
    {
      icon: <Video className="h-10 w-10 text-[#3350a3]" />,
      title: "Virtual Property Tours",
      description: "Live video tours of properties with a dedicated Relai agent to help you explore properties remotely."
    },
    {
      icon: <Phone className="h-10 w-10 text-[#3350a3]" />,
      title: "Dedicated NRI Advisors",
      description: "Specialized consultants who understand the unique needs of NRI investors and homebuyers."
    },
    {
      icon: <Building2 className="h-10 w-10 text-[#3350a3]" />,
      title: "Property Management",
      description: "Complete management services for your property including rental collection, maintenance, and more."
    },
    {
      icon: <Globe className="h-10 w-10 text-[#3350a3]" />,
      title: "Remote Transaction Processing",
      description: "Your trusted partner for genuine, smarter, and end-to-end real estate services in Hyderabad. Simplify property buying with expert guidance, advanced comparison tools, and specialized NRI support."
    }
  ];

  return (
    <section className="py-8 md:py-12 bg-gradient-to-b from-white to-[#F5F5DC]/30">
      <Container>
        <div className="text-center mb-8">
          <span className="inline-block text-xs font-semibold tracking-widest text-[#3350a3] uppercase bg-[#3350a3]/10 px-3 py-1 rounded-full mb-3">For NRIs</span>
          <h2 className="text-2xl md:text-4xl font-bold text-gray-900 flex items-center justify-center gap-3">
            <Plane className="h-7 w-7 text-[#3350a3]" /> NRI Property Services
          </h2>
          <p className="text-gray-500 text-sm mt-2 max-w-xl mx-auto">
            Specialized real estate services for Non-Resident Indians looking to invest or purchase property in Hyderabad
          </p>
        </div>

        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {services.map((service, index) => (
              <div key={index} className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <div className="bg-[#3350a3]/10 p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-3">
                  {service.icon}
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{service.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* NRI Specific Call-to-Action */}
        {/* <div className="mt-12 bg-[#F2F2F2] rounded-lg p-6 md:p-8 shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-xl md:text-2xl font-bold mb-4">Ready to invest in Hyderabad real estate?</h3>
              <p className="text-gray-600 mb-6">
               Our specialized NRI advisors provide the best real estate investment advisory services, available through virtual consultations at your convenience, regardless of your time zone.
              </p>
              <div className="space-y-4">
                <Button 
                  className="w-full md:w-auto bg-[#3350a3] hover:bg-[#3350a3] text-white flex items-center gap-2"
                  onClick={() => setShowAdvisoryForm(true)}
                >
                  <Phone className="h-4 w-4" />
                  Start your advisory process
                </Button>
                <WhatsAppChatButton className="w-full md:w-auto border-[#3350a3] text-[#3350a3]" />
              </div>
            </div>
            <div className="hidden md:block">
              <ul className="space-y-3 border border-[#3350a3]/20 rounded-lg p-5 bg-white">
                <li className="flex items-start">
                  <div className="bg-[#3350a3]/10 p-1 rounded-full mr-3 mt-1">
                    <Shield className="h-4 w-4 text-[#3350a3]" />
                  </div>
                  <span className="text-sm">Help with FEMA compliance and RBI regulations</span>
                </li>
                <li className="flex items-start">
                  <div className="bg-[#3350a3]/10 p-1 rounded-full mr-3 mt-1">
                    <Shield className="h-4 w-4 text-[#3350a3]" />
                  </div>
                  <span className="text-sm">Guidance on repatriation of funds and tax implications</span>
                </li>
                <li className="flex items-start">
                  <div className="bg-[#3350a3]/10 p-1 rounded-full mr-3 mt-1">
                    <Shield className="h-4 w-4 text-[#3350a3]" />
                  </div>
                  <span className="text-sm">Support with Power of Attorney arrangements</span>
                </li>
                <li className="flex items-start">
                  <div className="bg-[#3350a3]/10 p-1 rounded-full mr-3 mt-1">
                    <Shield className="h-4 w-4 text-[#3350a3]" />
                  </div>
                  <span className="text-sm">Assistance with NRI-specific home loans and financing</span>
                </li>
              </ul>
            </div>
          </div>
        </div> */}
      </Container>

      {/* Advisory Process Form Dialog */}
      <Dialog open={showAdvisoryForm} onOpenChange={(open) => {
        setShowAdvisoryForm(open);
        if (!open) {
          // Reset form and reCAPTCHA when dialog closes
          setFormData({ name: "", phone: "", email: "", date: undefined, time: "" });
          setFormErrors({ name: "", phone: "", email: "", date: "", time: "", recaptcha: "" });
          resetRecaptcha();
        }
      }}>
        <DialogContent className="sm:max-w-[600px] max-w-[95vw] mx-4 max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-900">
              Start Your Advisory Process
            </DialogTitle>
            <p className="text-center text-gray-600 mt-2">
              Get expert guidance for your NRI property investment journey
            </p>
          </DialogHeader>
          
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-6">
            <p className="text-center text-blue-800 font-medium">
              Connect with our specialized NRI advisors
            </p>
            <p className="text-center text-blue-600 text-sm mt-1">
              Our experts will help you navigate FEMA compliance, property selection, and investment strategies tailored for NRI investors.
            </p>
          </div>

          <form id="nri-advisory-form" onSubmit={handleSubmit} action="javascript:void(0)">
          <div className="space-y-4 px-1">
            <div>
              <Label htmlFor="advisory-name" className="flex items-center text-gray-700 mb-2">
                <Users className="h-4 w-4 mr-2 text-blue-600" />
                Your Name
              </Label>
              <Input
                id="advisory-name"
                placeholder="Enter your full name"
                className={`w-full ${formErrors.name ? 'border-red-500' : ''}`}
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
              {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
            </div>

            <div>
              <Label htmlFor="advisory-phone" className="flex items-center text-gray-700 mb-2">
                <Phone className="h-4 w-4 mr-2 text-blue-600" />
                WhatsApp Number
              </Label>
              <Input
                id="advisory-phone"
                placeholder="Enter your 10-digit mobile number"
                className={`w-full ${formErrors.phone ? 'border-red-500' : ''}`}
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
              {formErrors.phone && <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>}
              <p className="text-xs text-gray-500 mt-1">
                We'll send advisory session details to this WhatsApp number
              </p>
            </div>

            <div>
              <Label htmlFor="advisory-email" className="flex items-center text-gray-700 mb-2">
                <Users className="h-4 w-4 mr-2 text-blue-600" />
                Email Address
              </Label>
              <Input
                id="advisory-email"
                type="email"
                placeholder="Enter your email address"
                className={`w-full ${formErrors.email ? 'border-red-500' : ''}`}
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
              {formErrors.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
              <p className="text-xs text-gray-500 mt-1">
                We'll send advisory process details to this email
              </p>
            </div>

            <div className="mb-8">
              <Label className="flex items-center text-gray-700 mb-2">
                <Calendar className="h-4 w-4 mr-2 text-blue-600" />
                Consultation Date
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
              <Label htmlFor="advisory-time" className="flex items-center text-gray-700 mb-2">
                <Clock className="h-4 w-4 mr-2 text-blue-600" />
                Consultation Time
              </Label>
              <select 
                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.time ? 'border-red-500' : ''}`}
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
                Our NRI advisors are available from 9 AM to 8 PM (IST)
                {formData.date && availableTimeSlots.length > 0 && (
                  <span className="block text-green-600">
                    {availableTimeSlots.filter(slot => slot.available).length} slots available
                  </span>
                )}
              </p>
            </div>

            {/* reCAPTCHA Section */}
            {isConfigured && (
              <div className="mt-6">
                <Label className="flex items-center text-gray-700 mb-2">
                  <Shield className="h-4 w-4 mr-2 text-blue-600" />
                  Security Verification
                </Label>
                <div id="advisory-recaptcha" className="mb-2"></div>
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
                onClick={() => setShowAdvisoryForm(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isConfigured && !isRecaptchaVerified}
                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-start-advisory"
              >
                {!isRecaptchaVerified && isConfigured ? "Complete Security Check Above" : "Start Advisory Process →"}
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
              Advisory Process Started Successfully!
            </DialogTitle>
          </DialogHeader>
          
          <div className="text-center py-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-8 w-8 text-green-600" />
            </div>
            
            <p className="text-gray-700 mb-2">
              Thank you for starting your NRI advisory process with us!
            </p>
            <p className="text-sm text-gray-600">
              Our specialized NRI property advisor will contact you within 24 hours to guide you through your investment journey.
            </p>
          </div>
          
          <div className="flex justify-center">
            <Button
              onClick={() => setShowSuccessMessage(false)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Continue Exploring
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}