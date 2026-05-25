import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { User, Phone, Mail, Calendar, Clock, ArrowRight, Shield } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { UserInfo } from "../../pages/PropertyWizardPage";
import { submitToZoho, FORM_TYPES } from '@/utils/zohoIntegration';
import { calendarService, TimeSlot } from '@/utils/calendarService';
import { useRecaptcha } from '@/hooks/useRecaptcha';
import React, { useState, useEffect } from 'react';

interface UserInfoFormProps {
  initialValues: UserInfo;
  onSubmit: (data: UserInfo) => void;
}

export default function UserInfoForm({ initialValues, onSubmit }: UserInfoFormProps) {
  // Form state - exactly like the working forms
  const [formData, setFormData] = useState({
    name: initialValues.name || "",
    phone: { countryCode: '+91', phoneNumber: '' },
    email: "",
    date: initialValues.appointmentDate || undefined,
    time: initialValues.appointmentTime || ""
  });
  
  const [availableTimeSlots, setAvailableTimeSlots] = useState<TimeSlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // reCAPTCHA hook
  console.log('🚀 UserInfoForm component rendering with reCAPTCHA hook');
  const { renderRecaptcha, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();
  console.log('🎯 UserInfoForm reCAPTCHA hook values:', { isConfigured, isRecaptchaVerified, hasToken: !!recaptchaToken });
  
  const [formErrors, setFormErrors] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    recaptcha: ""
  });

  // Validation functions - exactly like working forms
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
    const phoneError = validatePhone(formData.phone.phoneNumber);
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

  // Render reCAPTCHA when component mounts
  useEffect(() => {
    if (isConfigured) {
      // Small delay to ensure DOM is ready, then render
      const timer = setTimeout(() => {
        renderRecaptcha('recaptcha-user-info');
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isConfigured, renderRecaptcha]);

  // Load available time slots - exactly like working forms
  const loadAvailableTimeSlots = async (selectedDate: Date) => {
    console.log('🗓️ Loading time slots for date:', selectedDate);
    setIsLoadingSlots(true);
    try {
      const slots = await calendarService.getAvailableTimeSlots(selectedDate);
      console.log('🕒 Received time slots:', slots);
      setAvailableTimeSlots(slots);
    } catch (error) {
      console.error('❌ Error loading time slots:', error);
      // Fallback to all slots available
      setAvailableTimeSlots([]);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  // Handle form submission - exactly like working forms
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    // CRITICAL: Redirect to thank you page immediately
    console.log('🚀 Redirecting to thank you page...');
    window.location.href = "/thank-you-contactus";
    
    // Also call parent onSubmit for any cleanup
    onSubmit({
      name: formData.name,
      phone: `${formData.phone.countryCode.replace('+', '')}${formData.phone.phoneNumber}`,
      appointmentDate: formData.date,
      appointmentTime: formData.time
    });
    
    try {
      // Use reCAPTCHA token from v2 widget
      const token = recaptchaToken;
      // Create calendar event first
      if (formData.date && formData.time) {
        const { start, end } = calendarService.parseTimeSlotToDateTime(formData.date, formData.time);
        const calendarResult = await calendarService.createAppointment({
          title: `Expert Property Consultation - ${formData.name}`,
          start,
          end,
          attendeeEmail: formData.email,
          attendeeName: formData.name,
          description: `Property consultation appointment scheduled via Property Wizard. Customer:                      
          +${formData.name}, Email: ${formData.email}, Phone: ${formData.phone.countryCode.replace('+', '')}                
          +${formData.phone.phoneNumber}`        });
        
        if (calendarResult.success && calendarResult.eventId) {
          console.log('Calendar event created:', calendarResult.eventId);
        }
      }
      
      // Submit to Zoho CRM
      const zohoData = {
        name: formData.name,
        phone: `${formData.phone.countryCode.replace('+', '')}${formData.phone.phoneNumber}`     
        email: formData.email,
        appointmentDate: formData.date ? formData.date.toISOString().split('T')[0] : '',
        appointmentTime: formData.time,
        recaptchaToken: token
      };
      
      const zohoResult = await submitToZoho(zohoData, FORM_TYPES.USER_INFO);
      
      if (zohoResult.success) {
        console.log('User info form submitted to Zoho CRM successfully');
      } else {
        console.warn('Failed to submit to Zoho CRM:', zohoResult.error);
      }
      
    } catch (error) {
      console.error('Error submitting form:', error);
      // Even on error, don't show error to user since they've already been redirected
      console.log('Form submission had errors but user already redirected to thank you page');
    } finally {
      setIsSubmitting(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };


  return (
    <div className="space-y-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center space-y-2 mb-6"
      >
        <p className="text-lg text-gray-700">
          We've found properties that match your criteria!
        </p>
        <p className="text-sm text-gray-500">
          Please provide your contact details and schedule a consultation with our property expert.
        </p>
      </motion.div>

      <div id="user-info-form">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {/* Name */}
          <motion.div variants={itemVariants}>
            <Label htmlFor="name" className="flex items-center text-lg font-semibold">
              <User className="h-5 w-5 mr-2 text-[#3350a3]" />
              Your Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="Enter your full name"
              className={`w-full ${formErrors.name ? 'border-red-500' : ''}`}
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
            {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
          </motion.div>

          {/* Phone */}
          <motion.div variants={itemVariants}>
            <Label htmlFor="phone" className="flex items-center text-lg font-semibold">
              <Phone className="h-5 w-5 mr-2 text-[#3350a3]" />
              WhatsApp Number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Enter your mobile number (10 digits)"
              className={`w-full ${formErrors.phone ? 'border-red-500' : ''}`}
              value={formData.phone.phoneNumber}
              onChange={(e) => setFormData({...formData, phone: { ...formData.phone, phoneNumber: e.target.value }})}
            />
            {formErrors.phone && <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>}
            <p className="text-xs text-gray-500 mt-1">
              We'll send meeting details to this WhatsApp number
            </p>
          </motion.div>

          {/* Email */}
          <motion.div variants={itemVariants}>
            <Label htmlFor="email" className="flex items-center text-lg font-semibold">
              <Mail className="h-5 w-5 mr-2 text-[#3350a3]" />
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email address"
              className={`w-full ${formErrors.email ? 'border-red-500' : ''}`}
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
            {formErrors.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
            <p className="text-xs text-gray-500 mt-1">
              We'll send appointment confirmation to this email
            </p>
          </motion.div>

          {/* Session Date */}
          <motion.div variants={itemVariants}>
            <Label className="flex items-center text-lg font-semibold">
              <Calendar className="h-5 w-5 mr-2 text-[#3350a3]" />
              Session Date
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-full justify-start text-left font-normal h-10 px-3 py-2 border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${formErrors.date ? 'border-red-500' : ''}`}
                >
                  {formData.date ? (
                    format(formData.date, 'PPP')
                  ) : (
                    <span className="text-gray-500">Pick a date</span>
                  )}
                  <Calendar className="ml-auto h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 calendar-popup" align="start">
                <CalendarComponent
                  mode="single"
                  selected={formData.date}
                  onSelect={(selectedDate) => {
                    console.log('📅 Date changed to:', selectedDate);
                    setFormData({...formData, date: selectedDate, time: ""});
                    if (selectedDate) {
                      console.log('🔄 Calling loadAvailableTimeSlots...');
                      loadAvailableTimeSlots(selectedDate);
                    }
                  }}
                  initialFocus
                  disabled={(date) => {
                    // Disable past dates and Sundays
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const dayOfWeek = date.getDay();
                    // Also disable dates more than 30 days in the future
                    const thirtyDaysFromNow = new Date();
                    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
                    return date < today || dayOfWeek === 0 || date > thirtyDaysFromNow; // 0 = Sunday
                  }}
                />
              </PopoverContent>
            </Popover>
            {formErrors.date && <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>}
            <p className="text-xs text-gray-500 mt-1">
              Select a date within the next 30 days (excluding Sundays)
            </p>
          </motion.div>

          {/* Session Time */}
          <motion.div variants={itemVariants}>
            <Label htmlFor="session-time" className="flex items-center text-lg font-semibold">
              <Clock className="h-5 w-5 mr-2 text-[#3350a3]" />
              Session Time
            </Label>
            <Select 
              value={formData.time}
              onValueChange={(value) => setFormData({...formData, time: value})}
              disabled={!formData.date || isLoadingSlots}
            >
              <SelectTrigger className={`w-full ${formErrors.time ? 'border-red-500' : ''}`}>
                <SelectValue placeholder={isLoadingSlots ? 'Loading available slots...' : 'Select a time slot'} />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto z-[60]">
                <div className="session-time-header">
                  ✓ Select a time slot
                </div>
                {availableTimeSlots.map((slot) => (
                  <SelectItem 
                    key={slot.value} 
                    value={slot.value} 
                    disabled={!slot.available}
                  >
                    {slot.label}{!slot.available ? ' (Booked)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formErrors.time && <p className="text-red-500 text-xs mt-1">{formErrors.time}</p>}
            <p className="text-xs text-gray-500 mt-1">
              Our property experts are available from 9:00 AM to 8:00 PM
              {formData.date && availableTimeSlots.length > 0 && (
                <span className="block text-blue-600">
                  {availableTimeSlots.filter(slot => slot.available).length} slots available
                </span>
              )}
            </p>
          </motion.div>

          {/* reCAPTCHA Security Verification */}
          {isConfigured && (
            <motion.div variants={itemVariants}>
              <Label className="flex items-center text-lg font-semibold mb-2">
                <Shield className="h-5 w-5 mr-2 text-[#3350a3]" />
                Security Verification
              </Label>
              <div 
                id="recaptcha-user-info" 
                className="flex justify-start mb-2"
                data-testid="recaptcha-widget"
              />
              {formErrors.recaptcha && (
                <p className="text-red-500 text-xs mt-1">{formErrors.recaptcha}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Please complete the security check above to proceed
              </p>
            </motion.div>
          )}

          {/* Submit Button */}
          <motion.div variants={itemVariants} className="pt-4">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <form method="POST" onSubmit={handleSubmit}>
                <Button 
                  type="submit" 
                  disabled={isSubmitting || (isConfigured && !isRecaptchaVerified)}
                  className="w-full py-6 text-lg group"
                >
                  {isSubmitting ? (
                    <>
                      <Shield className="mr-2 h-5 w-5 animate-pulse" />
                      Securing & Submitting...
                    </>
                  ) : (
                    <>
                      Schedule Session
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </Button>
              </form>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
