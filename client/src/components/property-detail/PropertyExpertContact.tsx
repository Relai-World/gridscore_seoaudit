import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, Check, User, Phone, Mail, Clock, MessageSquare, Shield } from 'lucide-react';
import { submitToZoho, FORM_TYPES } from '@/utils/zohoIntegration';
import { useToast } from '@/hooks/use-toast';
import { useRecaptcha } from '@/hooks/useRecaptcha';

// Use the Property type from PropertyDetailPage
type Property = {
  id: string | number;
  property_id?: string;
  projectName?: string;
  name: string;
  location: string;
  // Add any other properties you need
};

interface PropertyExpertContactProps {
  property: Property;
}

export default function PropertyExpertContact({ property }: PropertyExpertContactProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const { toast } = useToast();
  
  // reCAPTCHA integration
  const { renderRecaptcha, destroyWidget, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();
  
  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState('10:00');
  
  // Time options for the dropdown
  const timeOptions = [
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', 
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', 
    '16:00', '16:30', '17:00', '17:30', '18:00'
  ];
  
  // Reset form state
  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setDate(new Date());
    setTime('10:00');
    setIsSubmitting(false);
  };
  
  // Render reCAPTCHA when dialog opens
  useEffect(() => {
    if (open && isConfigured) {
      const timer = setTimeout(() => {
        renderRecaptcha('property-expert-recaptcha');
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [open, isConfigured, renderRecaptcha]);
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!date) {
      alert('Please select a date for your meeting');
      return;
    }
    
    // Validate reCAPTCHA if configured
    if (isConfigured && !isRecaptchaVerified) {
      toast({
        title: "Security Verification Required",
        description: "Please complete the security verification to proceed.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create meeting datetime by combining the date and time
      const [hours, minutes] = time.split(':').map(Number);
      const meetingTime = new Date(date);
      meetingTime.setHours(hours, minutes, 0, 0);
      
      // Submit to Zoho CRM first
      const zohoFormData = {
        name,
        phone,
        email,
        date: format(date, 'yyyy-MM-dd'),
        time,
        propertyId: property.property_id || String(property.id),
        propertyName: property.projectName || property.name,
        recaptchaToken: recaptchaToken
      };
      
      const zohoResult = await submitToZoho(zohoFormData, FORM_TYPES.PROPERTY_EXPERT_CONTACT);
      
      if (zohoResult.success) {
        console.log('Property expert contact submitted to Zoho CRM successfully');
        
        // Change URL without navigation and show thank you modal
        window.history.pushState({}, '', '/thank-you-expertsession');
        setOpen(false);
        setShowThankYouModal(true);
        resetForm();
      } else {
        console.warn('Failed to submit to Zoho CRM:', zohoResult.error);
        throw new Error(zohoResult.error || 'Failed to submit to CRM');
      }
      
      // Submit to backend API
      const formData = {
        name,
        phone,
        email,
        meetingTime: meetingTime.toISOString(),
        propertyName: property.projectName || property.name,
        recaptchaToken: recaptchaToken
      };
      
      const apiResponse = await fetch('/api/contact-property-expert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        throw new Error(errorData.message || errorData.error || 'Failed to submit to backend API');
      }
      
      console.log('Property expert contact form submitted to backend API successfully');
    } catch (error) {
      console.error('Error submitting contact request:', error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <>
      <Dialog open={open} onOpenChange={(newOpen) => {
        setOpen(newOpen);
        if (!newOpen) {
          // Reset form and reCAPTCHA state when dialog is closed
          destroyWidget();
          setTimeout(resetForm, 300);
        }
      }}>
        <DialogTrigger asChild>
          <Button 
            size="lg" 
            className="w-full bg-[#3350a3] hover:bg-[#0041e0] text-white font-medium py-3 px-4 rounded-md shadow-sm transition-colors duration-200 flex items-center justify-center gap-2"
          >
            <MessageSquare size={18} />
            Contact Property Expert
          </Button>
        </DialogTrigger>
        <DialogContent
          className="sm:max-w-[500px]"
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Book Your Expert Session</DialogTitle>
            <DialogDescription>
              Schedule a free consultation with our property experts
            </DialogDescription>
          </DialogHeader>
          
          <div id="property-expert-contact-form" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2">
                <User size={16} />
                Your Name
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone size={16} />
                Phone Number
              </Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail size={16} />
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <CalendarIcon size={16} />
                Preferred Meeting Date
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 z-50" align="center" side="top" sideOffset={8}>
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                    disabled={(date) => {
                      // Disable past dates and Sundays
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
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-2">
                <Clock size={16} />
                Preferred Meeting Time
              </Label>
              <select
                id="time"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              >
                {timeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            
            {/* reCAPTCHA widget */}
            {isConfigured && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Shield size={16} />
                  Security Verification
                </Label>
                <div 
                  id="property-expert-recaptcha"
                  data-testid="recaptcha-property-expert"
                  className="flex justify-start"
                />
                <p className="text-sm text-gray-600 text-center">
                  Please complete the security check above to proceed
                </p>
              </div>
            )}
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button 
                type="button" 
                className="bg-[#3350a3]" 
                disabled={isSubmitting || (isConfigured && !isRecaptchaVerified)}
                onClick={handleSubmit}
                data-testid="button-schedule-expert-session"
              >
                {isSubmitting ? 'Submitting...' : 'Schedule Meeting →'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Thank You Modal */}
      <Dialog open={showThankYouModal} onOpenChange={setShowThankYouModal}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-green-600">
              Thank You!
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 flex flex-col items-center text-center">
            <div className="bg-green-100 text-green-700 rounded-full p-4 mb-4">
              <Check size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Session Booked Successfully!</h3>
            <p className="text-gray-600 mb-4">
              Thank you for booking your expert session. Our property experts will contact you shortly to confirm your appointment.
            </p>
            <Button 
              onClick={() => setShowThankYouModal(false)}
              className="bg-[#3350a3] hover:bg-[#0041e0]"
            >
              Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}