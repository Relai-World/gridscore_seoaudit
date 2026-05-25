import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent
} from "@/components/ui/card";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageSquare,
  Facebook,
  Instagram,
  Linkedin,
  AlertCircle,
  Shield
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Container from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/ui/phone-input";
import { FormEvent, useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { emailSchema, phoneSchema, nameSchema, formatPhoneNumber } from "@/utils/validation";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { Helmet } from "react-helmet";

// X (Twitter) icon
const XIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 4l11.733 16h4.267l-11.733 -16z"></path>
    <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"></path>
  </svg>
);

// Define contact form schema with enhanced validation
const contactFormSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  subject: z.string().max(100, "Subject must be less than 100 characters").optional().or(z.literal("")),
  message: z.string().max(1000, "Message must be less than 1000 characters").optional().or(z.literal("")),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

export default function ContactUsPage() {
  // Set page title and meta description when component mounts
  useEffect(() => {
    document.title = "Contact Relai | Talk to Our Real Estate Experts in Hyderabad";

    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Have questions or need help with real estate in Hyderabad? Contact Relai\'s team for expert guidance, virtual consultations, or property support.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Have questions or need help with real estate in Hyderabad? Contact Relai\'s team for expert guidance, virtual consultations, or property support.';
      document.getElementsByTagName('head')[0].appendChild(meta);
    }

    // Restore title when component unmounts
    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      // Restore original meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  const { toast } = useToast();
  const [location] = useLocation();

  // reCAPTCHA integration
  const { renderRecaptcha, isRecaptchaVerified, recaptchaToken, isConfigured } = useRecaptcha();

  // Render reCAPTCHA when component mounts  
  useEffect(() => {
    if (isConfigured) {
      const timer = setTimeout(() => {
        renderRecaptcha('contact-us-recaptcha');
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isConfigured, renderRecaptcha]);

  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: "",
    phone: { countryCode: "+91", phoneNumber: "" },
    subject: "",
    message: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showThankYouModal, setShowThankYouModal] = useState(false);

  // Show modal automatically if URL is thank-you-contactus
  useEffect(() => {
    if (location === '/thank-you-contactus') {
      setShowThankYouModal(true);
    }
  }, [location]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error for this field when it's being edited
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handlePhoneChange = (phoneValue: { countryCode: string; phoneNumber: string }) => {
    setFormData(prev => ({ ...prev, phone: phoneValue }));

    // Clear phone error when it's being edited
    if (errors.phone) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.phone;
        return newErrors;
      });
    }
  };

  const validateForm = (): boolean => {
    try {
      contactFormSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach(err => {
          if (!err.path || err.path.length === 0) return;

          // Normalize nested paths like ['phone', 'phoneNumber'] or ['phoneNumber'] to 'phone'
          let key = String(err.path[0]);
          if (key === "phone" || key === "phoneNumber") {
            key = "phone";
          }

          // Only keep the first error per field for cleaner UI
          if (!newErrors[key]) {
            newErrors[key] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate the form using Zod schema
    if (!validateForm()) {
      toast({
        title: "Error",
        description: "Please correct the errors in the form",
        variant: "destructive"
      });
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
      // Format phone number for Zoho submission
      const formattedData = {
        ...formData,
        phone: formatPhoneNumber(formData.phone.countryCode, formData.phone.phoneNumber),
        recaptchaToken: recaptchaToken
      };

      // Submit to Zoho CRM
      const zohoResult = await submitToZoho(formattedData, FORM_TYPES.CONTACT_US);

      if (zohoResult.success) {
        console.log("Contact form submitted to Zoho CRM successfully");

        // Change URL without navigation and show thank you modal
        window.history.pushState({}, '', '/thank-you-contactus');
        setShowThankYouModal(true);

        // Reset form
        setFormData({
          name: "",
          email: "",
          phone: { countryCode: "+91", phoneNumber: "" },
          subject: "",
          message: ""
        });
        setErrors({});
      } else {
        console.warn("Failed to submit to Zoho CRM:", zohoResult.error);
        throw new Error(zohoResult.error || 'Failed to submit to CRM');
      }

    } catch (error: any) {
      console.error("Error during form submission:", error);
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Contact Relai | Talk to Our Real Estate Experts in Hyderabad</title>
        <meta name="description" content="Have questions about RERA verified properties in Hyderabad? Contact Relai for expert real estate guidance, virtual consultations, or property support. Get in touch today." />
        <link rel="canonical" href="https://www.relai.world/contact-us" />
        {/* Schema.org LocalBusiness Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            "name": "Relai World Private Limited",
            "alternateName": "Relai",
            "image": "https://www.relai.world/relai-logo-new.png",
            "@id": "https://www.relai.world/#organization",
            "url": "https://www.relai.world/",
            "telephone": "+918881088890",
            "address": [
              {
                "@type": "PostalAddress",
                "streetAddress": "Unit 5/2, 5th Floor, G Square Building",
                "addressLocality": "Hyderabad",
                "addressRegion": "Telangana",
                "postalCode": "500032",
                "addressCountry": "IN"
              },
              {
                "@type": "PostalAddress",
                "streetAddress": "WeWork Prestige Cube, Laskar Hosur Road, Adugodi, Koramangala",
                "addressLocality": "Bengaluru",
                "addressRegion": "Karnataka",
                "postalCode": "560030",
                "addressCountry": "IN"
              }
            ],
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": 17.424156291496672,
              "longitude": 78.38005686348492
            },
            "aggregateRating": {
              "@type": "AggregateRating",
              "ratingValue": "4.9",
              "bestRating": "5",
              "worstRating": "1",
              "ratingCount": "87"
            },
            "sameAs": [
              "https://www.facebook.com/profile.php?id=61575099697345",
              "https://x.com/relaiworld",
              "https://www.instagram.com/relai.world/",
              "https://www.linkedin.com/company/relaiworld/",
              "https://maps.app.goo.gl/relaiworld"
            ]
          })}
        </script>
      </Helmet>
      <div className="py-16 md:py-24 pt-24">
        <Container>
          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h1 className="text-3xl md:text-5xl font-bold mb-4 text-[#3350a3]">
              Get In Touch
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Have questions about buying a property or our services? We're here to help!
            </p>
          </motion.div>

          <div className="grid md:grid-cols-5 gap-8 mb-16">
            {/* Contact Info Cards */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="md:col-span-2"
            >
              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <MapPin className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Hyderabad Office</h3>
                      <p className="text-gray-600">
                        Unit 5/2, 5th Floor, C9FJ+G2H G Square Building, Police Station, beside Raidurgam,<br />
                        Madhura Nagar Colony, Gachibowli, Rai Durg, Hyderabad, Telangana 500032
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <MapPin className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Bangalore Office</h3>
                      <p className="text-gray-600">
                        Site No. 26, WeWork Prestige Cube<br />
                        Laskar Hosur Road, Adugodi, Koramangala , Bengaluru Urban , Karnataka - 560030
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <Phone className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Phone</h3>
                      <p className="text-gray-600">+91 73311 12956</p>
                      <p className="text-gray-600">+91 88810 88890</p>

                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <Mail className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Email</h3>
                      <p className="text-gray-600">connect@relai.world</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <MapPin className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">US Office</h3>
                      <p className="text-gray-600">
                        545 Metro Place South Suite 165<br />
                        Dublin OH 43017<br />
                        <span className="font-medium">+1 (646) 570‑2381</span>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-none mb-6">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <Clock className="h-6 w-6 text-[#3350a3]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Business Hours</h3>
                      <p className="text-gray-600">All Days: 10:00 AM - 7:00 PM</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="mt-8">
                <h3 className="font-bold text-lg mb-4">Connect With Us</h3>
                <div className="flex gap-4">
                  <a href="https://www.facebook.com/profile.php?id=61575099697345" target="_blank" rel="noopener noreferrer" className="bg-blue-100 p-3 rounded-full hover:bg-blue-200 transition-colors">
                    <Facebook className="h-6 w-6 text-[#3350a3]" />
                  </a>
                  <a href="https://x.com/relaiworld" target="_blank" rel="noopener noreferrer" className="bg-blue-100 p-3 rounded-full hover:bg-blue-200 transition-colors">
                    <XIcon className="h-6 w-6 text-[#3350a3]" />
                  </a>
                  <a href="https://www.instagram.com/relai.world/" target="_blank" rel="noopener noreferrer" className="bg-blue-100 p-3 rounded-full hover:bg-blue-200 transition-colors">
                    <Instagram className="h-6 w-6 text-[#3350a3]" />
                  </a>
                  <a href="https://www.linkedin.com/company/relaiworld/" target="_blank" rel="noopener noreferrer" className="bg-blue-100 p-3 rounded-full hover:bg-blue-200 transition-colors">
                    <Linkedin className="h-6 w-6 text-[#3350a3]" />
                  </a>
                </div>
              </div>
            </motion.div>

            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="md:col-span-3"
            >
              <Card className="shadow-lg border-none">
                <CardContent className="p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <MessageSquare className="h-6 w-6 text-[#3350a3]" />
                    <h2 className="text-2xl font-bold">Send Us a Message</h2>
                  </div>

                  <form id="contact-us-form" method="POST" onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="name" className="font-medium text-gray-700">Full Name *</label>
                        <Input
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="Your Name"
                          required
                          className={`w-full ${errors.name ? 'border-red-500' : ''}`}
                        />
                        {errors.name && (
                          <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label htmlFor="email" className="font-medium text-gray-700">Email *</label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="Your Email"
                          required
                          className={`w-full ${errors.email ? 'border-red-500' : ''}`}
                        />
                        {errors.email && (
                          <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="phone" className="font-medium text-gray-700">Phone Number *</label>
                        <PhoneInput
                          value={formData.phone}
                          onChange={handlePhoneChange}
                          placeholder="Enter phone number"
                          error={errors.phone}
                          className="w-full"
                        />
                      </div>

                      <div className="space-y-2">
                        <label htmlFor="subject" className="font-medium text-gray-700">Subject</label>
                        <Input
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          placeholder="Message Subject"
                          className={`w-full ${errors.subject ? 'border-red-500' : ''}`}
                        />
                        {errors.subject && (
                          <p className="text-red-500 text-sm mt-1">{errors.subject}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="message" className="font-medium text-gray-700">Message</label>
                      <Textarea
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        placeholder="Your Message"
                        className={`w-full min-h-[150px] ${errors.message ? 'border-red-500' : ''}`}
                      />
                      {errors.message && (
                        <p className="text-red-500 text-sm mt-1">{errors.message}</p>
                      )}
                    </div>

                    {/* reCAPTCHA widget */}
                    {isConfigured && (
                      <div className="space-y-2">
                        <label className="font-medium text-gray-700 flex items-center gap-2">
                          <Shield size={16} />
                          Security Verification
                        </label>
                        <div
                          id="contact-us-recaptcha"
                          data-testid="recaptcha-contact-us"
                          className="flex justify-start min-h-[78px] w-full py-2"
                          style={{
                            minWidth: '304px',
                            minHeight: '78px',
                            overflow: 'visible',
                            zIndex: 1
                          }}
                        />
                        <p className="text-sm text-gray-600 text-center">
                          Please complete the security check above to proceed
                        </p>
                      </div>
                    )}

                    {/* Form-wide validation error alert */}
                    {Object.keys(errors).length > 0 && (
                      <Alert variant="destructive" className="mt-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          Please correct the errors in the form before submitting.
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Disclaimer */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-xs text-gray-500 leading-relaxed">
                        <span className="font-medium">Disclaimer:</span> I authorize Relai.world and its representatives to Call, SMS, Email or WhatsApp me about its updates and notifications. This consent overrides any registration for DND / NDNC.
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        className="bg-[#3350a3] hover:bg-blue-700 px-6"
                        disabled={isSubmitting || (isConfigured && !isRecaptchaVerified)}
                        data-testid="button-send-message"
                      >
                        {isSubmitting ? "Sending..." : "Send Message"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </div>


        </Container>

        {/* Thank You Modal */}
        <Dialog open={showThankYouModal} onOpenChange={setShowThankYouModal}>
          <DialogContent className="max-w-md mx-auto">
            <DialogHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <MessageSquare className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <DialogTitle className="text-2xl font-bold text-gray-900">
                Message Sent Successfully!
              </DialogTitle>
              <DialogDescription className="text-gray-600 mt-2">
                Thank you for contacting us. We've received your message and our team will get back to you within 24 hours.
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}