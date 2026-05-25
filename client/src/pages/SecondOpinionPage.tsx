import { memo, useMemo, useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Search,
  CheckCircle2,
  Building,
  MapPin,
  IndianRupee,
  Calendar,
  User,
  Mail,
  Phone,
  ArrowRight,
  Sparkles
} from "lucide-react";
import propertyBg from "@assets/generated_images/luxury_residential_property_background_0a6f7672.png";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import Container from "@/components/ui/container";
import { fetchPropertiesListFromSupabase } from "@/lib/supabasePropertiesList";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import { useToast } from "@/hooks/use-toast";
import { COUNTRY_CODES, nameSchema, emailSchema, phoneSchema } from "@/utils/validation";
import { detectTrafficSource, getPersonalizedContent, trackTrafficSource, type TrafficSource, type PersonalizedContent } from "@/utils/trafficPersonalization";

// Form schema for second opinion request
const secondOpinionFormSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  selectedProperties: z.array(z.string()).optional(),
  additionalRequirements: z.string().optional(),
  terms: z.boolean().refine(value => value === true, {
    message: "You must accept the terms and conditions",
  }),
});

type FormValues = z.infer<typeof secondOpinionFormSchema>;

interface Property {
  id: string;
  _id?: string;
  ProjectName?: string;
  projectName?: string;
  BuilderName?: string;
  builderName?: string;
  developerName?: string;
  AreaName?: string;
  Area?: string;
  area?: string;
  location?: string;
  PriceSheet?: number;
  pricePerSqft?: number;
  Price_per_sft?: number;
  Possession_Date?: string;
  Possession_date?: string;
  possessionDate?: string;
  RERA_Number?: string;
  reraNumber?: string;
  configurations?: Array<{
    type: string;
    BaseProjectPrice: number;
  }>;
  name?: string;
  price?: number;
}


// Helper function to normalize text to proper case
const normalizeText = (text: string): string => {
  if (!text) return '';
  return text.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
};

// Helper: normalize possession date to consistent display format
const formatPossessionDate = (raw: string | undefined): string => {
  if (!raw || raw.trim() === '') return 'TBD';
  const s = raw.trim();

  // Already formatted: "Dec 2025", "Jan 2026"
  if (/^[A-Za-z]{3}\s+\d{4}$/.test(s)) return s;

  // "Q1 2025", "Q4 2026"
  if (/^Q[1-4]\s+\d{4}$/i.test(s)) return s.toUpperCase();

  // ISO / YYYY-MM-DD
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s)) {
    const [y, m] = s.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  // "Dec-2025" or "December-2025"
  if (/^[A-Za-z]+-\d{4}$/.test(s)) return s.replace('-', ' ');

  // Try native Date parse
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  return s; // fallback: show as-is
};

const PropertySelectionSection = memo(function PropertySelectionSection({
  propertiesLoading,
  filteredProperties,
  searchQuery,
  onSearchChange,
  selectedPropertyIds,
  onToggleProperty,
}: {
  propertiesLoading: boolean;
  filteredProperties: Property[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedPropertyIds: string[];
  onToggleProperty: (propertyId: string) => void;
}) {
  const selectedSet = useMemo(() => new Set(selectedPropertyIds), [selectedPropertyIds]);
  return (
    <div className="space-y-4 md:space-y-6 bg-gradient-to-r from-[#3350a3]/5 to-[#3350a3]/10 rounded-xl p-4 md:p-6 border border-[#3350a3]/20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
        <h3 className="text-base md:text-lg font-semibold text-gray-800 flex items-center">
          <Building className="h-4 w-4 md:h-5 md:w-5 mr-2 text-[#3350a3]" />
          Select Your Shortlisted Properties (Optional)
        </h3>
        <div className="text-xs md:text-sm text-gray-600 bg-white px-2 md:px-3 py-1 rounded-full self-start sm:self-auto">
          {selectedPropertyIds.length} selected
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          placeholder="Search properties by name, builder, or location..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 bg-white/70 border-gray-200 focus:border-[#3350a3] focus:ring-[#3350a3] text-sm md:text-base"
        />
      </div>

      {/* Properties List */}
      <div className="max-h-80 overflow-y-auto space-y-3 bg-white/50 rounded-lg p-2 md:p-4">
        {propertiesLoading ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-[#3350a3] border-t-transparent rounded-full mx-auto animate-spin" />
            <p className="text-gray-600 mt-2">Loading properties...</p>
          </div>
        ) : !filteredProperties.length ? (
          <div className="text-center py-8">
            <Building className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">
              {searchQuery ? "No properties found matching your search." : "No properties available."}
            </p>
          </div>
        ) : (
          filteredProperties.map((property) => {
            const isSelected = selectedSet.has(property.id);
            return (
              <div
                key={property.id}
                className={`border rounded-xl p-3 md:p-4 cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? "border-[#3350a3] bg-[#3350a3]/10 shadow-lg"
                    : "border-gray-200 hover:border-gray-300 bg-white/70 hover:shadow-md"
                }`}
                onClick={() => onToggleProperty(property.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-3">
                      <div className="relative mr-3 flex-shrink-0">
                        <div
                          className={`w-4 h-4 rounded-sm border-2 flex items-center justify-center transition-all duration-200 ${
                            isSelected ? "bg-[#3350a3] border-[#3350a3]" : "border-gray-300 bg-white"
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                      </div>
                      <h3 className="font-semibold text-gray-900 text-base md:text-lg leading-tight">
                        {normalizeText(
                          property.projectName || property.ProjectName || property.name || "Unknown Property",
                        )}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3 text-xs md:text-sm text-gray-600">
                      <div className="flex items-center">
                        <Building className="h-3 w-3 mr-2 text-[#3350a3] flex-shrink-0" />
                        <span className="truncate">
                          {normalizeText(
                            property.developerName ||
                              property.BuilderName ||
                              property.builderName ||
                              "Unknown Builder",
                          )}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-3 w-3 mr-2 text-[#3350a3] flex-shrink-0" />
                        <span className="truncate">
                          {normalizeText(
                            property.location || property.AreaName || property.Area || property.area || "Unknown Location",
                          )}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <IndianRupee className="h-3 w-3 mr-2 text-[#3350a3] flex-shrink-0" />
                        <span className="truncate">
                          ₹{(property.PriceSheet || property.pricePerSqft || property.Price_per_sft || 0).toLocaleString()}
                          /sqft
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-2 text-[#3350a3] flex-shrink-0" />
                        <span className="truncate">
                          {formatPossessionDate(property.possessionDate || property.Possession_Date || property.Possession_date)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});

export default function SecondOpinionPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [trafficSource, setTrafficSource] = useState<TrafficSource | null>(null);
  const [personalizedContent, setPersonalizedContent] = useState<PersonalizedContent | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get utm_term from URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const utmTerm = urlParams.get('utm_term');

  // Detect and set traffic source on component mount
  useEffect(() => {
    const source = detectTrafficSource();
    const content = getPersonalizedContent(source, 'second-opinion');
    setTrafficSource(source);
    setPersonalizedContent(content);
    trackTrafficSource(source);
  }, []);

  // Debounce search query to avoid re-filtering on every keystroke
  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearchQuery(value);
    }, 300);
  }, []);

  // Fetch properties from Supabase MV (no Express)
  const { data: apiResponse, isLoading: propertiesLoading } = useQuery<{ properties: Property[] }>({
    queryKey: ['second-opinion-properties-supabase'],
    queryFn: async () => {
      const result = await fetchPropertiesListFromSupabase();
      return { properties: result.properties as unknown as Property[] };
    },
    staleTime: 10 * 60 * 1000,
  });

  const properties = apiResponse?.properties || [];

  // Debug logging (remove in production)
  // console.log('API Response:', apiResponse);
  // console.log('Properties count:', properties.length);
  // console.log('First property:', properties[0]);

  const form = useForm<FormValues>({
    resolver: zodResolver(secondOpinionFormSchema),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: {
      fullName: "",
      email: "",
      phone: {
        countryCode: "+91",
        phoneNumber: "",
      },
      selectedProperties: [],
      additionalRequirements: "",
      terms: false,
    },
  });

  const PHONE_MAX_LENGTH: Record<string, number> = {
    "+91": 10,
    "+1": 10,
    "+44": 10,
    "+61": 9,
  };
  const selectedCountryCode = form.watch("phone.countryCode");
  const phoneMaxLength = PHONE_MAX_LENGTH[selectedCountryCode] ?? 15;

  // Filter properties based on debounced search query (memoized to avoid work on every rerender)
  const filteredProperties = useMemo(() => {
    if (!debouncedSearchQuery) return properties;
    const query = debouncedSearchQuery.toLowerCase();
    return properties.filter((property) => {
      const projectName = property.projectName || property.ProjectName || property.name || "";
      const builderName = property.developerName || property.BuilderName || property.builderName || "";
      const area = property.location || property.AreaName || property.Area || property.area || "";
      return (
        projectName.toLowerCase().includes(query) ||
        builderName.toLowerCase().includes(query) ||
        area.toLowerCase().includes(query)
      );
    });
  }, [properties, debouncedSearchQuery]);

  // Handle property selection
  const togglePropertySelection = useCallback((propertyId: string) => {
    if (!propertyId) {
      console.error('Property ID is missing');
      return;
    }

    try {
      const updatedSelection = selectedPropertyIds.includes(propertyId)
        ? selectedPropertyIds.filter(id => id !== propertyId)
        : [...selectedPropertyIds, propertyId];

      setSelectedPropertyIds(updatedSelection);
      form.setValue('selectedProperties', updatedSelection);
    } catch (error) {
      console.error('Error toggling property selection:', error);
    }
  }, [form, selectedPropertyIds]);

  // Get selected property details for display
  const selectedProperties = properties.filter(property =>
    selectedPropertyIds.includes(property.id)
  );

  // Format phone number for submission
  const formatPhoneNumber = (countryCode: string, phoneNumber: string) => {
    return `${countryCode}${phoneNumber}`;
  };

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);

    try {
      // Get selected property details
      const propertyDetails = selectedProperties.map(property => ({
        name: property.projectName || property.ProjectName || property.name || 'Unknown Property',
        builder: property.developerName || property.BuilderName || property.builderName || 'Unknown Builder',
        location: property.location || property.AreaName || property.Area || property.area || 'Unknown Location',
        price: property.PriceSheet || property.pricePerSqft || property.Price_per_sft || 0,
        possession: property.possessionDate || property.Possession_Date || property.Possession_date || 'TBD',
        rera: property.reraNumber || property.RERA_Number || 'N/A',
      }));

      // Format data for Zoho submission
      const formattedData = {
        ...data,
        phone: formatPhoneNumber(data.phone.countryCode, data.phone.phoneNumber),
        selectedProperties: propertyDetails,
        totalProperties: selectedPropertyIds.length,
        serviceType: 'Second Opinion Services',
      };

      // Submit to Zoho CRM
      const zohoResult = await submitToZoho(formattedData, FORM_TYPES.SECOND_OPINION);

      if (zohoResult.success) {
        console.log("Second opinion request submitted to Zoho CRM successfully");
      } else {
        console.warn("Failed to submit to Zoho CRM:", zohoResult.error);
      }

      // Redirect to thank you page regardless of Zoho result
      setLocation("/thank-you-secondopinion");
    } catch (error) {
      console.error("Error submitting form:", error);
      toast({
        title: "Submission Error",
        description: "There was a problem submitting your request. Please try again.",
        variant: "destructive",
      });

      // Redirect to thank you page even on error for consistent UX
      setLocation("/thank-you-secondopinion");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    // Sync selected properties with form
    form.setValue('selectedProperties', selectedPropertyIds);
  }, [selectedPropertyIds, form]);

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#3350a3]/5 via-white to-[#3350a3]/10 relative overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 opacity-10">
          <motion.div
            animate={{
              backgroundPosition: ["0% 0%", "100% 100%"],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              repeatType: "reverse"
            }}
            className="w-full h-full bg-gradient-to-r from-[#3350a3] via-[#4a6cb7] to-[#3350a3] bg-[length:200%_200%]"
          />
        </div>

        <div className="pt-24 pb-20 relative z-10">
          <Container>
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, type: "spring", bounce: 0.3 }}
              className="max-w-2xl mx-auto text-center"
            >
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl p-12 border border-white/20">
                {/* Success animation */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.2, type: "spring", bounce: 0.5 }}
                  className="w-20 h-20 bg-gradient-to-r from-[#3350a3] to-[#4a6cb7] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
                >
                  <CheckCircle2 className="w-10 h-10 text-white" />
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-3xl font-bold mb-4 bg-gradient-to-r from-[#3350a3] to-[#4a6cb7] bg-clip-text text-transparent"
                >
                  Request Submitted Successfully!
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="text-gray-600 mb-8 text-lg"
                >
                  Thank you for your second opinion request. Our property experts will review your selected properties and contact you within 24 hours.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <Button
                    onClick={() => {
                      setIsSubmitted(false);
                      setSelectedPropertyIds([]);
                      form.reset();
                    }}
                    className="bg-gradient-to-r from-[#3350a3] to-[#4a6cb7] hover:from-[#284080] hover:to-[#3a5aa7] text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  >
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Submit Another Request
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          </Container>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Second Opinion Services | Expert Property Review - Relai</title>
        <meta
          name="description"
          content="Get expert second opinions on your shortlisted properties from Relai's experienced real estate professionals. Make informed property decisions with confidence."
        />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-[#3350a3]/5 via-white to-[#3350a3]/10 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 opacity-5">
          <motion.div
            animate={{
              backgroundPosition: ["0% 0%", "100% 100%"],
            }}
            transition={{
              duration: 30,
              repeat: Infinity,
              repeatType: "reverse"
            }}
            className="w-full h-full bg-gradient-to-r from-[#3350a3] via-[#5570c7] to-[#3350a3] bg-[length:400%_400%]"
          />
        </div>

        {/* Static decorative elements - no continuous animation for performance */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-4 h-4 bg-[#3350a3] rounded-full opacity-10" />
          <div className="absolute top-1/3 right-1/4 w-6 h-6 bg-[#4a6cb7] rounded-full opacity-10" />
          <div className="absolute bottom-1/4 left-1/3 w-3 h-3 bg-[#5570c7] rounded-full opacity-10" />
        </div>

        {/* Hero Section - Tidbit Health Style */}
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
          {/* Background Image */}
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `linear-gradient(rgba(51, 80, 163, 0.8), rgba(51, 80, 163, 0.6)), url(${propertyBg})`
            }}
          />

          {/* Hero Content */}
          <div className="relative z-10 max-w-6xl mx-auto px-4 text-center text-white">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
                {utmTerm ? (
                  <>
                    Buying a Home from {utmTerm}?
                    <br />
                    Verify with Relai's
                    <br />
                    Second Opinion
                  </>
                ) : (
                  <>
                    Expert Property Second
                    <br />
                    Opinions From the Comfort
                    <br />
                    of Your Home in India
                  </>
                )}
              </h1>

              <p className="text-xl md:text-2xl mb-8 text-white/90 max-w-2xl mx-auto">
                {utmTerm ? (
                  `Relai provides a detailed report on all ${utmTerm} projects with 45+ data points — from legal checks to resale potential — so you buy with confidence.`
                ) : (
                  "Get a detailed report of your short listed properties with 45+ data points from water scarcity to ground vehicle movement"
                )}
              </p>

              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  onClick={() => {
                    const formSection = document.getElementById('second-opinion-form');
                    if (formSection) {
                      formSection.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="bg-white text-[#3350a3] hover:bg-gray-100 px-8 py-4 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  {utmTerm ? `Get My Second Opinion on ${utmTerm}` : "Get My Second Opinion"}
                </Button>
              </motion.div>
            </motion.div>
          </div>

          {/* Floating WhatsApp Chat Widget */}
          <div className="absolute bottom-8 right-8 bg-white rounded-lg shadow-lg p-4 max-w-sm">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#4A9B8E' }}>
                <span className="text-white text-sm">💬</span>
              </div>
              <div>
                <p className="text-sm text-gray-800 font-medium">Need help? Chat with our property experts instantly</p>
                <div className="mt-2">
                  <a
                    href="https://wa.me/917331112955"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-white px-3 py-1 rounded text-xs transition-colors"
                    style={{ backgroundColor: '#4A9B8E', borderColor: '#4A9B8E' }}
                    onMouseEnter={(e) => (e.target as HTMLElement).style.backgroundColor = '#3A7B6E'}
                    onMouseLeave={(e) => (e.target as HTMLElement).style.backgroundColor = '#4A9B8E'}
                  >
                    💬 WhatsApp Contact
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>



        <div className="pb-20 relative z-10">
          <Container>

            {/* Step-by-Step Process Section - Moved to come first */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.3 }}
              className="mt-8 md:mt-12 mb-16 md:mb-20"
            >
              <div className="text-center mb-8 md:mb-12">
                <motion.h2
                  initial={{ opacity: 0, y: 30, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.5, type: "spring", bounce: 0.3 }}
                  className="text-2xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-[#3250aa] to-[#1f2386] bg-clip-text text-transparent"
                >
                  Our Expert Review Process
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.7 }}
                  className="text-gray-600 text-base md:text-lg max-w-2xl mx-auto px-4"
                >
                  A comprehensive 6-step validation process to ensure you make the right property decision
                </motion.p>
              </div>

              <div className="max-w-4xl mx-auto px-4">
                <div className="relative">
                  {/* Animated Connecting Line - Hidden on mobile */}
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "100%", opacity: 0.3 }}
                    transition={{ duration: 2, delay: 1, ease: "easeInOut" }}
                    className="hidden md:block absolute left-1/2 transform -translate-x-1/2 w-1 bg-gradient-to-b from-[#3250aa] to-[#1f2386]"
                  ></motion.div>

                  {/* Process Steps */}
                  <div className="space-y-8 md:space-y-16">
                    {[
                      {
                        step: "01",
                        title: "Submit Your Property List",
                        description: "Share your shortlisted properties with our experts through our secure platform",
                        icon: "📝",
                        color: "from-[#3250aa] to-[#1f2386]"
                      },
                      {
                        step: "02",
                        title: "Expert Property Analysis",
                        description: "Our certified real estate professionals thoroughly review each property on your list",
                        icon: "👨‍💼",
                        color: "from-[#1f2386] to-[#3250aa]"
                      },
                      {
                        step: "03",
                        title: "45+ Data Point Assessment",
                        description: "Comprehensive evaluation covering location, pricing, legal clearances, amenities, and future prospects",
                        icon: "📊",
                        color: "from-[#3250aa] to-[#1f2386]"
                      },
                      {
                        step: "04",
                        title: "Reviews & Social Validation",
                        description: "Analysis of Google reviews, social media feedback, and community opinions about the properties",
                        icon: "⭐",
                        color: "from-[#1f2386] to-[#3250aa]"
                      },
                      {
                        step: "05",
                        title: "Structured Documentation",
                        description: "Professional report with detailed findings, comparisons, and recommendations for each property",
                        icon: "📋",
                        color: "from-[#3250aa] to-[#1f2386]"
                      },
                      {
                        step: "06",
                        title: "Personal Consultation",
                        description: "One-on-one meeting to explain our findings and answer all your questions personally",
                        icon: "🤝",
                        color: "from-[#1f2386] to-[#3250aa]"
                      }
                    ].map((item, index) => (
                      <motion.div
                        key={index}
                        initial={{
                          opacity: 0,
                          x: index % 2 === 0 ? -100 : 100,
                          y: 50,
                          scale: 0.8,
                          rotate: index % 2 === 0 ? -5 : 5
                        }}
                        animate={{
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scale: 1,
                          rotate: 0
                        }}
                        transition={{
                          delay: 1.2 + index * 0.15,
                          duration: 0.8,
                          type: "spring",
                          bounce: 0.4
                        }}
                        whileInView={{
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scale: 1,
                          rotate: 0
                        }}
                        viewport={{ once: false, margin: "-100px" }}
                        className={`relative flex flex-col md:flex-row items-center ${index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}
                      >
                        {/* Mobile Layout */}
                        <div className="md:hidden w-full">
                          <motion.div
                            whileHover={{
                              scale: 1.02,
                              y: -2,
                              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
                            }}
                            whileTap={{ scale: 0.98 }}
                            className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-gray-100"
                          >
                            <div className="flex items-start space-x-4">
                              <motion.div
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{
                                  delay: 1.5 + index * 0.15,
                                  duration: 0.6,
                                  type: "spring",
                                  bounce: 0.6
                                }}
                                whileHover={{ scale: 1.1, rotate: 5 }}
                                className={`w-12 h-12 rounded-full bg-gradient-to-br ${item.color} flex items-center justify-center text-white font-bold text-lg shadow-lg`}
                              >
                                <motion.span
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: 1.8 + index * 0.15 }}
                                >
                                  {item.step}
                                </motion.span>
                              </motion.div>
                              <div className="flex-1">
                                <motion.div
                                  initial={{ scale: 0, rotate: -90 }}
                                  animate={{ scale: 1, rotate: 0 }}
                                  transition={{
                                    delay: 1.6 + index * 0.15,
                                    duration: 0.5,
                                    type: "spring"
                                  }}
                                  whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                                  className="text-2xl mb-2"
                                >
                                  {item.icon}
                                </motion.div>
                                <motion.h3
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: 1.7 + index * 0.15, duration: 0.5 }}
                                  className="font-semibold text-gray-900 text-lg mb-2"
                                >
                                  {item.title}
                                </motion.h3>
                                <motion.p
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: 1.9 + index * 0.15, duration: 0.5 }}
                                  className="text-gray-600 text-sm leading-relaxed"
                                >
                                  {item.description}
                                </motion.p>
                              </div>
                            </div>
                          </motion.div>
                        </div>

                        {/* Desktop Layout */}
                        <div className="hidden md:block w-1/2">
                          <div className={`${index % 2 === 0 ? 'text-right pr-8' : 'text-left pl-8'}`}>
                            <motion.div
                              whileHover={{
                                scale: 1.08,
                                y: -5,
                                rotateY: 5,
                                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)"
                              }}
                              whileTap={{ scale: 0.98 }}
                              initial={{ rotateY: 0 }}
                              className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-100"
                            >
                              <motion.div
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{
                                  delay: 1.6 + index * 0.15,
                                  duration: 0.5,
                                  type: "spring",
                                  bounce: 0.5
                                }}
                                whileHover={{
                                  scale: 1.1,
                                  rotate: [0, -10, 10, -10, 10, 0],
                                  transition: { duration: 0.5 }
                                }}
                                className="text-4xl mb-4"
                              >
                                {item.icon}
                              </motion.div>
                              <h3 className="font-semibold text-gray-900 text-xl mb-3">{item.title}</h3>
                              <p className="text-gray-600 leading-relaxed">{item.description}</p>
                            </motion.div>
                          </div>
                        </div>

                        {/* Step Number Circle - Desktop Only */}
                        <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 z-10">
                          <motion.div
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{
                              delay: 1.5 + index * 0.15,
                              duration: 0.6,
                              type: "spring",
                              bounce: 0.6
                            }}
                            whileHover={{
                              scale: 1.2,
                              rotate: 360,
                              boxShadow: "0 0 25px rgba(50, 80, 170, 0.5)"
                            }}
                            whileTap={{ scale: 0.95 }}
                            className={`w-16 h-16 rounded-full bg-gradient-to-br ${item.color} flex items-center justify-center text-white font-bold text-xl shadow-2xl`}
                          >
                            <motion.span
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 1.8 + index * 0.15 }}
                            >
                              {item.step}
                            </motion.span>
                          </motion.div>
                        </div>

                        <div className="hidden md:block w-1/2"></div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Dynamic Testimonial Section - Shows for Facebook traffic */}
            {personalizedContent?.testimonial && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.8 }}
                className="mb-16 max-w-4xl mx-auto"
              >
                <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-lg">
                  <CardContent className="p-8">
                    <div className="text-center">
                      <div className="mb-6">
                        <div className="flex justify-center space-x-1 mb-4">
                          {[...Array(5)].map((_, i) => (
                            <svg key={i} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 24 24">
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                          ))}
                        </div>
                        <blockquote className="text-lg md:text-xl text-gray-700 italic mb-4">
                          "{personalizedContent.testimonial.text}"
                        </blockquote>
                        <div className="text-[#3350a3] font-semibold">
                          - {personalizedContent.testimonial.author}
                        </div>
                        <div className="text-gray-600 text-sm">
                          {personalizedContent.testimonial.role}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Dynamic Benefits Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.9 }}
              className="mb-16"
            >
              <div className="text-center mb-8">
                <h2 className="text-2xl md:text-3xl font-bold mb-4">
                  Why Choose Our Second Opinion Service?
                </h2>
                {/* Debug indicator - shows which personalization is active */}
                {trafficSource && (
                  <div className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium mb-4">
                    Personalized for: {trafficSource.source === 'google' ? 'Google Search' : trafficSource.source === 'facebook' ? 'Facebook Campaign' : trafficSource.source === 'organic' ? 'Organic Traffic' : 'Direct Visit'}
                    {trafficSource.keyword && ` • Keywords: ${trafficSource.keyword}`}
                    {trafficSource.campaign && ` • Campaign: ${trafficSource.campaign}`}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
                {personalizedContent?.benefits.map((benefit, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 1 + index * 0.1 }}
                    className="bg-white/80 backdrop-blur-sm rounded-lg p-4 shadow-md border border-gray-100"
                  >
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="h-5 w-5 text-[#3350a3] flex-shrink-0" />
                      <span className="text-sm font-medium text-gray-700">{benefit}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Main Form - Single Column with Property Selection Inside */}
            <motion.div
              id="second-opinion-form"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="max-w-4xl mx-auto"
            >
              <Card className="bg-white/80 backdrop-blur-sm shadow-2xl border-0">
                <CardHeader className="text-center pb-6">
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-[#3250aa] to-[#1f2386] bg-clip-text text-transparent">
                    Submit Your Second Opinion Request
                  </CardTitle>
                  <p className="text-gray-600 mt-2">Fill in your details and select properties for expert review</p>
                </CardHeader>
                <CardContent className="p-8">
                  <Form {...form}>
                    <form id="second-opinion-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                      {/* Personal Information Section */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Full Name */}
                        <FormField
                          control={form.control}
                          name="fullName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center text-gray-700 font-medium">
                                <User className="h-4 w-4 mr-2 text-[#3350a3]" />
                                Full Name
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter your full name"
                                  type="text"
                                  inputMode="text"
                                  autoComplete="name"
                                  enterKeyHint="next"
                                  spellCheck={false}
                                  {...field}
                                  className="bg-white/70 border-gray-200 focus:border-[#3350a3] focus:ring-[#3350a3]"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Email */}
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center text-gray-700 font-medium">
                                <Mail className="h-4 w-4 mr-2 text-[#3350a3]" />
                                Email Address
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter your email address"
                                  type="email"
                                  inputMode="email"
                                  autoComplete="email"
                                  enterKeyHint="next"
                                  spellCheck={false}
                                  autoCapitalize="none"
                                  {...field}
                                  className="bg-white/70 border-gray-200 focus:border-[#3350a3] focus:ring-[#3350a3]"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Phone */}
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center text-gray-700 font-medium">
                              <Phone className="h-4 w-4 mr-2 text-[#3350a3]" />
                              Phone Number
                            </FormLabel>
                            <div className="flex gap-3">
                              <FormControl>
                                <select
                                  value={field.value.countryCode}
                                  onChange={(e) => field.onChange({
                                    ...field.value,
                                    countryCode: e.target.value
                                  })}
                                  className="w-24 rounded-md border border-gray-200 bg-white/70 px-3 py-2 text-sm focus:border-[#3350a3] focus:ring-[#3350a3]"
                                >
                                  {COUNTRY_CODES.map((c) => (
                                    <option key={c.code} value={c.code}>
                                      {c.flag} {c.code}
                                    </option>
                                  ))}
                                </select>
                              </FormControl>
                              <FormControl>
                                <Input
                                  placeholder="Enter phone number"
                                  type="tel"
                                  inputMode="tel"
                                  autoComplete="tel"
                                  enterKeyHint="done"
                                  maxLength={phoneMaxLength}
                                  value={field.value.phoneNumber}
                                  onChange={(e) => {
                                    // Strip non-numeric characters and enforce max length for selected country
                                    const numeric = e.target.value
                                      .replace(/\D/g, '')
                                      .slice(0, phoneMaxLength);
                                    field.onChange({ ...field.value, phoneNumber: numeric });
                                  }}
                                  className="flex-1 bg-white/70 border-gray-200 focus:border-[#3350a3] focus:ring-[#3350a3]"
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />


                      {/* Additional Requirements with Property Selection */}
                      <div className="space-y-6">
                        <FormField
                          control={form.control}
                          name="additionalRequirements"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Additional Requirements (Optional)</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Any specific aspects you'd like our experts to focus on (e.g., investment potential, legal compliance, pricing analysis)..."
                                  className="min-h-[120px] bg-white/70 border-gray-200 focus:border-[#3350a3] focus:ring-[#3350a3]"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Property Selection Section */}
                        <PropertySelectionSection
                          propertiesLoading={propertiesLoading}
                          filteredProperties={filteredProperties}
                          searchQuery={searchQuery}
                          onSearchChange={handleSearchChange}
                          selectedPropertyIds={selectedPropertyIds}
                          onToggleProperty={togglePropertySelection}
                        />
                      </div>

                      {/* Terms and Conditions */}
                      <FormField
                        control={form.control}
                        name="terms"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 bg-gray-50 rounded-lg p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                className="mt-1"
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel className="text-sm text-gray-700">
                                I agree to the{" "}
                                <span className="text-[#3350a3] hover:underline cursor-pointer">
                                  terms and conditions
                                </span>{" "}
                                and{" "}
                                <span className="text-[#3350a3] hover:underline cursor-pointer">
                                  privacy policy
                                </span>
                              </FormLabel>
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />

                      {/* Submit Button */}
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full bg-gradient-to-r from-[#3350a3] to-[#4a6cb7] hover:from-[#284080] hover:to-[#3a5aa7] text-white py-3 md:py-4 px-4 md:px-6 text-sm md:text-lg font-medium md:font-semibold rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform"
                        >
                          {isSubmitting ? (
                            <div className="flex items-center justify-center">
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="w-4 h-4 md:w-5 md:h-5 border-2 border-white border-t-transparent rounded-full mr-2"
                              />
                              <span className="hidden sm:inline">Submitting Request...</span>
                              <span className="sm:hidden">Submitting...</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center">
                              <Sparkles className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                              <span className="hidden sm:inline">Submit Second Opinion Request{selectedPropertyIds.length > 0 ? ` (${selectedPropertyIds.length} properties)` : ''}</span>
                              <span className="sm:hidden">Submit Request{selectedPropertyIds.length > 0 ? ` (${selectedPropertyIds.length})` : ''}</span>
                              <ArrowRight className="w-4 h-4 md:w-5 md:h-5 ml-2" />
                            </div>
                          )}
                        </Button>
                      </motion.div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </motion.div>


          </Container>
        </div>
      </div>
    </>
  );
}