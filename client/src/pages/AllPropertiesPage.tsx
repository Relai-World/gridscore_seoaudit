import { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useSearch } from 'wouter';
import { Helmet } from 'react-helmet';
import {
  SearchIcon,
  FilterIcon,
  MapIcon,
  ListIcon,
  AlertCircle,
  SearchX,
  Ruler,
  Wallet,
  Calendar,
  MapPin,
  BedDoubleIcon,
  X,
  ChevronDown,
  Check,
} from 'lucide-react';
import StablePropertiesMap from '@/components/map/StablePropertiesMap';
import '../styles/futuristic-filters.css';
import '../styles/slider-fix.css';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import PropsochPropertyCard from '@/components/property/PropsochPropertyCard';
import { supabaseClient } from '@/lib/supabaseClient';
import { motion } from 'framer-motion';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { PropertyCardSkeleton } from '@/components/ui/brand-loader';
import PropertyVisitForm from '@/components/PropertyVisitForm';
import { isPetFriendly } from '../../../shared/petFriendlyProperties';
import { isNearMetroStation, METRO_STATION_PROPERTIES } from '../../../shared/metroStationProperties';
import { isUltraLuxuryVilla, ULTRA_LUXURY_VILLAS } from '../../../shared/ultraLuxuryVillas';
import { isLuxuryVilla, LUXURY_VILLAS } from '../../../shared/luxuryVillas';
import { isUltraLuxuryApartment, ULTRA_LUXURY_APARTMENTS } from '../../../shared/ultraLuxuryApartments';
import { isWorkingProfessionalsApartment, WORKING_PROFESSIONALS_APARTMENTS } from '../../../shared/workingProfessionalsApartments';
import { isNewLaunch } from '../../../shared/newLaunchesProperties';
import { NEAR_IT_LOCATIONS } from '../../../shared/nearItLocations.ts';

import HoneypotPagination from '@/components/HoneypotPagination';

// Define a flexible type for property data from the API
type ApiProperty = {
  id: string;
  _id: string;
  [key: string]: any; // Allows for flexible property access (e.g., property.ProjectName)
};

// Helper function to extract property data from Mongoose document structure
const extractPropertyData = (property: any): any => {
  let extracted;

  // If it's a Mongoose document, extract the actual data from _doc
  if (property && property._doc) {
    extracted = { ...property._doc, id: property.id || property._id };
  } else {
    // If it's already a plain object, return as is
    extracted = { ...property };
  }

  // Handle new enhanced schema fields - prioritize new fields over legacy ones
  const projectName = extracted.ProjectName || extracted.projectName || extracted.name || 'Unknown Project';
  const builderName = extracted.BuilderName || extracted.builderName || extracted.builder || 'Unknown Builder';
  const areaName = extracted.AreaName || extracted.Area || extracted.location || extracted.area || 'Unknown Area';
  const pricePerSft = extracted.PriceSheet || extracted.Price_per_sft || extracted.pricePerSqft || 0;
  const possessionDate = extracted.Possession_Date || extracted.Possession_date || extracted.possessionDate || '';
  const reraNumber = extracted.RERA_Number || extracted.reraNumber || '';

  // Return enhanced property data with both legacy and new fields
  return {
    ...extracted,
    // Standardized field names for frontend consistency
    ProjectName: projectName,
    BuilderName: builderName,
    AreaName: areaName,
    Area: areaName, // Keep both for backward compatibility
    PriceSheet:
      typeof pricePerSft === 'number'
        ? pricePerSft
        : typeof pricePerSft === 'string'
          ? parseFloat(pricePerSft)
          : 0,
    Price_per_sft:
      typeof pricePerSft === 'number'
        ? pricePerSft
        : typeof pricePerSft === 'string'
          ? parseFloat(pricePerSft)
          : 0,
    Possession_Date: possessionDate,
    Possession_date: possessionDate, // Keep both for backward compatibility
    RERA_Number: reraNumber,
    id: extracted._id || extracted.id,
  };
};

// Helper to parse Possession_date (supports 'DD-MM-YYYY', 'MM-YYYY', 'MM-YY') to a comparable (year, month) tuple
function parsePossessionDateParts(dateStr: string): [number, number] | null {
  if (!dateStr) return null;

  // Try both '/' and '-' separators
  let parts = dateStr.split('/');
  if (parts.length < 2) {
    parts = dateStr.split('-');
  }
  if (parts.length < 2) return null;

  let month: number, year: number;
  if (parts.length === 3) {
    // Format: DD/MM/YY or DD-MM-YYYY
    month = parseInt(parts[1], 10);
    year = parts[2].length === 2 ? 2000 + parseInt(parts[2], 10) : parseInt(parts[2], 10);
  } else {
    // Format: MM/YY or MM-YYYY
    month = parseInt(parts[0], 10);
    year = parts[1].length === 2 ? 2000 + parseInt(parts[1], 10) : parseInt(parts[1], 10);
  }
  if (isNaN(month) || isNaN(year)) return null;
  return [year, month];
}

// Helper to compare (year, month) tuples
function compareYM(a: [number, number], b: [number, number]) {
  if (a[0] !== b[0]) return a[0] - b[0];
  return a[1] - b[1];
}

// Transform API property data to map-compatible format
const transformPropertyForMap = (apiProperty: ApiProperty) => {
  const property = extractPropertyData(apiProperty);

  // Extract coordinates from google_place_location field (correct field from API)
  const longitude = property.google_place_location?.lng || property.longitude || property.lng || 0;
  const latitude = property.google_place_location?.lat || property.latitude || property.lat || 0;

  return {
    id: property.id || property._id,
    property_id: property.id || property._id,
    projectName: property.ProjectName || property.projectName || 'Unnamed Project',
    name: property.ProjectName || property.projectName || 'Unnamed Project',
    longitude: longitude,
    latitude: latitude,
    location: property.AreaName || property.location || property.Location || property.Area || 'Unknown Location',
    propertyType: property.propertyType || 'Unknown',
    configurations: property.configurations || [],
    unitType: property.unitType || 'N/A',
    unitTypes: property.unitTypes || 'N/A',
    configurationDetails: property.configurationDetails || [],
    price: property.price || property.minimumBudget || 0,
    pricePerSqft: property.pricePerSqft || property.Price_per_sft || property.price_per_sft || 0,
    constructionStatus: property.constructionStatus,
    images: property.images || [],
    googleRating: property.rating || 4,
    totalGoogleRatings: property.totalRatings || 0,
    AreaName: property.AreaName || property.location || property.Area || '',
    Possession_Date: property.Possession_Date || property.possessionDate || property.Possession_date || '',
    PriceSheet: property.PriceSheet || property.priceSheet || 0,
    GRID_Score: property.GRID_Score || null,
  };
};

export default function AllPropertiesPage() {
  // Set default SEO meta tags for All Properties page
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hasFilters = urlParams.get('filter') || urlParams.get('possession');

    // Only set default SEO if no filters are applied
    if (!hasFilters) {
      document.title = 'Explore Premium Properties in Hyderabad | Relai Real Estate Listings';

      // Set meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute(
          'content',
          'Browse verified Hyderabad properties with Relai—luxury flats, plots, NRI help, expert advice & price insights',
        );
      } else {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content =
          'Browse verified Hyderabad properties with Relai—luxury flats, plots, NRI help, expert advice & price insights';
        document.getElementsByTagName('head')[0].appendChild(meta);
      }
    }

    // Restore original title and meta description when component unmounts
    return () => {
      if (!hasFilters) {
        document.title = 'Genuine, Smarter, and End to End Real Estate Services in Hyderabad';
        // Restore original meta description
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) {
          metaDesc.setAttribute(
            'content',
            'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place',
          );
        }
      }
    };
  }, []);

  // Hook for programmatic navigation and search params
  const [_, setLocation] = useLocation();
  const searchParams = useSearch();

  // DEBUGGING: Override searchParams with window.location.search for testing
  const debugSearchParams = window.location.search.substring(1); // Remove the '?'
  console.log(`🔬 DEBUGGING: wouter searchParams: "${searchParams}" | window searchParams: "${debugSearchParams}"`);

  // Use window.location.search instead of wouter's useSearch for testing
  const actualSearchParams = debugSearchParams;
  console.log('Actual search params:', actualSearchParams);

  // Dynamic page title based on filter parameters
  const [pageTitle, setPageTitle] = useState('All Properties');

  // Set page title and filter states based on filter parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const filterParam = urlParams.get('filter');
    const possessionParam = urlParams.get('possession');
    const currentPath = window.location.pathname;

    // Set meta description helper function
    const setMetaDescription = (content: string) => {
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', content);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = content;
        document.getElementsByTagName('head')[0].appendChild(meta);
      }
    };

    // Check if we're on new dedicated route pages and set filters accordingly
    if (currentPath === '/new-launch-properties-hyderabad') {
      setIsNewLaunchesFilter(true);
      setPossessionTimeline('3-6');
      document.title = 'New Launch Properties in Hyderabad | Upcoming Projects | Relai';
      setMetaDescription(
        'Explore new launch properties in Hyderabad with Relai. Find upcoming residential and commercial projects with expert guidance and exclusive buyer benefits.',
      );
      setPageTitle('New Launch Properties');
    } else if (currentPath === '/ready-to-move-properties-hyderabad') {
      setPossessionTimeline('ready');
      document.title = 'Ready to Move Properties in Hyderabad | Flats & Villas | Relai';
      setMetaDescription(
        'Discover ready-to-move-in properties in Hyderabad. Choose from verified flats, villas, and gated communities with Relai\'s expert support and resale assistance.',
      );
      setPageTitle('Ready to Move Properties');
    } else if (currentPath === '/pet-friendly-properties-hyderabad') {
      setIsPetFriendlyFilter(true);
      document.title = 'Pet-Friendly Homes in Hyderabad | Apartments & Villas | Relai';
      setMetaDescription(
        'Looking for a pet-friendly property in Hyderabad? Relai helps you find apartments and villas designed with your pets in mind.',
      );
      setPageTitle('Pet-Friendly Properties');
    } else {
      // Handle original URL parameter-based filters
      // Update all filter states
      setIsPetFriendlyFilter(filterParam === 'pet-friendly');
      setIsMetroStationFilter(filterParam === 'metro');
      setIsUltraLuxuryFilter(filterParam === 'ultra-luxury');
      setIsLuxuryVillasFilter(filterParam === 'luxury-villas');
      setIsUltraLuxuryApartmentsFilter(filterParam === 'ultra-luxury-apartments');
      setIsWorkingProfessionalsFilter(filterParam === 'working-professionals');
      setIsNewLaunchesFilter(possessionParam === 'new-launches');
      setPossessionTimeline(
        possessionParam === 'ready-to-move' ? 'ready' :
        possessionParam === 'new-launches' ? '3-6' :
        'any'
      );

      // Handle 'near-it' filter by setting selected locations
      if (filterParam === 'near-it') {
        setSelectedLocations(NEAR_IT_LOCATIONS);
      }

      // Update page title and meta description based on filter
      if (possessionParam === 'new-launches') {
        document.title = 'New Launches | Relai';
        setPageTitle('New Launches');
      } else if (possessionParam === 'ready-to-move') {
        document.title = 'Ready to Move | Relai';
        setPageTitle('Ready to Move');
      } else if (filterParam === 'pet-friendly') {
        document.title = 'Pet Friendly Properties | Relai';
        setPageTitle('Pet Friendly Properties');
      } else if (filterParam === 'metro') {
        document.title = 'Apartments near Metro Stations | Relai';
        setPageTitle('Apartments near Metro Stations');
      } else if (filterParam === 'ultra-luxury') {
        document.title = 'Ultra Luxury Villas | Relai';
        setPageTitle('Ultra Luxury Villas');
      } else if (filterParam === 'luxury-villas') {
        document.title = 'Luxury Villas | Relai';
        setPageTitle('Luxury Villas');
      } else if (filterParam === 'ultra-luxury-apartments') {
        document.title = 'Ultra Luxury Apartments | Relai';
        setPageTitle('Ultra Luxury Apartments');
      } else if (filterParam === 'working-professionals') {
        document.title = 'Apartments for Working Professionals | Relai';
        setPageTitle('Apartments for Working Professionals');
      } else if (filterParam === 'near-it') {
        document.title = 'Properties Near IT Hubs | Relai';
        setPageTitle('Properties Near to IT');
        setMetaDescription(
          'Explore properties located near major IT hubs in Hyderabad like Hitech City, Gachibowli, and Financial District.',
        );
      } else {
        document.title = 'Explore Premium Properties in Hyderabad | Relai Real Estate Listings';
        setPageTitle('All Properties');
      }
    }

    console.log(`🌐 Component mounted with URL: ${window.location.href}`);
    console.log(`🔍 searchParams from wouter: "${searchParams}"`);
    console.log(`🔍 window.location.search: "${window.location.search}"`);

    // Test if wouter is stripping the URL parameters
    setTimeout(() => {
      console.log(`⏰ After 1 second - URL: ${window.location.href}`);
      console.log(`⏰ After 1 second - searchParams: "${searchParams}"`);
    }, 1000);

    return () => {
      document.title = 'Relai | The Ultimate Real Estate Buying Experience';
    };
  }, [searchParams]);

  const handleCardClick = (property: any) => {
    // Store current URL in sessionStorage so property detail page can navigate back
    sessionStorage.setItem('propertyDetailReferrer', window.location.href);
    const seoUrl = getPropertyLinkUrl(property);
    setLocation(seoUrl);
  };



  // State for filters and UI
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [locationSearch, setLocationSearch] = useState('');
  const [propertyType, setPropertyType] = useState('any');
  const [configurations, setConfigurations] = useState('any');
  const [constructionStatus, setConstructionStatus] = useState('any');
  const [maxPricePerSqft, setMaxPricePerSqft] = useState(20000);
  const [radiusKm, setRadiusKm] = useState('exact');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [showPropertyVisitForm, setShowPropertyVisitForm] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false); // Controls filter sidebar visibility - hidden by default

  // Initialize page state from URL using native browser API (bypass wouter)
  const [currentPage, setCurrentPage] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const page = parseInt(urlParams.get('page') || '1', 10);
    const validPage = isNaN(page) || page < 1 ? 1 : page;
    console.log(`🚀 INITIALIZATION: Setting page to ${validPage} from URL: ${window.location.search}`);
    return validPage;
  });

  // Monitor URL changes using native browser events (bypass wouter)
  useEffect(() => {
    const handlePopState = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const page = parseInt(urlParams.get('page') || '1', 10);
      const validPage = isNaN(page) || page < 1 ? 1 : page;
      const sort = urlParams.get('sort') || 'default';
      console.log(`🔄 PopState: URL changed to page ${validPage}, sort ${sort}`);
      setCurrentPage(validPage);
      setSortBy(sort);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Function to update URL with current filters and sort
  const updateURL = (newSortBy?: string, newPage?: number) => {
    const urlParams = new URLSearchParams(window.location.search);

    // Update sort parameter
    if (newSortBy !== undefined) {
      if (newSortBy === 'default') {
        urlParams.delete('sort');
      } else {
        urlParams.set('sort', newSortBy);
      }
    }

    // Update page parameter
    if (newPage !== undefined) {
      if (newPage === 1) {
        urlParams.delete('page');
      } else {
        urlParams.set('page', newPage.toString());
      }
    }

    const newURL = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
    window.history.pushState(null, '', newURL);
  };

  const [propertiesPerPage] = useState(12);
  const [selectedApartmentType, setSelectedApartmentType] = useState('');
  const [selectedCommunityType, setSelectedCommunityType] = useState('');
  const [sizeRange, setSizeRange] = useState<[number, number]>([0, 10000]); // For Size Range
  const [sizeMinText, setSizeMinText] = useState('0');
  const [sizeMaxText, setSizeMaxText] = useState('10000');
  const [openSizeMin, setOpenSizeMin] = useState(false);
  const [openSizeMax, setOpenSizeMax] = useState(false);
  const [budgetRange, setBudgetRange] = useState('any');
  const [sortBy, setSortBy] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('sort') || 'default';
  });
  const [possessionTimeline, setPossessionTimeline] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const possession = urlParams.get('possession');
    // Map URL possession values to internal values
    if (possession === 'ready-to-move') return 'ready';
    if (possession === 'new-launches') return '3-6'; // New launches typically have 3-6 months possession
    return 'any';
  });

  // State for pet-friendly filter
  const [isPetFriendlyFilter, setIsPetFriendlyFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'pet-friendly';
  });

  // State for metro station filter
  const [isMetroStationFilter, setIsMetroStationFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'metro';
  });

  // State for ultra luxury villas filter
  const [isUltraLuxuryFilter, setIsUltraLuxuryFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'ultra-luxury';
  });

  // State for luxury villas filter
  const [isLuxuryVillasFilter, setIsLuxuryVillasFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'luxury-villas';
  });

  // State for ultra luxury apartments filter
  const [isUltraLuxuryApartmentsFilter, setIsUltraLuxuryApartmentsFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'ultra-luxury-apartments';
  });

  // State for working professionals apartments filter
  const [isWorkingProfessionalsFilter, setIsWorkingProfessionalsFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('filter') === 'working-professionals';
  });

  // State for new launches filter
  const [isNewLaunchesFilter, setIsNewLaunchesFilter] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('possession') === 'new-launches';
  });

  const [selectedConfigurations, setSelectedConfigurations] = useState<string[]>([]);

  // Budget range options (hardcoded as in screenshots)
  const budgetOptions = [
    { label: 'Not decided yet', value: 'any' },
    { label: '₹50 Lakhs - ₹75 Lakhs', value: '50to75' },
    { label: '₹75 Lakhs - ₹1 Crore', value: '75to100' },
    { label: '₹1 Crore - ₹1.5 Crore', value: '100to150' },
    { label: '₹1.5 Crore - ₹2 Crore', value: '150to200' },
    { label: '₹2 Crore - ₹3 Crore', value: '200to300' },
    { label: '₹3 Crore - ₹5 Crore', value: '300to500' },
    { label: '₹5 Crore+', value: 'above500' },
  ];

  // Possession timeline options (hardcoded as in screenshots)
  const possessionTimelineOptions = [
    { label: 'Not decided yet', value: 'any' },
    { label: 'Ready to Move In', value: 'ready' },
    { label: 'Under 6 Months', value: 'under6' },
    { label: 'Under 1 Year', value: 'under1year' },
    { label: 'Under 2 Years', value: 'under2years' },
    { label: 'More than 2 Years', value: '2plus' },
  ];

  // Function to update URL with page parameter - NATIVE BROWSER API ONLY
  const updatePageInUrl = (page: number) => {
    console.log(`🔧 updatePageInUrl - setting page to ${page}`);
    const params = new URLSearchParams(window.location.search);

    if (page > 1) {
      params.set('page', page.toString());
    } else {
      params.delete('page'); // Remove page param if it's page 1
    }

    const newSearch = params.toString();
    const newUrl = `/all-properties${newSearch ? `?${newSearch}` : ''}`;

    // Use native browser API instead of wouter
    window.history.replaceState(null, '', newUrl);
    console.log(`🔧 URL updated to: ${window.location.href}`);
  };

  // Debugging: Log current state whenever currentPage changes
  useEffect(() => {
    console.log(`🔢 Page state is now: ${currentPage} (Current URL: ${window.location.href})`);
  }, [currentPage]);

  // Monitor for any changes to URL that might be stripping parameters
  useEffect(() => {
    const checkUrl = () => {
      console.log(`🕵️ URL Monitor: ${window.location.href} | searchParams: "${searchParams}"`);
    };

    const interval = setInterval(checkUrl, 2000); // Check every 2 seconds
    return () => clearInterval(interval);
  }, [searchParams]);

  // Debounce search term to prevent excessive API calls
  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedSearchTerm(searchTerm), 500);
    return () => clearTimeout(timerId);
  }, [searchTerm]);

  // Fetch properties data from API with backend pagination (single page)
  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: [
      'properties-all',
    ],
    queryFn: async () => {
      // Fetch ALL properties from the MV at once.
      // Client-side filtering (location, budget, BHK, category chips, etc.) needs the full dataset.
      // Pagination is handled client-side in the useMemo below.
      const batchSize = 1000;
      let allRows: any[] = [];
      let offset = 0;
      let hasMore = true;

      while (hasMore) {
        const { data: rows, error: supabaseError } = await supabaseClient
          .from('properties_hyderabad_projects_mvv')
          .select('*')
          .range(offset, offset + batchSize - 1);

        if (supabaseError) {
          console.error('Error loading properties from Supabase MV:', supabaseError);
          throw supabaseError;
        }

        if (!rows || rows.length === 0) {
          hasMore = false;
        } else {
          allRows.push(...rows);
          if (rows.length < batchSize) hasMore = false;
          else offset += batchSize;
        }

        // Safety limit
        if (offset >= 5000) {
          console.warn('Safety limit: stopped at 5000 rows');
          hasMore = false;
        }
      }

      console.log(`📦 Fetched ${allRows.length} total properties from MV`);

      // Secondary pass: for properties with no grid_score, fetch GRID_Score + GRID_Score_Breakdown
      // from the base table and compute the score from the breakdown.
      const missingReras = [...new Set(
        allRows
          .filter(r => r.grid_score == null && r.rera_number)
          .map(r => r.rera_number as string)
      )];

      if (missingReras.length > 0) {
        // Fetch in batches of 200 (in-clause limit safety)
        const batchSize2 = 200;
        const gridMap = new Map<string, number>();
        for (let i = 0; i < missingReras.length; i += batchSize2) {
          const batch = missingReras.slice(i, i + batchSize2);
          const { data: gridRows } = await supabaseClient
            .from('unified_data_DataType_Raghu')
            .select('rera_number, GRID_Score, GRID_Score_Breakdown')
            .in('rera_number', batch);
          if (gridRows) {
            for (const gr of gridRows) {
              if (gridMap.has(gr.rera_number)) continue;
              let score: number | null = gr.GRID_Score ?? null;
              if (score == null && gr.GRID_Score_Breakdown) {
                try {
                  const bd = typeof gr.GRID_Score_Breakdown === 'string'
                    ? JSON.parse(gr.GRID_Score_Breakdown)
                    : gr.GRID_Score_Breakdown;
                  const total = Object.values(bd as Record<string, number>).reduce(
                    (s: number, v: unknown) => s + (typeof v === 'number' ? v : 0), 0
                  );
                  score = Math.round(total * 100) / 100;
                } catch { /* skip */ }
              }
              if (score != null) gridMap.set(gr.rera_number, score);
            }
          }
        }
        // Merge computed scores back
        allRows = allRows.map(r => {
          if (r.grid_score != null || !r.rera_number) return r;
          const computed = gridMap.get(r.rera_number);
          return computed != null ? { ...r, grid_score: computed } : r;
        });
        console.log(`🔢 Resolved GRID scores for ${gridMap.size} previously-null projects`);
      }

      const rows = allRows;

      // Map each MV row into the ApiProperty shape expected by the rest of the page
      const properties: ApiProperty[] = (rows ?? []).map((row: any) => {
        // The MV uses project_id as the representative id for each grouped project
        const rawId = row.project_id ?? row.id;
        const id = rawId?.toString?.() ?? String(rawId);

        // Parse google_place_location if stored as a JSON string
        let googlePlaceLocation: any = row.google_place_location ?? null;
        if (typeof googlePlaceLocation === 'string') {
          try { googlePlaceLocation = JSON.parse(googlePlaceLocation); } catch { googlePlaceLocation = null; }
        }

        // Extract lat/lng for map
        let latitude: number | null = null;
        let longitude: number | null = null;
        if (googlePlaceLocation && typeof googlePlaceLocation === 'object') {
          latitude = typeof googlePlaceLocation.lat === 'number' ? googlePlaceLocation.lat : parseFloat(googlePlaceLocation.lat);
          longitude = typeof googlePlaceLocation.lng === 'number' ? googlePlaceLocation.lng : parseFloat(googlePlaceLocation.lng);
        }
        if (!latitude || !longitude || isNaN(latitude) || isNaN(longitude)) {
          latitude = null;
          longitude = null;
        }

        // Images: the MV stores them as text[] (Supabase Storage URLs)
        const images = Array.isArray(row.images)
          ? row.images.filter((u: any) => typeof u === 'string' && u.length > 0)
          : [];

        // configurations is a jsonb array from the MV
        const configurations = Array.isArray(row.configurations) ? row.configurations : [];

        // Calculate budget range from configurations
        let minBudget = 0;
        let maxBudget = 0;
        const prices = configurations
          .map((c: any) => {
            const p = c.BaseProjectPrice ?? c.baseprojectprice;
            return typeof p === 'number' ? p : typeof p === 'string' ? parseFloat(p.replace(/,/g, '')) : null;
          })
          .filter((v: any) => typeof v === 'number' && !isNaN(v) && v > 0);
        if (prices.length > 0) {
          minBudget = Math.min(...prices);
          maxBudget = Math.max(...prices);
        }

        // Price per sqft from configurations or direct field
        const sqftPrices = configurations
          .map((c: any) => {
            const p = c.PricePerSqft ?? c.pricePerSqft ?? c.price_per_sft;
            return typeof p === 'number' ? p : typeof p === 'string' ? parseFloat(p.replace(/,/g, '')) : null;
          })
          .filter((v: any) => typeof v === 'number' && !isNaN(v) && v > 0);
        const lowestPricePerSqft = sqftPrices.length > 0 ? Math.min(...sqftPrices) : (row.min_price_per_sft ?? row.price_per_sft ?? 0);

        return {
          ...row,
          id,
          _id: id,
          ProjectName: row.projectname ?? 'Unknown Project',
          BuilderName: row.buildername ?? 'Unknown Builder',
          AreaName: row.areaname ?? row.projectlocation ?? row.google_place_address ?? 'Unknown Area',
          Area: row.areaname ?? row.projectlocation ?? row.google_place_address ?? 'Unknown Area',
          PriceSheet: lowestPricePerSqft,
          Price_per_sft: lowestPricePerSqft,
          pricePerSqft: lowestPricePerSqft,
          Possession_Date: row.possession_date ?? '',
          Possession_date: row.possession_date ?? '',
          RERA_Number: row.rera_number ?? '',
          GRID_Score: row.grid_score ?? null,
          propertyType: row.project_type ?? '',
          communityType: row.communitytype ?? row['Type of Community'] ?? '',
          location: row.areaname ?? row.projectlocation ?? row.google_place_address ?? '',
          minimumBudget: minBudget,
          maximumBudget: maxBudget,
          configurations,
          images,
          latitude,
          longitude,
          google_place_location: googlePlaceLocation,
          google_place_name: row.google_place_name ?? '',
          google_place_address: row.google_place_address ?? '',
          google_place_rating: row.google_place_rating ?? 0,
        };
      });

      return {
        properties,
      };
    },
    staleTime: 10 * 60 * 1000, // Cache for 10 min since we fetch all at once
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // pageInfo is now computed AFTER client-side filtering (see below allProperties)

  // Helper function to get lowest price per sq ft from property configurations
  const getLowestPricePerSqft = (propertyData: any) => {
    let prices: number[] = [];

    // Helper function to parse price strings (handles commas)
    const parsePrice = (priceValue: any): number | null => {
      if (typeof priceValue === 'number') return priceValue;
      if (typeof priceValue === 'string' && priceValue !== '') {
        // Remove commas and parse
        const cleanPrice = priceValue.replace(/,/g, '');
        const parsed = parseFloat(cleanPrice);
        return isNaN(parsed) ? null : parsed;
      }
      return null;
    };

    if (Array.isArray(propertyData.configurations)) {
      prices = propertyData.configurations
        .map((conf: any) => {
          const pricePerSqft = conf?.PricePerSqft || conf?.pricePerSqft;
          return parsePrice(pricePerSqft);
        })
        .filter((v: any) => v !== null && typeof v === 'number');
    }

    // Fallback to direct price per sqft field (prioritize pricePerSqft over PriceSheet)
    if (prices.length === 0) {
      const fallbackPrice = propertyData.pricePerSqft || propertyData.PricePerSqft || 0;
      const fallbackPriceNum = parsePrice(fallbackPrice);
      prices = [fallbackPriceNum || 0];
    }

    const result = prices.length > 0 ? Math.min(...prices) : 0;
    return result;
  };

  const allProperties = useMemo(() => {
    const flat: ApiProperty[] = data?.properties ?? [];
    let props = flat;
    
    // Debug: Log active filter states
    console.log('🔍 FILTER STATES:', {
      isMetroStationFilter,
      isUltraLuxuryFilter,
      isLuxuryVillasFilter,
      isUltraLuxuryApartmentsFilter,
      isWorkingProfessionalsFilter,
      totalProperties: props.length
    });
    
    // Debug: Log ALL project names for reference (to help update curated lists)
    if (props.length > 0) {
      const allProjectNames = props.map((p: any) => {
        const pd = extractPropertyData(p);
        return pd.ProjectName || pd.projectName || 'N/A';
      });
      console.log('📋 ALL project names in database:', allProjectNames);
    }

    // Filter by Search Term (searches in project name, builder name, area)
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);

        // Search in project name
        const projectName = (propertyData.ProjectName || propertyData.projectName || '').toLowerCase();
        if (projectName.includes(searchLower)) return true;

        // Search in builder name
        const builderName = (
          propertyData.BuilderName ||
          propertyData.builderName ||
          propertyData.builder ||
          ''
        ).toLowerCase();
        if (builderName.includes(searchLower)) return true;

        // Search in area/location
        const area = (
          propertyData.AreaName ||
          propertyData.Area ||
          propertyData.location ||
          propertyData.Location ||
          ''
        ).toLowerCase();
        if (area.includes(searchLower)) return true;

        return false;
      });
    }

    // Filter by Location (multi-select, OR logic)
    if (selectedLocations.length > 0) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        return selectedLocations.some(
          (loc) =>
            propertyData.Location === loc ||
            propertyData.location === loc ||
            propertyData.AreaName === loc ||
            propertyData.Area === loc,
        );
      });
    }

    // Filter by Configuration (multi-select, OR logic)
    if (selectedConfigurations.length > 0) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);

        // Debug logging for first few properties
        if (props.indexOf(property) < 3) {
          console.log(`🏠 CONFIG DEBUG for ${propertyData.projectName}:`, {
            selectedConfigurations,
            propertyConfigs: propertyData.configurations,
            hasConfigArray: Array.isArray(propertyData.configurations),
            configTypes: Array.isArray(propertyData.configurations)
              ? propertyData.configurations.map((c: any) => c?.type)
              : 'none',
          });
        }

        // Check various possible configuration fields and arrays
        return selectedConfigurations.some((conf) => {
          // Direct field match
          if (
            propertyData.configuration === conf ||
            propertyData.Configurations === conf ||
            propertyData.BHK === conf ||
            propertyData.bhk === conf
          ) {
            return true;
          }
          // Check configurations array (most common case)
          if (Array.isArray(propertyData.configurations)) {
            return propertyData.configurations.some(
              (c: any) => c?.type === conf || c?.BHK === conf || c?.configuration === conf,
            );
          }
          return false;
        });
      });
    }

    // Filter by Apartment Type
    if (selectedApartmentType) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        return (
          propertyData.propertyType === selectedApartmentType ||
          propertyData.PropertyType === selectedApartmentType
        );
      });
    }

    // Filter by Community Type
    if (selectedCommunityType) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        return (
          propertyData.communityType === selectedCommunityType ||
          propertyData['Type of Community'] === selectedCommunityType
        );
      });
    }

    // Filter by Price Per Sqft (min always 0, max is maxPricePerSqft) - only apply if not at default max
    if (maxPricePerSqft < 20000) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const price =
          propertyData.Price_per_sft || propertyData.price_per_sft || propertyData.PriceSheet || 0;
        return price >= 0 && price <= maxPricePerSqft;
      });
    }

    // Filter by Size Range - only apply if not at default max
    if (sizeRange[1] < 10000) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        // Collect size ranges from configurations
        type SizeRange = { min: number; max: number };
        const ranges: SizeRange[] = [];

        if (Array.isArray(propertyData.configurations)) {
          propertyData.configurations.forEach((conf: any) => {
            const raw =
              conf?.sizeRange ||
              conf?.size ||
              conf?.area ||
              conf?.Size ||
              conf?.sqft ||
              null;

            if (!raw) return;

            // Handle ranges like "1400-2650" or "1400 - 2650"
            if (typeof raw === 'string') {
              const trimmed = raw.trim();
              const rangeMatch = trimmed.match(/^(\d+)\s*[-–]\s*(\d+)/);
              if (rangeMatch) {
                const min = parseFloat(rangeMatch[1]);
                const max = parseFloat(rangeMatch[2]);
                if (!isNaN(min) && !isNaN(max)) {
                  ranges.push({ min, max });
                  return;
                }
              }
              const single = parseFloat(trimmed);
              if (!isNaN(single)) {
                ranges.push({ min: single, max: single });
              }
            } else if (typeof raw === 'number' && !isNaN(raw)) {
              ranges.push({ min: raw, max: raw });
            }
          });
        }

        // Fallback to minSizeSqft, area, or Size if no configurations
        if (ranges.length === 0) {
          const fallbackRaw =
            propertyData.minSizeSqft || propertyData.area || propertyData.Size || 0;
          const fallback =
            typeof fallbackRaw === 'string' ? parseFloat(fallbackRaw) : fallbackRaw;
          const sizeVal = isNaN(fallback) ? 0 : fallback;
          ranges.push({ min: sizeVal, max: sizeVal });
        }

        const [filterMin, filterMax] = sizeRange;

        // Include the property if ANY of its size ranges overlaps with the selected range.
        // This avoids dropping properties where one config is 1400–2650 when the user selects 2000–3000.
        return ranges.some(({ min, max }) => max >= filterMin && min <= filterMax);
      });
    }

    // Filter by Possession Timeline (skip when New Launches is on — that filter uses shared list only)
    if (!isNewLaunchesFilter && possessionTimeline && possessionTimeline !== 'any') {
      const today = new Date();
      const currentMonth = today.getMonth() + 1;
      const currentYear = today.getFullYear();
      let minYM: [number, number] | null = null;
      let maxYM: [number, number] | null = null;

      if (possessionTimeline === 'ready') {
        maxYM = [currentYear, currentMonth];
      } else if (possessionTimeline === '2plus') {
        const future = new Date(currentYear, currentMonth - 1 + 24, 1);
        minYM = [future.getFullYear(), future.getMonth() + 1];
      } else if (possessionTimeline === '3-6') {
        const minDate = new Date(currentYear, currentMonth - 1 + 3, 1);
        const maxDate = new Date(currentYear, currentMonth - 1 + 6, 1);
        minYM = [minDate.getFullYear(), minDate.getMonth() + 1];
        maxYM = [maxDate.getFullYear(), maxDate.getMonth() + 1];
      } else if (possessionTimeline === '6-12') {
        const minDate = new Date(currentYear, currentMonth - 1 + 6, 1);
        const maxDate = new Date(currentYear, currentMonth - 1 + 12, 1);
        minYM = [minDate.getFullYear(), minDate.getMonth() + 1];
        maxYM = [maxDate.getFullYear(), maxDate.getMonth() + 1];
      } else if (possessionTimeline === '1-2') {
        const minDate = new Date(currentYear, currentMonth - 1 + 12, 1);
        const maxDate = new Date(currentYear, currentMonth - 1 + 24, 1);
        minYM = [minDate.getFullYear(), minDate.getMonth() + 1];
        maxYM = [maxDate.getFullYear(), maxDate.getMonth() + 1];
      }

      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const possessionStr =
          propertyData.Possession_date ||
          propertyData.Possession_Date ||
          propertyData.possessionDate ||
          propertyData.possessionTimeline ||
          '';
        const possessionYM = parsePossessionDateParts(possessionStr);

        // Debug logging for first few properties
        if (props.indexOf(property) < 3) {
          console.log(`🏠 POSSESSION DEBUG for ${propertyData.projectName}:`, {
            possessionStr,
            possessionYM,
            possessionTimeline,
            minYM,
            maxYM,
          });
        }

        if (!possessionYM) return false;
        if (possessionTimeline === 'ready') {
          return compareYM(possessionYM, maxYM!) <= 0;
        } else if (possessionTimeline === '2plus') {
          return compareYM(possessionYM, minYM!) > 0;
        } else if (minYM && maxYM) {
          return compareYM(possessionYM, minYM) >= 0 && compareYM(possessionYM, maxYM) <= 0;
        }
        return true;
      });
    }

    // Filter by Budget Range
    if (budgetRange && budgetRange !== 'any') {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        // Try to get all base budgets from configurations
        let baseBudgets: number[] = [];
        if (Array.isArray(propertyData.configurations)) {
          baseBudgets = propertyData.configurations
            .map((conf: any) => {
              const price = conf?.BaseProjectPrice;
              // Convert string to number if needed
              if (typeof price === 'string' && price !== '') {
                const parsed = parseFloat(price);
                return isNaN(parsed) ? null : parsed;
              }
              return typeof price === 'number' ? price : null;
            })
            .filter((v: any) => v !== null && typeof v === 'number');
        }
        // Fallback to minimumBudget or price if no configurations
        if (baseBudgets.length === 0) {
          const fallbackBudgetValue = propertyData.minimumBudget || propertyData.price || 0;
          const fallbackBudget =
            typeof fallbackBudgetValue === 'string'
              ? parseFloat(fallbackBudgetValue)
              : fallbackBudgetValue;
          baseBudgets = [isNaN(fallbackBudget) ? 0 : fallbackBudget];
        }
        // Budget filter logic
        let inRange = false;
        switch (budgetRange) {
          case 'under50':
            inRange = baseBudgets.some((budget) => budget > 0 && budget <= 5000000);
            break;
          case 'above200':
            inRange = baseBudgets.some((budget) => budget >= 20000000);
            break;
          case '50to75':
            inRange = baseBudgets.some((budget) => budget > 0 && budget <= 7500000);
            break;
          case '75to100':
            inRange = baseBudgets.some((budget) => budget > 0 && budget <= 10000000);
            break;
          case '100to150':
            inRange = baseBudgets.some((budget) => budget > 0 && budget <= 15000000);
            break;
          case '150to200':
            inRange = baseBudgets.some((budget) => budget > 0 && budget <= 20000000);
            break;
          default:
            inRange = true;
        }
        return inRange;
      });
    }

    // Filter by Pet Friendly Properties
    if (isPetFriendlyFilter) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        return isPetFriendly(projectName);
      });
    }

    // Filter by Metro Station Properties
    if (isMetroStationFilter) {
      console.log('🔍 FILTER DEBUG: Metro Station filter is ACTIVE');
      const beforeCount = props.length;
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        const matches = isNearMetroStation(projectName);
        if (props.indexOf(property) < 3) {
          console.log(`  📍 Checking "${projectName}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
        }
        return matches;
      });
      console.log(`  📊 Metro filter: ${beforeCount} → ${props.length} properties`);
    }

    // Filter by Ultra Luxury Villas
    if (isUltraLuxuryFilter) {
      console.log('🔍 FILTER DEBUG: Ultra Luxury Villas filter is ACTIVE');
      const beforeCount = props.length;
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        const matches = isUltraLuxuryVilla(projectName);
        if (props.indexOf(property) < 3) {
          console.log(`  🏰 Checking "${projectName}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
        }
        return matches;
      });
      console.log(`  📊 Ultra Luxury Villas filter: ${beforeCount} → ${props.length} properties`);
    }

    // Filter by Luxury Villas
    if (isLuxuryVillasFilter) {
      console.log('🔍 FILTER DEBUG: Luxury Villas filter is ACTIVE');
      const beforeCount = props.length;
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        const matches = isLuxuryVilla(projectName);
        if (props.indexOf(property) < 3) {
          console.log(`  🏡 Checking "${projectName}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
        }
        return matches;
      });
      console.log(`  📊 Luxury Villas filter: ${beforeCount} → ${props.length} properties`);
    }

    // Filter by Ultra Luxury Apartments
    if (isUltraLuxuryApartmentsFilter) {
      console.log('🔍 FILTER DEBUG: Ultra Luxury Apartments filter is ACTIVE');
      const beforeCount = props.length;
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        const matches = isUltraLuxuryApartment(projectName);
        if (props.indexOf(property) < 3) {
          console.log(`  🏢 Checking "${projectName}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
        }
        return matches;
      });
      console.log(`  📊 Ultra Luxury Apartments filter: ${beforeCount} → ${props.length} properties`);
    }

    // Filter by Working Professionals Apartments
    if (isWorkingProfessionalsFilter) {
      console.log('🔍 FILTER DEBUG: Working Professionals filter is ACTIVE');
      const beforeCount = props.length;
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        const matches = isWorkingProfessionalsApartment(projectName);
        if (props.indexOf(property) < 3) {
          console.log(`  💼 Checking "${projectName}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
        }
        return matches;
      });
      console.log(`  📊 Working Professionals filter: ${beforeCount} → ${props.length} properties`);
    }

    // Filter by New Launches (exact name matching only)
    if (isNewLaunchesFilter) {
      props = props.filter((property: any) => {
        const propertyData = extractPropertyData(property);
        const projectName = propertyData.ProjectName || propertyData.projectName || '';
        return isNewLaunch(projectName);
      });
    }

    // Sort: properties with images always float to top; within each group apply chosen sort
    const hasImages = (p: any) => {
      const d = extractPropertyData(p);
      return Array.isArray(d.images) && d.images.length > 0;
    };
    props = [...props].sort((a: any, b: any) => {
      // Primary: images first
      const imgDiff = (hasImages(a) ? 0 : 1) - (hasImages(b) ? 0 : 1);
      if (imgDiff !== 0) return imgDiff;

      // Secondary: user-chosen sort (default = GRID score high)
      const aData = extractPropertyData(a);
      const bData = extractPropertyData(b);
      const aScore = typeof aData.GRID_Score === 'number' ? aData.GRID_Score : 0;
      const bScore = typeof bData.GRID_Score === 'number' ? bData.GRID_Score : 0;
      if (sortBy === 'default') return bScore - aScore;
      if (sortBy === 'grid-score-high') {
        const aScore = typeof aData.GRID_Score === 'number' ? aData.GRID_Score : null;
        const bScore = typeof bData.GRID_Score === 'number' ? bData.GRID_Score : null;
        if (aScore === null && bScore === null) return 0;
        if (aScore === null) return 1;
        if (bScore === null) return -1;
        return bScore - aScore;
      } else if (sortBy === 'grid-score-low') {
        const aScore = typeof aData.GRID_Score === 'number' ? aData.GRID_Score : null;
        const bScore = typeof bData.GRID_Score === 'number' ? bData.GRID_Score : null;
        if (aScore === null && bScore === null) return 0;
        if (aScore === null) return 1;
        if (bScore === null) return -1;
        return aScore - bScore;
      } else if (sortBy === 'price-high') {
        const aPrice = getLowestPricePerSqft(aData);
        const bPrice = getLowestPricePerSqft(bData);
        if (aPrice === 0 && bPrice === 0) return 0;
        if (aPrice === 0) return 1;
        if (bPrice === 0) return -1;
        return bPrice - aPrice;
      } else if (sortBy === 'price-low') {
        const aPrice = getLowestPricePerSqft(aData);
        const bPrice = getLowestPricePerSqft(bData);
        if (!aPrice && !bPrice) return 0;
        if (!aPrice) return 1;
        if (!bPrice) return -1;
        return aPrice - bPrice;
      }
      return 0;
    });

    return props;
  }, [
    data,
    searchTerm,
    selectedLocations,
    selectedConfigurations,
    selectedApartmentType,
    selectedCommunityType,
    maxPricePerSqft,
    sizeRange,
    possessionTimeline,
    budgetRange,
    isPetFriendlyFilter,
    isMetroStationFilter,
    isUltraLuxuryFilter,
    isLuxuryVillasFilter,
    isUltraLuxuryApartmentsFilter,
    isWorkingProfessionalsFilter,
    isNewLaunchesFilter,
    sortBy,
  ]);

  // Client-side pagination: slice allProperties for current page
  const PAGE_SIZE = 12;
  const totalFiltered = allProperties.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const pageInfo = {
    page: currentPage,
    totalPages,
    total: totalFiltered,
  };
  const properties = allProperties.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // --- DEBUGGING LOGS ---
  console.log('2. Processed `allProperties`:', allProperties.length, 'properties after filtering');
  console.log(
    '3. Paginated `properties` for current page:',
    properties.length,
    'of',
    totalFiltered,
    'total',
  );
  console.log('FILTER DEBUG:', {
    selectedConfigurations,
    hasConfigFilter: selectedConfigurations.length > 0,
    totalRawProperties: data?.properties?.length || 0,
    filteredCount: allProperties.length,
  });
  console.log('3.5. Checking specific fields in first property:', properties[0]
    ? {
      Area:
        properties[0].Area ||
        properties[0].AreaName ||
        properties[0].Location ||
        properties[0].location,
      AreaName: properties[0].AreaName,
      BaseProjectPrice: properties[0].BaseProjectPrice,
      PriceSheet: properties[0].PriceSheet,
      Possession_Date: properties[0].Possession_Date,
      Possession_date: properties[0].Possession_date,
      location: properties[0].location,
      configurations: properties[0].configurations,
      propertyData: properties[0],
    }
    : 'No properties');
  console.log(
    'propertyData keys:',
    properties[0] ? Object.keys(properties[0]) : 'No properties',
  );
  console.log(
    'propertyData.AreaName:',
    properties[0] ? properties[0].AreaName : 'No properties',
  );

  // Transform properties for map view - use filtered properties to show only filtered results on map
  const mapProperties = useMemo(() => {
    const transformedProperties = allProperties.map(transformPropertyForMap);

    // Count properties with valid coordinates
    const propertiesWithCoords = transformedProperties.filter(
      (p) =>
        p.latitude &&
        p.longitude &&
        p.latitude !== 0 &&
        p.longitude !== 0,
    );

    console.log('🗺️ MAP COORDINATE ANALYSIS:', {
      totalRawProperties: data?.properties?.length ?? 0,
      filteredProperties: transformedProperties.length,
      propertiesWithCoords: propertiesWithCoords.length,
      coordinatePercentage: `${Math.round(
        (propertiesWithCoords.length / (transformedProperties.length || 1)) * 100,
      )}%`,
      sampleProperty: transformedProperties[0]
        ? {
          id: transformedProperties[0].id,
          name: transformedProperties[0].projectName,
          latitude: transformedProperties[0].latitude,
          longitude: transformedProperties[0].longitude,
          hasValidCoords:
            !!(
              transformedProperties[0].latitude &&
              transformedProperties[0].longitude &&
              transformedProperties[0].latitude !== 0 &&
              transformedProperties[0].longitude !== 0
            ),
        }
        : null,
      activeFilters: {
        search: searchTerm,
        locations: selectedLocations,
        configurations: selectedConfigurations,
        priceRange: maxPricePerSqft,
        sizeRange: sizeRange,
        possession: possessionTimeline,
        budget: budgetRange,
      },
    });
    return transformedProperties;
  }, [
    allProperties,
    data?.properties,
    searchTerm,
    selectedLocations,
    selectedConfigurations,
    maxPricePerSqft,
    sizeRange,
    possessionTimeline,
    budgetRange,
  ]);

  // Track initial filter values to avoid resetting page on mount/refresh
  const initialFilters = useRef({
    searchTerm: '',
    propertyType: 'any',
    configurations: 'any',
    constructionStatus: 'any',
    radiusKm: 'exact',
  });

  const isFirstMount = useRef(true);

  useEffect(() => {
    // Skip first mount entirely
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    // Only reset page if filters actually changed from their initial values
    const hasActualChange =
      debouncedSearchTerm !== initialFilters.current.searchTerm ||
      propertyType !== initialFilters.current.propertyType ||
      configurations !== initialFilters.current.configurations ||
      constructionStatus !== initialFilters.current.constructionStatus ||
      radiusKm !== initialFilters.current.radiusKm;

    if (hasActualChange) {
      console.log(`🔄 User changed filters - resetting to page 1`);
      setCurrentPage(1);
      updatePageInUrl(1);
    }
  }, [debouncedSearchTerm, propertyType, configurations, constructionStatus, radiusKm]);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedLocations([]);
    setLocationSearch('');
    setPropertyType('any');
    setConfigurations('any');
    setConstructionStatus('any');
    setMaxPricePerSqft(20000);
    setRadiusKm('exact');
    setSelectedApartmentType('');
    setSelectedCommunityType('');
    setSizeRange([0, 10000]);
    setBudgetRange('any');
    setPossessionTimeline('any');
    setSelectedConfigurations([]);
    setCurrentPage(1);
    updatePageInUrl(1);
  };

  // Compute unique locations from ALL loaded properties (unfiltered) so dropdown always has full list
  const allRawProperties: ApiProperty[] = data?.properties ?? [];
  const SIZE_RANGE_MIN = 0;
  const SIZE_RANGE_MAX = 10_000;
  const SIZE_RANGE_STEP = 250;
  const sizeRangeOptions = useMemo(() => {
    const values: number[] = [];
    for (let v = SIZE_RANGE_MIN; v <= SIZE_RANGE_MAX; v += SIZE_RANGE_STEP) values.push(v);
    return values;
  }, []);
  const clampSize = (v: number) => Math.max(SIZE_RANGE_MIN, Math.min(SIZE_RANGE_MAX, v));

  // Keep text fields in sync with actual range (reset button, URL restore, etc.)
  useEffect(() => {
    setSizeMinText(String(sizeRange[0]));
    setSizeMaxText(String(sizeRange[1]));
  }, [sizeRange[0], sizeRange[1]]);

  const locationOptions = useMemo(() => {
    if (!allRawProperties.length) return [];
    const areas = allRawProperties
      .map((property: any) => {
        const propertyData = extractPropertyData(property);
        return [propertyData.AreaName, propertyData.Location, propertyData.location, propertyData.Area]
          .filter(Boolean)
          .map((loc: string) => loc.trim());
      })
      .flat();
    // Get unique, non-empty, sorted locations
    return Array.from(new Set(areas.filter((loc) => loc && loc.length > 0))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [allRawProperties]);

  // Dynamic configuration options from database (from unfiltered data)
  const configurationOptions = useMemo(() => {
    const configs = new Set<string | number>();

    // Extract configurations from all properties currently loaded
    if (allRawProperties.length) {
      allRawProperties.forEach((property: any) => {
        const propertyData = extractPropertyData(property);

        // Check configurations array (most common)
        if (Array.isArray(propertyData.configurations)) {
          propertyData.configurations.forEach((config: any) => {
            if (config?.type) {
              configs.add(config.type);
            }
          });
        }

        // Check direct BHK fields if configurations array is empty
        if (propertyData.BHK) {
          configs.add(propertyData.BHK);
        }
        if (propertyData.bhk) {
          configs.add(propertyData.bhk);
        }
      });
    }

    // Convert to sorted array and add "Not decided yet" option
    const sortedConfigs = Array.from(configs)
      .filter((config) => config !== undefined && config !== null && config !== '' && config !== 'any') // Filter out empty/invalid values
      .sort((a, b) => {
        // Sort by numeric value (1BHK, 2BHK, 3BHK, etc.). Safely coerce to string first.
        const aStr = String(a);
        const bStr = String(b);
        const aNum = parseInt(aStr.replace(/[^\d]/g, ''));
        const bNum = parseInt(bStr.replace(/[^\d]/g, ''));
        return aNum - bNum;
      });

    const options = [{ label: 'Not decided yet', value: '' }];

    sortedConfigs.forEach((config) => {
      options.push({ label: config, value: config });
    });

    console.log('🏗️ Dynamic configuration options from database:', options);

    return options;
  }, [data?.properties]);

  // Build ItemList schema from the first 10 visible properties (M7)
  const itemListSchema = useMemo(() => {
    const slice = allProperties.slice(0, 10);
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Properties in Hyderabad",
      "url": "https://www.relai.world/properties-hyderabad",
      "numberOfItems": allProperties.length,
      "itemListElement": slice.map((prop: any, idx: number) => {
        const p = extractPropertyData(prop);
        const name = p.ProjectName || p.projectName || 'Property';
        const area = p.AreaName || p.Area || p.location || 'Hyderabad';
        const id = p.id || p._id || '';
        const slugRaw = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        return {
          "@type": "ListItem",
          "position": idx + 1,
          "name": `${name} — ${area}`,
          "url": `https://www.relai.world/properties/hyderabad/${slugRaw}/${id}`
        };
      })
    };
  }, [allProperties]);

  return (
    <>
      <Helmet>
        <title>Explore Premium Properties in Hyderabad | Relai Real Estate Listings</title>
        <meta
          name="description"
          content="Browse verified Hyderabad properties with Relai—luxury flats, plots, NRI help, expert advice & price insights"
        />
        <link rel="canonical" href="https://www.relai.world/properties-hyderabad" />
        {allProperties.length > 0 && (
          <script type="application/ld+json">
            {JSON.stringify(itemListSchema)}
          </script>
        )}
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50/30">
        <div className="container mx-auto px-4 pt-20 pb-12">
          {/* Main Layout: Sidebar + Grid */}
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left Sidebar - Filters */}
            {showFilters && (
              <aside className="w-full lg:w-1/4 space-y-4">
                <div className="sticky top-24 space-y-4 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                  {/* Filter Panel */}
                  <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-2xl p-5 shadow-[0_8px_32px_0_rgba(31,38,135,0.07)] space-y-5">
                    <div className="flex items-center gap-2 pb-3 border-b border-gray-200/50">
                      <FilterIcon className="w-5 h-5 text-[#3350a3]" />
                      <h3 className="font-bold text-base text-[#1e2a56]">Filters</h3>
                    </div>

                    {/* Location Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#3350a3]" /> Location
                      </label>
                      <Select
                        value={selectedLocations.join(',')}
                        onValueChange={(value) => setSelectedLocations(value ? value.split(',') : [])}
                      >
                        <SelectTrigger className="w-full bg-white/70 border-gray-200 focus:ring-[#3350a3]/20 rounded-xl">
                          {selectedLocations.length === 0 ? (
                            <span className="text-gray-400">Select location</span>
                          ) : (
                            <div className="flex flex-nowrap gap-1 overflow-x-auto scrollbar-hide w-full">
                              {selectedLocations.map((loc) => (
                                <span
                                  key={loc}
                                  className="bg-[#3350a3]/10 text-[#3350a3] text-sm px-3 py-1 rounded-full flex items-center whitespace-nowrap"
                                >
                                  {loc}
                                  <span
                                    className="ml-2 p-0.5 rounded-full hover:bg-red-200 cursor-pointer text-[#3350a3] hover:text-red-600 transition-colors flex items-center justify-center"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      setSelectedLocations(
                                        selectedLocations.filter((l) => l !== loc),
                                      );
                                      setCurrentPage(1);
                                    }}
                                    onPointerDown={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                    }}
                                  >
                                    <X className="w-4 h-4" />
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          <div className="p-2 sticky top-0 bg-white z-10">
                            <input
                              type="text"
                              placeholder="Search location..."
                              value={locationSearch}
                              onChange={(e) => setLocationSearch(e.target.value)}
                              className="w-full p-2 text-sm border rounded-md focus:outline-none focus:border-[#3350a3]"
                            />
                          </div>
                          <div className="max-h-[200px] overflow-y-auto">
                            {locationOptions
                              .filter(
                                (loc) =>
                                  loc &&
                                  loc
                                    .toLowerCase()
                                    .includes(locationSearch.toLowerCase()),
                              )
                              .map((loc) => (
                                <div
                                  key={loc}
                                  className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                                  onClick={() => {
                                    setSelectedLocations((prev) =>
                                      prev.includes(loc)
                                        ? prev.filter((l) => l !== loc)
                                        : [...prev, loc],
                                    );
                                  }}
                                >
                                  <Checkbox
                                    checked={selectedLocations.includes(loc)}
                                    onCheckedChange={() => { }}
                                    className="mr-2 data-[state=checked]:bg-[#3350a3] data-[state=checked]:border-[#3350a3]"
                                  />
                                  <span className="text-sm">{loc}</span>
                                </div>
                              ))}
                          </div>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Budget Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-[#3350a3]" /> Budget
                      </label>
                      <Select value={budgetRange} onValueChange={setBudgetRange}>
                        <SelectTrigger className="w-full bg-white/70 border-gray-200 focus:ring-[#3350a3]/20 rounded-xl">
                          <SelectValue placeholder="Select budget" />
                        </SelectTrigger>
                        <SelectContent>
                          {budgetOptions
                            .filter((opt) => opt.value !== '')
                            .map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Possession Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#3350a3]" /> Possession
                      </label>
                      <Select
                        value={possessionTimeline}
                        onValueChange={setPossessionTimeline}
                      >
                        <SelectTrigger className="w-full bg-white/70 border-gray-200 focus:ring-[#3350a3]/20 rounded-xl">
                          <SelectValue placeholder="Select timeline" />
                        </SelectTrigger>
                        <SelectContent>
                          {possessionTimelineOptions
                            .filter((opt) => opt.value !== '')
                            .map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Configuration Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <BedDoubleIcon className="w-4 h-4 text-[#3350a3]" /> Configuration
                      </label>
                      {selectedConfigurations.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {selectedConfigurations.map((conf) => (
                            <span
                              key={conf}
                              className="bg-[#3350a3]/10 text-[#3350a3] text-sm px-3 py-1 rounded-full flex items-center"
                            >
                              {conf}
                              <span
                                className="ml-2 p-0.5 rounded-full hover:bg-red-200 cursor-pointer text-[#3350a3] hover:text-red-600 transition-colors flex items-center justify-center"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const newConfigs = selectedConfigurations.filter(
                                    (c) => c !== conf,
                                  );
                                  setSelectedConfigurations(newConfigs);
                                  setCurrentPage(1);
                                }}
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                }}
                              >
                                <X className="w-4 h-4" />
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                      <Select value="" onValueChange={() => { }}>
                        <SelectTrigger className="w-full bg-white/70 border-gray-200 focus:ring-[#3350a3]/20 rounded-xl">
                          <span className="text-gray-400">Select BHK</span>
                        </SelectTrigger>
                        <SelectContent>
                          <div className="max-h-[200px] overflow-y-auto">
                            {configurationOptions
                              .filter((opt) => opt.value !== '')
                              .map((opt) => (
                                <div
                                  key={opt.value}
                                  className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const newConfigs = selectedConfigurations.includes(
                                      opt.value,
                                    )
                                      ? selectedConfigurations.filter(
                                        (c) => c !== opt.value,
                                      )
                                      : [...selectedConfigurations, opt.value];
                                    setSelectedConfigurations(newConfigs);
                                    setCurrentPage(1);
                                  }}
                                >
                                  <Checkbox
                                    checked={selectedConfigurations.includes(opt.value)}
                                    onCheckedChange={() => { }}
                                    className="mr-2 data-[state=checked]:bg-[#3350a3] data-[state=checked]:border-[#3350a3]"
                                  />
                                  <span className="text-sm">{opt.label}</span>
                                </div>
                              ))}
                          </div>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Size Range Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <Ruler className="w-4 h-4 text-[#3350a3]" /> Size Range (sq.ft):
                      </label>
                      <div className="px-2 pt-2 pb-2 space-y-3">
                        {/* Min/Max: text field + dropdown options */}
                        <div className="grid grid-cols-2 gap-2">
                          {/* Min */}
                          <div className="space-y-1">
                            <label className="block text-[11px] text-gray-500">Min</label>
                            <Popover open={openSizeMin} onOpenChange={setOpenSizeMin}>
                              <div className="relative">
                                <Input
                                  value={sizeMinText}
                                  inputMode="numeric"
                                  placeholder="0"
                                  onFocus={() => setOpenSizeMin(true)}
                                  onChange={(e) => {
                                    const nextText = e.target.value.replace(/[^\d]/g, '');
                                    setSizeMinText(nextText);
                                    const n = parseInt(nextText, 10);
                                    if (Number.isNaN(n)) return;
                                    const nextMin = clampSize(n);
                                    const nextMax = Math.max(nextMin, sizeRange[1]);
                                    setSizeRange([nextMin, nextMax]);
                                    if (nextMax !== sizeRange[1]) setSizeMaxText(String(nextMax));
                                  }}
                                  onBlur={() => {
                                    const n = parseInt(sizeMinText, 10);
                                    if (Number.isNaN(n)) {
                                      setSizeMinText(String(sizeRange[0]));
                                      return;
                                    }
                                    const nextMin = clampSize(n);
                                    const nextMax = Math.max(nextMin, sizeRange[1]);
                                    setSizeRange([nextMin, nextMax]);
                                    setSizeMinText(String(nextMin));
                                    if (nextMax !== sizeRange[1]) setSizeMaxText(String(nextMax));
                                  }}
                                  className="h-9 text-xs pr-8"
                                />
                                <PopoverTrigger asChild>
                                  <button
                                    type="button"
                                    className="absolute inset-y-0 right-1 flex items-center justify-center px-1 text-gray-500 hover:text-gray-700"
                                    aria-label="Select minimum size"
                                  >
                                    <ChevronDown className="h-4 w-4" />
                                  </button>
                                </PopoverTrigger>
                              </div>
                              <PopoverContent className="w-[220px] p-0" align="start">
                                <Command>
                                  <CommandInput placeholder="Search min..." />
                                  <CommandList>
                                    <CommandEmpty>No values found.</CommandEmpty>
                                    <CommandGroup>
                                      {sizeRangeOptions
                                        .filter((v) => v <= sizeRange[1])
                                        .map((v) => (
                                          <CommandItem
                                            key={v}
                                            value={String(v)}
                                            onSelect={() => {
                                              const nextMin = v;
                                              const nextMax = Math.max(nextMin, sizeRange[1]);
                                              setSizeRange([nextMin, nextMax]);
                                              setSizeMinText(String(nextMin));
                                              setSizeMaxText(String(nextMax));
                                              setOpenSizeMin(false);
                                            }}
                                          >
                                            <Check
                                              className={`mr-2 h-4 w-4 ${
                                                sizeRange[0] === v ? 'opacity-100' : 'opacity-0'
                                              }`}
                                            />
                                            {v.toLocaleString()}
                                          </CommandItem>
                                        ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </div>

                          {/* Max */}
                          <div className="space-y-1">
                            <label className="block text-[11px] text-gray-500">Max</label>
                            <Popover open={openSizeMax} onOpenChange={setOpenSizeMax}>
                              <div className="relative">
                                <Input
                                  value={sizeMaxText}
                                  inputMode="numeric"
                                  placeholder="10000"
                                  onFocus={() => setOpenSizeMax(true)}
                                  onChange={(e) => {
                                    const nextText = e.target.value.replace(/[^\d]/g, '');
                                    setSizeMaxText(nextText);
                                    const n = parseInt(nextText, 10);
                                    if (Number.isNaN(n)) return;
                                    const nextMax = clampSize(n);
                                    const nextMin = Math.min(sizeRange[0], nextMax);
                                    setSizeRange([nextMin, nextMax]);
                                    if (nextMin !== sizeRange[0]) setSizeMinText(String(nextMin));
                                  }}
                                  onBlur={() => {
                                    const n = parseInt(sizeMaxText, 10);
                                    if (Number.isNaN(n)) {
                                      setSizeMaxText(String(sizeRange[1]));
                                      return;
                                    }
                                    const nextMax = clampSize(n);
                                    const nextMin = Math.min(sizeRange[0], nextMax);
                                    setSizeRange([nextMin, nextMax]);
                                    setSizeMaxText(String(nextMax));
                                    if (nextMin !== sizeRange[0]) setSizeMinText(String(nextMin));
                                  }}
                                  className="h-9 text-xs pr-8"
                                />
                                <PopoverTrigger asChild>
                                  <button
                                    type="button"
                                    className="absolute inset-y-0 right-1 flex items-center justify-center px-1 text-gray-500 hover:text-gray-700"
                                    aria-label="Select maximum size"
                                  >
                                    <ChevronDown className="h-4 w-4" />
                                  </button>
                                </PopoverTrigger>
                              </div>
                              <PopoverContent className="w-[220px] p-0" align="start">
                                <Command>
                                  <CommandInput placeholder="Search max..." />
                                  <CommandList>
                                    <CommandEmpty>No values found.</CommandEmpty>
                                    <CommandGroup>
                                      {sizeRangeOptions
                                        .filter((v) => v >= sizeRange[0])
                                        .map((v) => (
                                          <CommandItem
                                            key={v}
                                            value={String(v)}
                                            onSelect={() => {
                                              const nextMax = v;
                                              const nextMin = Math.min(sizeRange[0], nextMax);
                                              setSizeRange([nextMin, nextMax]);
                                              setSizeMinText(String(nextMin));
                                              setSizeMaxText(String(nextMax));
                                              setOpenSizeMax(false);
                                            }}
                                          >
                                            <Check
                                              className={`mr-2 h-4 w-4 ${
                                                sizeRange[1] === v ? 'opacity-100' : 'opacity-0'
                                              }`}
                                            />
                                            {v.toLocaleString()}
                                          </CommandItem>
                                        ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>

                        <div className="flex justify-between text-[11px] text-gray-400">
                          <span>0</span>
                          <span>10,000</span>
                        </div>
                      </div>
                    </div>

                    {/* Reset Button */}
                    <Button
                      variant="outline"
                      className="w-full border-[#3350a3] text-[#3350a3] hover:bg-[#3350a3] hover:text-white transition-colors rounded-xl"
                      onClick={resetFilters}
                    >
                      Reset Filters
                    </Button>
                  </div>
                </div>
              </aside>
            )}

            {/* Right Content - Property Grid */}
            <main className={`${showFilters ? 'w-full lg:w-3/4' : 'w-full'}`}>
              {/* Page Header - Futuristic Design */}
              <div className="relative mb-6">
                {/* Main header container */}
                <div className="relative bg-white border border-gray-100 rounded-2xl p-6 shadow-sm transition-all duration-300 hover:shadow-md">

                  {/* Content wrapper */}
                  <div className="flex items-center justify-between">
                    {/* Left side - Title */}
                    <div className="flex items-center gap-5">
                      {/* Accent line - Clean and solid */}
                      <div className="h-12 w-1.5 bg-[#3350a3] rounded-full"></div>

                      {/* Title and subtitle */}
                      <div>
                        <h1 className="text-3xl font-bold text-[#1e2a56] tracking-tight mb-1">
                          {pageTitle}
                        </h1>
                        <p className="text-sm text-gray-500 font-medium flex items-center gap-2">
                          Discover your perfect property
                        </p>
                      </div>
                    </div>

                    {/* Right side - Decorative or Functional */}
                    <div className="hidden md:flex items-center gap-2 text-gray-400">
                      {/* Optional subtle element or emptiness for clean look */}
                    </div>
                  </div>
                </div>
              </div>



              {/* Note about property images */}
              <div className="bg-gradient-to-r from-[#f0f3fa] to-[#f5f7fc] border-l-4 border-[#4461b5] p-4 mb-4 rounded-r-xl shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <AlertCircle className="h-5 w-5 text-[#4461b5]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-[#3350a3] leading-relaxed">
                      <strong className="font-semibold">Note:</strong> We're working on getting better property
                      images for you. Some properties may show placeholder images while
                      we enhance our image collection.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Filters & Sort Section */}
              <div className="relative bg-gradient-to-br from-white/70 via-white/60 to-blue-50/40 backdrop-blur-xl border border-white/80 rounded-2xl p-5 mb-4 shadow-[0_8px_32px_0_rgba(51,80,163,0.12)] overflow-hidden">
                {/* Decorative gradient overlay */}
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#3350a3]/30 to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#3350a3]/20 to-transparent"></div>

                <div className="relative flex flex-col gap-4">
                  {/* Top row: Filter chips */}
                  <div className="flex flex-wrap gap-2.5 items-center">
                    {[
                      { label: 'Apartments near metro stations', filter: 'metro', icon: '🚇' },
                      { label: 'Ultra Luxury Villas', filter: 'ultra-luxury', icon: '🏰' },
                      { label: 'Luxury Villas', filter: 'luxury-villas', icon: '🏡' },
                      { label: 'Ultra Luxury Apartments', filter: 'ultra-luxury-apartments', icon: '🏢' },
                      {
                        label: 'Apartments for working professionals',
                        filter: 'working-professionals',
                        icon: '💼'
                      },
                    ].map((chip) => {
                      const isActive =
                        (chip.filter === 'metro' && isMetroStationFilter) ||
                        (chip.filter === 'ultra-luxury' && isUltraLuxuryFilter) ||
                        (chip.filter === 'luxury-villas' && isLuxuryVillasFilter) ||
                        (chip.filter === 'ultra-luxury-apartments' &&
                          isUltraLuxuryApartmentsFilter) ||
                        (chip.filter === 'working-professionals' &&
                          isWorkingProfessionalsFilter);

                      return (
                        <button
                          key={chip.filter}
                          className={`group relative overflow-hidden px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-500 ease-out transform ${isActive
                            ? 'text-white shadow-[0_4px_24px_rgba(51,80,163,0.35)] scale-[1.02] ring-2 ring-[#3350a3]/20 ring-offset-2'
                            : 'text-gray-700 hover:text-[#3350a3] hover:scale-[1.02] bg-white/70 hover:bg-white/90 border border-gray-200/60 hover:border-[#3350a3]/40 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(51,80,163,0.15)] backdrop-blur-md'
                            }`}
                          style={{
                            background: isActive
                              ? 'linear-gradient(135deg, #3350a3 0%, #4461b5 50%, #5572c7 100%)'
                              : undefined,
                          }}
                          onClick={() => {
                            setCurrentPage(1);

                            if (isActive) {
                              // Toggle off
                              if (chip.filter === 'metro') setIsMetroStationFilter(false);
                              else if (chip.filter === 'ultra-luxury')
                                setIsUltraLuxuryFilter(false);
                              else if (chip.filter === 'luxury-villas')
                                setIsLuxuryVillasFilter(false);
                              else if (chip.filter === 'ultra-luxury-apartments')
                                setIsUltraLuxuryApartmentsFilter(false);
                              else if (chip.filter === 'working-professionals')
                                setIsWorkingProfessionalsFilter(false);

                              setPageTitle('Properties in Hyderabad');
                            } else {
                              // Toggle on (and turn off others)
                              setIsMetroStationFilter(chip.filter === 'metro');
                              setIsUltraLuxuryFilter(chip.filter === 'ultra-luxury');
                              setIsLuxuryVillasFilter(chip.filter === 'luxury-villas');
                              setIsUltraLuxuryApartmentsFilter(
                                chip.filter === 'ultra-luxury-apartments',
                              );
                              setIsWorkingProfessionalsFilter(
                                chip.filter === 'working-professionals',
                              );

                              // Reset other mutually exclusive filters
                              setIsNewLaunchesFilter(false);
                              setIsPetFriendlyFilter(false);
                              setPossessionTimeline('any');

                              // Set Title
                              if (chip.filter === 'metro')
                                setPageTitle('Properties Near Metro Stations');
                              else if (chip.filter === 'ultra-luxury')
                                setPageTitle('Ultra Luxury Villas');
                              else if (chip.filter === 'luxury-villas')
                                setPageTitle('Luxury Villas');
                              else if (chip.filter === 'ultra-luxury-apartments')
                                setPageTitle('Ultra Luxury Apartments');
                              else if (chip.filter === 'working-professionals')
                                setPageTitle('Apartments for Working Professionals');
                            }
                          }}
                        >
                          {/* Animated gradient overlay on hover */}
                          <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 ${isActive ? 'translate-x-full group-hover:translate-x-[-100%]' : 'translate-x-[-100%] group-hover:translate-x-full'
                            }`}></div>

                          {/* Icon and label */}
                          <span className="relative z-10 flex items-center gap-2">
                            <span className="text-base">{chip.icon}</span>
                            <span className="tracking-wide">{chip.label}</span>
                          </span>

                          {/* Active state shimmer effect */}
                          {isActive && (
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent translate-x-[-100%] animate-[shimmer_3s_ease-in-out_infinite]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom row: Filter on left, Sort + View Toggle on right */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    {/* Left side: Filter Toggle only */}
                    <Button
                      onClick={() => setShowFilters(!showFilters)}
                      className="group flex items-center gap-2.5 bg-white/80 backdrop-blur-md border border-gray-200/70 text-[#3350a3] hover:bg-gradient-to-r hover:from-[#3350a3] hover:to-[#4461b5] hover:text-white hover:border-transparent transition-all duration-300 rounded-xl px-5 py-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(51,80,163,0.25)] h-11 font-semibold"
                    >
                      <FilterIcon size={18} className="transition-transform duration-300 group-hover:rotate-12" />
                      <span className="text-sm hidden sm:inline tracking-wide">{showFilters ? 'Hide' : 'Show'} Filters</span>
                      <span className="text-sm sm:hidden tracking-wide">Filters</span>
                    </Button>

                    {/* Right side: Sort + View Toggle */}
                    <div className="flex items-center gap-3 flex-wrap ml-auto">
                      <span className="text-sm text-gray-700 font-semibold hidden lg:block">
                        Sort by:
                      </span>
                      <Select
                        value={sortBy}
                        onValueChange={(value) => {
                          setSortBy(value);
                          updateURL(value);
                          setCurrentPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[210px] h-11 border-gray-200/70 bg-white/90 backdrop-blur-md rounded-xl text-sm font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(51,80,163,0.15)] transition-all duration-300 hover:border-[#3350a3]/50 focus:ring-2 focus:ring-[#3350a3]/20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-gray-200/70 shadow-2xl bg-white/95 backdrop-blur-xl">
                          <SelectItem value="default" className="rounded-lg hover:bg-gray-50 cursor-pointer py-2.5 font-medium">
                            <span className="flex items-center gap-2">
                              <span className="text-gray-400">⚡</span>
                              Default
                            </span>
                          </SelectItem>
                          <SelectItem value="price-low" className="rounded-lg hover:bg-gray-50 cursor-pointer py-2.5 font-medium">
                            <span className="flex items-center gap-2">
                              <span className="text-green-500">↑</span>
                              Price: Low to High
                            </span>
                          </SelectItem>
                          <SelectItem value="price-high" className="rounded-lg hover:bg-gray-50 cursor-pointer py-2.5 font-medium">
                            <span className="flex items-center gap-2">
                              <span className="text-red-500">↓</span>
                              Price: High to Low
                            </span>
                          </SelectItem>
                          <SelectItem value="grid-score-low" className="rounded-lg hover:bg-gray-50 cursor-pointer py-2.5 font-medium">
                            <span className="flex items-center gap-2">
                              <span className="text-[#3350a3]">☆</span>
                              GRID Score: Low to High
                            </span>
                          </SelectItem>
                          <SelectItem value="grid-score-high" className="rounded-lg hover:bg-gray-50 cursor-pointer py-2.5 font-medium">
                            <span className="flex items-center gap-2">
                              <span className="text-[#3350a3]">★</span>
                              GRID Score: High to Low
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      {/* View Toggle */}
                      <div className="flex bg-white/80 backdrop-blur-md rounded-xl p-1 border border-gray-200/70 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                        <button
                          onClick={() => setViewMode('list')}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-semibold text-sm ${viewMode === 'list'
                            ? 'bg-gradient-to-r from-[#3350a3] to-[#4461b5] text-white shadow-[0_2px_12px_rgba(51,80,163,0.3)]'
                            : 'text-gray-600 hover:text-[#3350a3] hover:bg-gray-50/80'
                            }`}
                        >
                          <ListIcon size={18} />
                          <span className="tracking-wide">List</span>
                        </button>
                        <button
                          onClick={() => setViewMode('map')}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-semibold text-sm ${viewMode === 'map'
                            ? 'bg-gradient-to-r from-[#3350a3] to-[#4461b5] text-white shadow-[0_2px_12px_rgba(51,80,163,0.3)]'
                            : 'text-gray-600 hover:text-[#3350a3] hover:bg-gray-50/80'
                            }`}
                        >
                          <MapIcon size={18} />
                          <span className="tracking-wide">Map</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Enhanced Futuristic Search Bar */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="relative mb-8 group"
              >


                {/* Main search container - enhanced size and styling */}
                <div className="relative bg-white/80 backdrop-blur-2xl border-2 border-white/90 rounded-3xl shadow-[0_12px_48px_0_rgba(51,80,163,0.2)] overflow-hidden group-focus-within:shadow-[0_16px_64px_0_rgba(51,80,163,0.3)] transition-all duration-500">




                  {/* Search input wrapper - increased padding */}
                  <div className="relative flex items-center gap-3 px-4 py-3">
                    {/* Enhanced holographic search icon */}
                    <motion.div
                      animate={{
                        scale: [1, 1.08, 1],
                        rotate: [0, 3, -3, 0],
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      className="relative flex-shrink-0"
                    >
                      {/* Enhanced icon glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-br from-[#3350a3] to-[#4461b5] rounded-full blur-lg opacity-60 animate-pulse"></div>

                      {/* Icon container - larger */}
                      <div className="relative w-11 h-11 bg-gradient-to-br from-[#3350a3] via-[#4461b5] to-[#5572c7] rounded-full flex items-center justify-center shadow-xl group-hover:shadow-2xl group-focus-within:shadow-2xl transition-all duration-300">
                        <SearchIcon className="w-5 h-5 text-white" strokeWidth={2.5} />

                        {/* Enhanced shimmer effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full group-focus-within:translate-x-full transition-transform duration-1000 rounded-full"></div>
                      </div>
                    </motion.div>

                    {/* Search input field - enhanced */}
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        placeholder="Search by project name, location, or builder..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-gray-800 placeholder-gray-400/70 text-base font-medium px-2 py-1 tracking-wide focus:placeholder-gray-500 transition-colors duration-300"
                        style={{
                          textShadow: '0 0 1px rgba(0,0,0,0.1)'
                        }}
                      />


                    </div>

                    {/* Clear button - appears when there's text */}
                    {searchTerm && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={() => setSearchTerm('')}
                        className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200/60 hover:bg-gray-300/80 backdrop-blur-sm flex items-center justify-center transition-all duration-300 group/clear hover:scale-110"
                        aria-label="Clear search"
                      >
                        <svg
                          className="w-3.5 h-3.5 text-gray-600 group-hover/clear:text-gray-800 transition-colors"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.5"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                      </motion.button>
                    )}
                  </div>


                </div>
              </motion.div>

              {/* Results Count */}
              {!isLoading && !error && (
                <p className="text-sm text-gray-500 mb-4">
                  Showing{' '}
                  {pageInfo.total === 0
                    ? 0
                    : (pageInfo.page - 1) * 12 + 1}
                  -
                  {(pageInfo.page - 1) * 12 + properties.length} of {pageInfo.total} properties
                </p>
              )}

              {/* Content Area */}
              {isLoading ? (
                <div className={`grid grid-cols-1 ${showFilters ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6`}>
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <PropertyCardSkeleton key={i} />
                  ))}
                </div>
              ) : error ? (
                <div className="text-center py-20 bg-white/50 rounded-2xl border border-red-100">
                  <AlertCircle className="mx-auto h-12 w-12 text-red-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    Error loading properties
                  </h3>
                  <p className="text-gray-500 mt-2">Please try again later.</p>
                </div>
              ) : allProperties.length === 0 ? (
                <div className="text-center py-20 bg-white/50 rounded-2xl border border-dashed border-gray-300">
                  <SearchX className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">
                    No properties found
                  </h3>
                  <p className="text-gray-500 mt-2">
                    Try adjusting your filters to find what you're looking for.
                  </p>
                  <Button
                    variant="link"
                    className="text-[#3350a3] mt-4"
                    onClick={resetFilters}
                  >
                    Clear all filters
                  </Button>
                </div>
              ) : viewMode === 'map' ? (
                <div className="bg-white md:rounded-2xl shadow-lg border-y md:border border-gray-100 overflow-hidden relative z-0 -mx-4 md:mx-0">
                  <StablePropertiesMap
                    properties={mapProperties}
                    center={{ lat: 17.385, lng: 78.4867 }}
                    zoom={11}
                  />
                </div>
              ) : (
                <div className={`grid grid-cols-1 ${showFilters ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6`}>
                  {properties.map((property: any) => (
                    <motion.div
                      key={property.id || property._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <PropsochPropertyCard
                        property={property}
                        onClick={() => handleCardClick(property)}
                      />
                    </motion.div>
                  ))}
                </div>
              )}
              {/* Pagination */}
              {!isLoading && !error && viewMode === 'list' && pageInfo.totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4 py-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageInfo.page <= 1}
                    onClick={() => {
                      const prev = Math.max(1, pageInfo.page - 1);
                      setCurrentPage(prev);
                      updatePageInUrl(prev);
                      updateURL(undefined, prev);
                    }}
                    className="border-[#3350a3] text-[#3350a3] hover:bg-[#3350a3] hover:text-white"
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Page {pageInfo.page} of {pageInfo.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageInfo.page >= pageInfo.totalPages}
                    onClick={() => {
                      const next = Math.min(pageInfo.totalPages, pageInfo.page + 1);
                      setCurrentPage(next);
                      updatePageInUrl(next);
                      updateURL(undefined, next);
                    }}
                    className="border-[#3350a3] text-[#3350a3] hover:bg-[#3350a3] hover:text-white"
                  >
                    Next
                  </Button>
                </div>
              )}
            </main >
          </div >
        </div >
      </div >

      {/* Property Visit Modal */}
      < PropertyVisitForm
        isOpen={showPropertyVisitForm}
        onClose={() => setShowPropertyVisitForm(false)
        }
      />
    </>
  );
}