import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, User, Phone, Mail, Shield } from "lucide-react";
import { submitToZoho, FORM_TYPES } from '@/utils/zohoIntegration';
import { useRecaptcha } from '@/hooks/useRecaptcha';
import { PhoneInput } from '@/components/ui/phone-input';
import { formatPhoneNumber } from '@/utils/validation';

interface ContactPropertyExpertModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyName?: string;
}

export default function ContactPropertyExpertModal({ 
  isOpen, 
  onClose, 
  propertyName 
}: ContactPropertyExpertModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    phone: { countryCode: "+91", phoneNumber: "" },
    email: "",
    meetingDate: "",
    meetingTime: "10:00"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  // const { toast } = useToast(); // Removed since we redirect instead of showing toast
  
  // reCAPTCHA hook (v2 visible widget)
  console.log('=== ContactPropertyExpertModal: Component rendering ===');
  const { renderRecaptcha, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();
  console.log('=== ContactPropertyExpertModal: Hook values ===', { 
    isConfigured, 
    isRecaptchaVerified, 
    hasToken: !!recaptchaToken,
    isOpen
  });

  // Add form validation state
  const [formErrors, setFormErrors] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    recaptcha: ""
  });

  // Render reCAPTCHA when modal opens - debug logs
  useEffect(() => {
    console.log('=== ContactPropertyExpertModal: useEffect triggered ===', { 
      isOpen, 
      isConfigured,
      hasRenderFunction: !!renderRecaptcha 
    });
    
    if (isOpen && isConfigured) {
      console.log('=== ContactPropertyExpertModal: Rendering reCAPTCHA widget ===');
      const timer = setTimeout(() => {
        console.log('=== ContactPropertyExpertModal: Calling renderRecaptcha ===');
        renderRecaptcha('contact-expert-recaptcha-container');
      }, 100);
      return () => clearTimeout(timer);
    } else {
      console.log('=== ContactPropertyExpertModal: NOT rendering reCAPTCHA ===', { 
        reason: !isOpen ? 'Modal not open' : 'reCAPTCHA not configured' 
      });
    }
  }, [isOpen, isConfigured, renderRecaptcha]);

  // Form validation function
  const validateForm = () => {
    const nameError = !formData.name.trim() ? "Name is required" : "";
    const phoneError = !formData.phone.phoneNumber.trim() ? "Phone number is required" : "";
    const emailError = !formData.email.trim() ? "Email is required" : "";
    const dateError = !formData.meetingDate ? "Meeting date is required" : "";
    const timeError = !formData.meetingTime ? "Meeting time is required" : "";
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

  const handleSubmit = async (e?: React.MouseEvent | React.FormEvent) => {
    console.log('🚀 BUTTON CLICKED - handleSubmit function called!');
    
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    console.log('📝 Validating form...');
    if (validateForm()) {
      console.log('✅ Form validation passed!');
      setIsSubmitting(true);
      
      try {
        // Submit to Zoho CRM - following the same pattern as NRI advisory form
        console.log('📊 Submitting to Zoho with data:', {
          formData: {
            ...formData,
            phone: formatPhoneNumber(formData.phone.countryCode, formData.phone.phoneNumber),
            propertyName,
            appointmentDate: formData.meetingDate,
            appointmentTime: formData.meetingTime,
            recaptchaToken: recaptchaToken
          },
          formType: FORM_TYPES.PROPERTY_EXPERT_CONTACT
        });
        
        const zohoResult = await submitToZoho({
          ...formData,
          phone: formatPhoneNumber(formData.phone.countryCode, formData.phone.phoneNumber),
          propertyName,
          appointmentDate: formData.meetingDate,
          appointmentTime: formData.meetingTime,
          recaptchaToken: recaptchaToken
        }, FORM_TYPES.PROPERTY_EXPERT_CONTACT);
        
        if (zohoResult.success) {
          console.log('✅ Property expert contact modal submitted to Zoho CRM successfully');
        } else {
          console.error('❌ Failed to submit to Zoho CRM:', zohoResult.error);
        }
        
        // Redirect to thank you page
        console.log('🎉 Redirecting to thank you page...');
        window.location.href = "/thank-you-expertsession";
      } catch (error) {
        console.error('❌ Error submitting form:', error);
        // Still redirect for consistent UX
        window.location.href = "/thank-you-expertsession";
      } finally {
        setIsSubmitting(false);
      }
    } else {
      console.log('❌ Form validation failed!');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Generate time options with 30-minute intervals from 9:00 AM to 8:00 PM (same as Advisory Process)
  const timeOptions = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', 
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', 
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', 
    '18:00', '18:30', '19:00', '19:30', '20:00'
  ].map(time => {
    const hour = parseInt(time.split(':')[0]);
    const minute = time.split(':')[1];
    let time12;
    
    if (hour === 0) {
      time12 = `12:${minute} AM`;
    } else if (hour < 12) {
      time12 = `${hour}:${minute} AM`;
    } else if (hour === 12) {
      time12 = `12:${minute} PM`;
    } else {
      time12 = `${hour - 12}:${minute} PM`;
    }
    
    return { value: time, label: time12 };
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[500px] max-w-[95vw] mx-4 max-h-[90vh] overflow-y-auto"
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Contact Property Expert
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            Schedule a meeting with our property expert to discuss this property.
          </p>
        </DialogHeader>

        <div className="space-y-4" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSubmit(e))}>
          {/* Your Name */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <User className="h-4 w-4" />
              Your Name
            </Label>
            <Input
              type="text"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className="w-full"
              data-testid="input-name"
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Phone className="h-4 w-4" />
              Phone Number
            </Label>
            <PhoneInput
              value={formData.phone}
              onChange={(phoneValue) => setFormData(prev => ({ ...prev, phone: phoneValue }))}
              placeholder="Enter phone number"
              error={formErrors.phone}
              className="w-full"
            />
            {formErrors.phone && (
              <p className="text-red-500 text-sm mt-1">{formErrors.phone}</p>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Mail className="h-4 w-4" />
              Email Address
            </Label>
            <Input
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className="w-full"
              data-testid="input-email"
            />
          </div>

          {/* Preferred Meeting Date */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Calendar className="h-4 w-4" />
              Preferred Meeting Date
            </Label>
            <Input
              type="date"
              value={formData.meetingDate}
              onChange={(e) => handleInputChange('meetingDate', e.target.value)}
              className="w-full"
              data-testid="input-date"
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Preferred Meeting Time */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Clock className="h-4 w-4" />
              Preferred Meeting Time
            </Label>
            <select
              value={formData.meetingTime}
              onChange={(e) => handleInputChange('meetingTime', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid="input-time"
            >
              {timeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* reCAPTCHA Security Verification */}
          {isConfigured && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <Shield className="h-4 w-4" />
                Security Verification
              </Label>
              <div 
                id="contact-expert-recaptcha-container" 
                className="flex justify-start mb-2"
                data-testid="contact-expert-recaptcha-widget"
              />
              {formErrors.recaptcha && (
                <p className="text-red-500 text-sm mt-1">{formErrors.recaptcha}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Please complete the security check above to proceed
              </p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={(e) => {
                console.log('🔥🔥🔥 BUTTON CLICK - STARTING DEBUG 🔥🔥🔥');
                console.log('Button disabled?', e.currentTarget.disabled);
                console.log('Event type:', e.type);
                console.log('Event target:', e.target);
                e.preventDefault();
                e.stopPropagation();
                console.log('🚀 About to call handleSubmit...');
                handleSubmit(e);
              }}
              disabled={
                isSubmitting ||
                !formData.name.trim() ||
                !formData.phone.phoneNumber.trim() ||
                !formData.email.trim() ||
                !formData.meetingDate
              }
              className={`flex-1 ${
                isSubmitting ||
                !formData.name.trim() ||
                !formData.phone.phoneNumber.trim() ||
                !formData.email.trim() ||
                !formData.meetingDate
                  ? 'bg-gray-400 cursor-not-allowed opacity-50' 
                  : 'bg-green-600 hover:bg-green-700'
              } text-white transition-all duration-200`}
              data-testid="button-submit"
            >
              {isSubmitting ? (
                <>
                  <Shield className="mr-2 h-4 w-4 animate-pulse" />
                  Securing & Scheduling...
                </>
              ) : (
                "Schedule Meeting"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}