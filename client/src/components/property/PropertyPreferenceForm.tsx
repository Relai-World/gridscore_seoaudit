import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowRight, IndianRupee, Calendar, Building, MapPin, Search } from "lucide-react";
import { PropertyPreference } from "../../pages/PropertyWizardPage";
import { useQuery } from "@tanstack/react-query";
import { fetchPropertiesListFromSupabase } from "@/lib/supabasePropertiesList";

// Fixed budget ranges — always use these regardless of DB price range.
// Must stay in sync with the filtering logic in PropertyWizardPage.
const BUDGET_OPTIONS = [
  { value: "under-50-lakhs",  label: "Under ₹50 Lakhs" },
  { value: "50-75-lakhs",     label: "₹50 Lakhs – ₹75 Lakhs" },
  { value: "75-1-crore",      label: "₹75 Lakhs – ₹1 Crore" },
  { value: "1-1.5-crore",     label: "₹1 Crore – ₹1.5 Crore" },
  { value: "1.5-2-crore",     label: "₹1.5 Crore – ₹2 Crore" },
  { value: "2-3-crore",       label: "₹2 Crore – ₹3 Crore" },
  { value: "3-5-crore",       label: "₹3 Crore – ₹5 Crore" },
  { value: "above-5-crore",   label: "Above ₹5 Crore" },
] as const;

const POSSESSION_OPTIONS = [
  { label: "Not decided yet",  value: "any" },
  { label: "Ready to Move In", value: "ready" },
  { label: "Under 6 Months",   value: "under6" },
  { label: "Under 1 Year",     value: "under1year" },
  { label: "Under 2 Years",    value: "under2years" },
  { label: "More than 2 Years",value: "2plus" },
];

const BHK_OPTIONS = ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "4+ BHK"];

// Validation: budget is required (empty string = not selected)
const formSchema = z.object({
  budget: z
    .string({ required_error: "Please select a budget range" })
    .min(1, "Please select a budget range"),
  possession: z.string().optional(),
  configuration: z.string().optional(),
  locations: z.array(z.string()).optional(),
  otherLocation: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface PropertyPreferenceFormProps {
  initialValues: PropertyPreference;
  onSubmit: (data: PropertyPreference) => void;
}

export default function PropertyPreferenceForm({ initialValues, onSubmit }: PropertyPreferenceFormProps) {
  const [locationSearch, setLocationSearch] = useState("");

  // Fetch locations & configuration options — same query key as the wizard page,
  // so results are shared from cache and no extra network call is made.
  const { data: supabaseListData, isLoading: isLoadingOptions } = useQuery({
    queryKey: ["wizard-properties-supabase"],
    queryFn: fetchPropertiesListFromSupabase,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const allLocations: string[] = (supabaseListData?.locations ?? [])
    .slice()
    .sort((a: string, b: string) => a.localeCompare(b));

  const filteredLocations = locationSearch.trim()
    ? allLocations.filter(l => l.toLowerCase().includes(locationSearch.toLowerCase()))
    : allLocations;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      budget: initialValues.budget || "",
      possession: initialValues.possession || "",
      configuration: initialValues.configuration || "",
      locations: initialValues.locations || [],
      otherLocation: initialValues.otherLocation || "",
    },
  });

  const handleSubmit = (data: FormValues) => {
    onSubmit({
      budget: data.budget || "",
      possession: data.possession || "",
      configuration: data.configuration || "",
      locations: data.locations || [],
      otherLocation: data.otherLocation || "",
    });
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center space-y-2 mb-8"
      >
        <h3 className="text-2xl font-bold text-gray-800">Find Your Ideal Property</h3>
        <p className="text-base text-gray-600">
          Tell us your preferences and we'll match you with the perfect properties
        </p>
      </motion.div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <motion.div
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            {/* ── Budget Range (Required) ── */}
            <motion.div variants={itemVariants}>
              <FormField
                control={form.control}
                name="budget"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-lg font-semibold">
                      <IndianRupee className="h-5 w-5 mr-2 text-[#3350a3]" />
                      Budget Range <span className="text-red-500 ml-1">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={form.formState.errors.budget ? "border-red-500" : ""}>
                          <SelectValue placeholder="Select your budget range" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem
                          value="any"
                          className="border-b border-gray-200 mb-1 pb-1 font-medium text-blue-600"
                        >
                          Not decided yet
                        </SelectItem>
                        {BUDGET_OPTIONS.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                    {field.value === "any" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <p className="text-sm text-green-700">
                          Need help figuring out your budget? Connect with{" "}
                          <a
                            href="https://wa.me/917331112955?text=Hey%20need%20help%20in%20finalizing%20my%20budget%2C%20could%20you%20help%20me%3F"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-green-800 underline hover:text-green-900"
                          >
                            Relai Genie
                          </a>
                          , our AI-powered WhatsApp bot.
                        </p>
                      </motion.div>
                    )}
                  </FormItem>
                )}
              />
            </motion.div>

            {/* ── Possession Timeline ── */}
            <motion.div variants={itemVariants}>
              <FormField
                control={form.control}
                name="possession"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-lg font-semibold">
                      <Calendar className="h-5 w-5 mr-2 text-[#3350a3]" />
                      Possession Timeline
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="When do you need possession?" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        {POSSESSION_OPTIONS.map(opt => (
                          <SelectItem
                            key={opt.value}
                            value={opt.value}
                            className={opt.value === "any" ? "border-b border-gray-200 mb-1 pb-1 font-medium text-blue-600" : ""}
                          >
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                    {field.value === "any" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <p className="text-sm text-green-700">
                          Need help deciding your possession timeline? Connect with{" "}
                          <a
                            href="https://wa.me/917331112955?text=Hey%20need%20help%20in%20deciding%20possession%20timeline%20for%20my%20property%2C%20could%20you%20help%20me%3F"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-green-800 underline hover:text-green-900"
                          >
                            Relai Genie
                          </a>
                          .
                        </p>
                      </motion.div>
                    )}
                  </FormItem>
                )}
              />
            </motion.div>

            {/* ── Property Configuration ── */}
            <motion.div variants={itemVariants}>
              <FormField
                control={form.control}
                name="configuration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-lg font-semibold">
                      <Building className="h-5 w-5 mr-2 text-[#3350a3]" />
                      Property Configuration
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select property configuration" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="any" className="border-b border-gray-200 mb-1 pb-1 font-medium text-blue-600">
                          Not decided yet
                        </SelectItem>
                        {BHK_OPTIONS.map(opt => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                    {field.value === "any" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <p className="text-sm text-green-700">
                          Need help choosing your BHK configuration? Connect with{" "}
                          <a
                            href="https://wa.me/917331112955?text=Hey%20need%20help%20in%20deciding%20property%20configuration%20%28BHK%29%2C%20could%20you%20help%20me%3F"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-green-800 underline hover:text-green-900"
                          >
                            Relai Genie
                          </a>
                          .
                        </p>
                      </motion.div>
                    )}
                  </FormItem>
                )}
              />
            </motion.div>

            {/* ── Preferred Locations ── */}
            <motion.div variants={itemVariants}>
              <FormField
                control={form.control}
                name="locations"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-lg font-semibold">
                      <MapPin className="h-5 w-5 mr-2 text-[#3350a3]" />
                      Preferred Locations
                    </FormLabel>
                    <FormDescription>Select one or more areas in Hyderabad</FormDescription>

                    <div className="space-y-3">
                      <Select
                        onValueChange={(value) => {
                          if (value === "not-decided") {
                            field.onChange(["not-decided"]);
                            return;
                          }
                          if (!value || value === "select-placeholder") return;
                          const prev = (field.value || []).filter(l => l !== "not-decided");
                          if (!prev.includes(value)) {
                            field.onChange([...prev, value]);
                          }
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Click to select locations" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg">
                          {/* Search inside dropdown */}
                          <div className="sticky top-0 bg-white border-b border-gray-200 p-2">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                              <Input
                                placeholder="Search locations..."
                                value={locationSearch}
                                onChange={e => setLocationSearch(e.target.value)}
                                className="pl-10 h-8 text-sm"
                                onClick={e => e.stopPropagation()}
                                onKeyDown={e => e.stopPropagation()}
                                autoComplete="off"
                              />
                            </div>
                          </div>
                          <SelectItem value="not-decided" className="border-b border-gray-200 mb-1 pb-1 font-medium text-blue-600">
                            Not decided yet
                          </SelectItem>
                          <ScrollArea className="h-[200px]">
                            {isLoadingOptions ? (
                              <SelectItem value="loading" disabled>Loading locations…</SelectItem>
                            ) : filteredLocations.length > 0 ? (
                              filteredLocations.map(loc => (
                                <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                              ))
                            ) : (
                              <SelectItem value="no-results" disabled>No locations found</SelectItem>
                            )}
                          </ScrollArea>
                        </SelectContent>
                      </Select>

                      {/* Selected location tags */}
                      <div className="flex flex-wrap gap-2">
                        {(field.value || [])
                          .filter(l => l !== "not-decided")
                          .map(loc => (
                            <div
                              key={loc}
                              className="bg-blue-100 text-blue-800 rounded-full px-3 py-1 text-sm flex items-center"
                            >
                              {loc}
                              <button
                                type="button"
                                onClick={() =>
                                  field.onChange((field.value || []).filter(v => v !== loc))
                                }
                                className="ml-2 text-blue-600 hover:text-blue-800 leading-none"
                                aria-label={`Remove ${loc}`}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>

                    <FormMessage />
                    {field.value?.includes("not-decided") && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <p className="text-sm text-green-700">
                          Need help choosing the right location? Connect with{" "}
                          <a
                            href="https://wa.me/917331112955?text=Hey%20need%20help%20in%20choosing%20the%20right%20location%20in%20Hyderabad%2C%20could%20you%20help%20me%3F"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-green-800 underline hover:text-green-900"
                          >
                            Relai Genie
                          </a>
                          .
                        </p>
                      </motion.div>
                    )}
                  </FormItem>
                )}
              />
            </motion.div>

            {/* ── Submit ── */}
            <motion.div variants={itemVariants} className="pt-4">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button type="submit" className="w-full py-6 text-lg group">
                  Find My Perfect Match
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        </form>
      </Form>
    </div>
  );
}
