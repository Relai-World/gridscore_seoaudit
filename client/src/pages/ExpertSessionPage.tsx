import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Container from "@/components/ui/container";
import { useToast } from "@/hooks/use-toast";
import { Helmet } from "react-helmet";
import { submitToZoho, FORM_TYPES } from "@/utils/zohoIntegration";
import {
    Phone,
    Mail,
    X,
    Zap,
    Calculator,
    FileText,
    Users,
    CheckCircle,
    Clock,
    Calendar
} from "lucide-react";
import PropertyPreferenceForm from "@/components/property/PropertyPreferenceForm";
import { PropertyPreference } from "@/pages/PropertyWizardPage";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { calendarService, TimeSlot } from "@/utils/calendarService";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const ExpertSessionPage = () => {
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: ""
    });
    const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [showStickyCTA, setShowStickyCTA] = useState(false);
    const [showSuccessScreen, setShowSuccessScreen] = useState(false);

    // State for the questionnaire
    const [showQuestionnaire, setShowQuestionnaire] = useState(true);
    const [preferences, setPreferences] = useState<PropertyPreference>({});

    // State for calendar booking
    const [date, setDate] = useState<Date | undefined>(undefined);
    const [time, setTime] = useState<string>("");
    const [availableTimeSlots, setAvailableTimeSlots] = useState<TimeSlot[]>([]);

    const loadAvailableTimeSlots = async (selectedDate: Date) => {
        try {
            const slots = await calendarService.getAvailableTimeSlots(selectedDate);
            setAvailableTimeSlots(slots);
        } catch (error) {
            console.error('Error loading time slots:', error);
            setAvailableTimeSlots([]);
        }
    };

    const handleDateSelect = (selectedDate: Date | undefined) => {
        setDate(selectedDate);
        setTime(""); // Reset time when date changes
        if (selectedDate) {
            loadAvailableTimeSlots(selectedDate);
        } else {
            setAvailableTimeSlots([]);
        }
    };

    const { toast } = useToast();

    const campaignContent = {
        headline: "Make Your Next Property Move a Masterstroke",
        copy: "Buying a home is one of life's biggest decisions. Don't leave it to chance. Schedule a one-on-one session with our Real Estate Advisory experts to analyze 45+ critical data points and secure your perfect future home."
    };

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

    const handlePreferencesSubmit = (data: PropertyPreference) => {
        setPreferences(data);
        setShowQuestionnaire(false);
        // Scroll to contact form
        setTimeout(() => {
            document.getElementById('contact-details-form')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate all fields
        const errors: { [key: string]: string } = {};
        errors.name = validateName(formData.name);
        errors.email = validateEmail(formData.email);
        errors.phone = validatePhone(formData.phone);

        setFormErrors(errors);

        // Check for date and time if it's an expert session
        if (!date) errors.date = "Please select a preferred date";
        if (!time) errors.time = "Please select a time slot";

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
            // Create calendar appointment
            if (date && time) {
                const { start, end } = calendarService.parseTimeSlotToDateTime(date, time);
                const calendarEvent = {
                    title: `Expert Session - ${formData.name}`,
                    start,
                    end,
                    attendeeEmail: formData.email,
                    attendeeName: formData.name,
                    description: `Expert Session Booking.\nPhone: ${formData.phone}\nPreferences: ${JSON.stringify(preferences)}`
                };

                const calendarResult = await calendarService.createAppointment(calendarEvent);
                if (!calendarResult.success) {
                    console.warn('Failed to create calendar appointment:', calendarResult.error);
                    // We continue even if calendar fails, but ideally we should alert or handle it. 
                    // For now continuing to Zoho as primary record.
                }
            }

            // Submit to Zoho CRM
            const zohoFormData = {
                ...formData,
                serviceType: 'Expert Session',
                preferences: preferences, // Include the captured preferences
                source: 'Expert Session Page',
                appointmentDate: date ? format(date, 'yyyy-MM-dd') : '',
                appointmentTime: time
            };

            const zohoResult = await submitToZoho(zohoFormData, FORM_TYPES.EXPERT_CONSULTATION); // Using webinar type as it's similar

            if (zohoResult.success) {
                setShowSuccessScreen(true);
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



    return (
        <>
            <Helmet>
                <title>{campaignContent.headline} | Relai</title>
                <meta
                    name="description"
                    content={`${campaignContent.copy} Join our exclusive expert session.`}
                />
            </Helmet>

            <div className="min-h-screen py-16 md:py-24 pt-24 bg-[#f8fbff]"> {/* Light background */}
                <Container>
                    {/* Hero Section */}
                    <div className="text-center mb-16">
                        <Badge className="mb-4 bg-[#3350a3]/10 text-[#3350a3] hover:bg-[#3350a3]/20 px-4 py-2 text-sm border-0">
                            Exclusive Real Estate Advisory
                        </Badge>
                        <Badge className="mb-4 ml-2 bg-[#2ecc71]/10 text-[#2ecc71] hover:bg-[#2ecc71]/20 px-4 py-2 text-sm border-0">
                            100% UNBIASED
                        </Badge>
                        <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
                            {campaignContent.headline}
                        </h1>
                        <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                            {campaignContent.copy}
                        </p>

                        <div className="flex justify-center gap-4">
                            <Button
                                onClick={() => document.getElementById('find-property-form')?.scrollIntoView({ behavior: 'smooth' })}
                                className="bg-[#3350a3] hover:bg-[#2a4082] text-white px-8 py-6 text-lg rounded-xl shadow-xl hover:scale-105 transition-all duration-300"
                            >
                                <Phone className="mr-2 h-5 w-5" />
                                Book Expert Session
                            </Button>
                        </div>
                    </div>

                    {/* Sticky CTA */}
                    {showStickyCTA && (
                        <div className="fixed top-4 right-4 z-50 lg:block hidden">
                            <Button
                                onClick={() => document.getElementById('registration-section')?.scrollIntoView({ behavior: 'smooth' })}
                                className="bg-[#3350a3] hover:bg-[#2a4082] text-white shadow-lg"
                            >
                                <Phone className="mr-2 h-4 w-4" />
                                Book Expert Session
                            </Button>
                        </div>
                    )}

                    {/* Mobile Sticky CTA */}
                    {showStickyCTA && (
                        <div className="fixed bottom-4 left-4 right-4 z-50 lg:hidden">
                            <Button
                                onClick={() => document.getElementById('find-property-form')?.scrollIntoView({ behavior: 'smooth' })}
                                className="w-full bg-[#3350a3] hover:bg-[#2a4082] text-white shadow-lg py-3"
                            >
                                <Phone className="mr-2 h-4 w-4" />
                                Book Expert Session
                            </Button>
                        </div>
                    )}

                    {/* Registration Section */}
                    <div id="registration-section" className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                        {/* Left Column: Benefits/Description */}
                        <div>
                            {/* Comparison Section */}
                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-8 shadow-sm">
                                <div className="grid grid-cols-2 text-center">
                                    <div className="p-4 border-b border-r border-gray-100 bg-red-50">
                                        <h3 className="font-bold text-red-600 uppercase tracking-wider text-sm">On Your Own</h3>
                                    </div>
                                    <div className="p-4 border-b border-gray-100 bg-blue-50">
                                        <h3 className="font-bold text-[#3350a3] uppercase tracking-wider text-sm">Relai Expert Call</h3>
                                    </div>
                                </div>
                                <div className="text-sm">
                                    {[
                                        { neg: "Guesswork pricing", pos: "Data-driven best price negotiation" },
                                        { neg: "Paperwork headaches", pos: "Expert-verified paperwork" },
                                        { neg: "Zero help if deal goes bad", pos: "Loan assistance & tracking" },
                                        { neg: "You're on your own after payment", pos: "Liquidation assistance" }
                                    ].map((item, i) => (
                                        <div key={i} className="grid grid-cols-2 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                            <div className="p-4 flex items-start gap-2 border-r border-gray-100 text-gray-500">
                                                <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                                                <span>{item.neg}</span>
                                            </div>
                                            <div className="p-4 flex items-start gap-2 text-gray-900 font-medium bg-blue-50/30">
                                                <CheckCircle className="h-4 w-4 text-[#2ecc71] shrink-0 mt-0.5" />
                                                <span>{item.pos}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Benefits Card */}
                            <Card className="border border-[#3350a3]/20 bg-white shadow-lg overflow-hidden relative">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/50 rounded-full blur-3xl -mr-16 -mt-16"></div>
                                <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-100/50 rounded-full blur-2xl -ml-12 -mb-12"></div>

                                <CardContent className="p-6 relative z-10">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="p-2 bg-[#3350a3] rounded-lg shadow-lg shadow-blue-200">
                                            <Zap className="h-6 w-6 text-white" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-lg text-gray-900 leading-tight">Missed the Free Expert Call?</h4>
                                            <p className="text-gray-500 text-xs text-muted-foreground">Don't miss out on these exclusive benefits</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors">
                                            <div className="mt-1 bg-green-100 p-1 rounded-full">
                                                <CheckCircle className="h-3 w-3 text-green-600" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-gray-900 block">Free AI Property Matchmaking</span>
                                                <span className="text-xs text-gray-500">Across 1200+ RERA Verified properties</span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors">
                                            <div className="mt-1 bg-blue-100 p-1 rounded-full">
                                                <FileText className="h-3 w-3 text-[#3350a3]" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-gray-900 block">45+ Data Point Check</span>
                                                <span className="text-xs text-gray-500">For all your shortlisted properties</span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors">
                                            <div className="mt-1 bg-purple-100 p-1 rounded-full">
                                                <Calculator className="h-3 w-3 text-purple-600" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-gray-900 block">Financial Assistance</span>
                                                <span className="text-xs text-gray-500">Legal advice & 1st EMI on us (upto ₹1L)</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-gray-100">
                                        <div className="flex items-center justify-between text-xs text-gray-500">
                                            <span>Limited slots available</span>
                                            <span className="flex items-center text-orange-600 font-medium">
                                                <Clock className="h-3 w-3 mr-1" />
                                                Filling fast
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right Column: Questionnaire & Form */}
                        <Card id="find-property-form" className="border border-gray-200 shadow-xl overflow-hidden bg-white">
                            {!showQuestionnaire && (
                                <CardHeader className="bg-[#3350a3] text-white">
                                    <CardTitle className="text-center font-semibold text-xl">
                                        Complete Registration
                                    </CardTitle>
                                </CardHeader>
                            )}
                            <CardContent className="p-6 bg-white">
                                {showQuestionnaire ? (
                                    <div className="py-2">
                                        <PropertyPreferenceForm
                                            initialValues={{}}
                                            onSubmit={handlePreferencesSubmit}
                                        />
                                    </div>
                                ) : (
                                    <form id="contact-details-form" onSubmit={handleSubmit} className="space-y-6 pt-4">
                                        <div className="mb-6 p-4 bg-blue-50 rounded-lg text-sm text-blue-800 border border-blue-100">
                                            Please provide your details to confirm the session.
                                        </div>

                                        <div>
                                            <Label htmlFor="name" className="flex items-center gap-2 mb-1.5">
                                                <Users className="h-4 w-4 text-[#3350a3]" />
                                                Your Name *
                                            </Label>
                                            <Input
                                                id="name"
                                                type="text"
                                                placeholder="Enter your full name"
                                                value={formData.name}
                                                onChange={(e) => handleFieldChange('name', e.target.value)}
                                                required
                                                className={`bg-white ${formErrors.name ? 'border-red-500 focus:ring-red-500' : ''}`}
                                            />
                                            {formErrors.name && (
                                                <p className="text-red-500 text-xs mt-1">
                                                    {formErrors.name}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <Label htmlFor="phone" className="flex items-center gap-2 mb-1.5">
                                                <Phone className="h-4 w-4 text-[#3350a3]" />
                                                WhatsApp Number *
                                            </Label>
                                            <Input
                                                id="phone"
                                                type="tel"
                                                placeholder="Enter your 10-digit mobile number"
                                                value={formData.phone}
                                                onChange={(e) => handleFieldChange('phone', e.target.value)}
                                                required
                                                className={`bg-white ${formErrors.phone ? 'border-red-500 focus:ring-red-500' : ''}`}
                                            />
                                            <p className="text-xs text-gray-500 mt-1.5">We'll send session details to this WhatsApp number</p>
                                            {formErrors.phone && (
                                                <p className="text-red-500 text-xs mt-1">
                                                    {formErrors.phone}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <Label htmlFor="email" className="flex items-center gap-2 mb-1.5">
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
                                                className={`bg-white ${formErrors.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                                            />
                                            <p className="text-xs text-gray-500 mt-1.5">We'll send session confirmation to this email</p>
                                            {formErrors.email && (
                                                <p className="text-red-500 text-xs mt-1">
                                                    {formErrors.email}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-4 pt-2">
                                            <div>
                                                <Label className="flex items-center gap-2 mb-1.5">
                                                    <Calendar className="h-4 w-4 text-[#3350a3]" />
                                                    Session Date *
                                                </Label>
                                                <p className="text-xs text-gray-500 mb-3">Select any future date</p>
                                                <div className="flex justify-center border rounded-lg p-2 bg-gray-50/50">
                                                    <CalendarComponent
                                                        mode="single"
                                                        selected={date}
                                                        onSelect={handleDateSelect}
                                                        disabled={(date) => date < new Date() || date < new Date(new Date().setHours(0, 0, 0, 0))}
                                                        className="rounded-xl border-0 bg-white shadow-sm p-3 w-full"
                                                        classNames={{
                                                            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 w-full",
                                                            month: "space-y-3 w-full",
                                                            caption: "flex justify-center pt-1 relative items-center mb-2",
                                                            caption_label: "text-sm font-semibold text-[#3350a3]",
                                                            nav: "space-x-1 flex items-center bg-gray-50 rounded-lg p-1",
                                                            nav_button: "h-7 w-7 bg-transparent p-0 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-500 hover:text-[#3350a3]",
                                                            table: "w-full border-collapse space-y-1",
                                                            head_row: "flex w-full justify-between mb-1",
                                                            head_cell: "text-blue-900/60 rounded-md w-8 font-medium text-[0.8rem] uppercase tracking-wider",
                                                            row: "flex w-full mt-1 justify-between",
                                                            cell: "h-8 w-8 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-[#3350a3]/5 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                                                            day: "h-8 w-8 p-0 font-normal aria-selected:opacity-100 hover:bg-blue-50 hover:text-[#3350a3] rounded-full transition-all focus:bg-blue-50 focus:text-[#3350a3]",
                                                            day_selected: "bg-[#3350a3] text-white hover:bg-[#2a4082] hover:text-white focus:bg-[#3350a3] focus:text-white shadow-md shadow-blue-200 transform scale-105",
                                                            day_today: "bg-blue-50/50 text-[#3350a3] font-semibold border border-blue-100",
                                                            day_outside: "text-gray-300 opacity-50",
                                                            day_disabled: "text-gray-300 opacity-40 cursor-not-allowed hover:bg-transparent hover:text-gray-300",
                                                            day_hidden: "invisible",
                                                        }}
                                                    />
                                                </div>
                                                {formErrors.date && (
                                                    <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>
                                                )}
                                            </div>
                                        </div>

                                        {date && (
                                            <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                                                <Label className="flex items-center gap-2 mb-1.5">
                                                    <Clock className="h-4 w-4 text-[#3350a3]" />
                                                    Session Time *
                                                </Label>
                                                {availableTimeSlots.length > 0 ? (
                                                    <div className="grid grid-cols-3 gap-2">
                                                        {availableTimeSlots.map((slot) => (
                                                            <button
                                                                key={slot.value}
                                                                type="button"
                                                                disabled={!slot.available}
                                                                onClick={() => setTime(slot.value)}
                                                                className={cn(
                                                                    "px-2 py-2 text-sm rounded-md border transition-all duration-200",
                                                                    time === slot.value
                                                                        ? "bg-[#3350a3] text-white border-[#3350a3] shadow-md transform scale-105"
                                                                        : slot.available
                                                                            ? "bg-white text-gray-700 border-gray-200 hover:border-[#3350a3] hover:text-[#3350a3] hover:bg-blue-50"
                                                                            : "bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed"
                                                                )}
                                                            >
                                                                {slot.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4 text-gray-500 bg-gray-50 rounded-lg border border-dashed">
                                                        No slots available for this date
                                                    </div>
                                                )}
                                                {formErrors.time && (
                                                    <p className="text-red-500 text-xs mt-1">{formErrors.time}</p>
                                                )}
                                            </div>
                                        )}

                                        <Button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full bg-[#3350a3] hover:bg-[#2a4082] text-white py-3 text-lg mt-4 shadow-md"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <Clock className="mr-2 h-5 w-5 animate-spin" />
                                                    Processing...
                                                </>
                                            ) : (
                                                <>
                                                    <Phone className="mr-2 h-5 w-5" />
                                                    Confirm Session
                                                </>
                                            )}
                                        </Button>
                                    </form>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Success Screen Modal */}
                    {showSuccessScreen && (
                        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <Card className="max-w-lg w-full mx-auto shadow-2xl">
                                <CardHeader className="text-center bg-green-600 text-white relative">
                                    <Button
                                        onClick={() => setShowSuccessScreen(false)}
                                        className="absolute top-2 right-2 h-8 w-8 p-0 bg-white/20 hover:bg-white/30"
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                    <CheckCircle className="h-16 w-16 mx-auto mb-4" />
                                    <CardTitle className="text-2xl">Session Booked Successfully! 🎉</CardTitle>
                                    <p className="text-green-100 mt-2">
                                        We've received your request and will contact you within 24 hours.
                                    </p>
                                </CardHeader>
                                <CardContent className="p-6 space-y-6 bg-white">
                                    <div className="text-center">
                                        <h3 className="text-lg font-semibold mb-2 text-gray-900">What's Next?</h3>
                                        <div className="text-sm text-gray-600 space-y-2">
                                            <p>✅ Our expert will review your preferences</p>
                                            <p>✅ We'll call you to schedule the session</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </Container>
            </div>
        </>
    );
};

export default ExpertSessionPage;
