import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Container from '@/components/ui/container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Building,
  MapPin,
  X,
  Plus,
  CheckCircle,
  Star,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Award,
  Crown,
  Shield,
  IndianRupee,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { BrandLoader, PropertyCardSkeleton } from '@/components/ui/brand-loader';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { supabaseClient } from '@/lib/supabaseClient';

// Format price helper function
const formatPriceRange = (min: number, max: number) => {
  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(1)} Cr`;
    } else if (price >= 100000) {
      return `₹${(price / 100000).toFixed(1)} Lac`;
    } else {
      return `₹${price.toLocaleString()}`;
    }
  };

  // Debug logging
  console.log('formatPriceRange called with:', { min, max });

  if (min > 0 && max > 0 && max !== min) {
    return `${formatPrice(min)} - ${formatPrice(max)}`;
  } else if (min > 0) {
    return formatPrice(min);
  } else if (max > 0) {
    return formatPrice(max);
  } else {
    return 'Price not available';
  }
};

// Helper function to determine best value for comparison
const getBestProperty = (properties: any[], getValue: (prop: any) => number, lowerIsBetter = false) => {
  if (properties.length === 0) return null;

  let bestIndex = 0;
  let bestValue = getValue(properties[0]);

  for (let i = 1; i < properties.length; i++) {
    const currentValue = getValue(properties[i]);
    if (lowerIsBetter ? currentValue < bestValue : currentValue > bestValue) {
      bestValue = currentValue;
      bestIndex = i;
    }
  }

  return bestIndex;
};

// Helper component for comparison indicator
const ComparisonIndicator = ({ isBest, isWorst }: { isBest: boolean; isWorst: boolean }) => {
  if (isBest) {
    return <Crown className="w-4 h-4 text-yellow-500 ml-2" />;
  }
  if (isWorst) {
    return <TrendingDown className="w-4 h-4 text-red-500 ml-2" />;
  }
  return null;
};

import { usePropertyComparison } from '@/context/PropertyComparisonContext';

export default function PropertyComparisonTable() {
  // Set page title and meta description when component mounts
  useEffect(() => {
    document.title = "Compare Properties in Hyderabad | Relai Real Estate Comparison Tool";

    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Make smarter property decisions. Use Relai\'s comparison tool to evaluate multiple real estate listings by price, size, location, and amenities.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Make smarter property decisions. Use Relai\'s comparison tool to evaluate multiple real estate listings by price, size, location, and amenities.';
      document.getElementsByTagName('head')[0].appendChild(meta);
    }

    // Restore title and meta description when component unmounts
    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      // Restore original meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  const { selectedProperties, addToCompare, removeFromCompare } = usePropertyComparison();
  const [searchTerm, setSearchTerm] = useState('');
  const [, navigate] = useLocation();

  // Display limit: 6 when no search, up to 50 when searching
  const displayLimit = searchTerm.trim() ? 50 : 6;

  // Fetch properties from Supabase MV (no Express). Same source as /properties-hyderabad.
  const { data: propertiesData, isLoading } = useQuery({
    queryKey: ['compare-properties-mv'],
    queryFn: async () => {
      const batchSize = 500;
      let allRows: any[] = [];
      let offset = 0;
      let hasMore = true;
      while (hasMore) {
        const { data: rows, error } = await supabaseClient
          .from('properties_hyderabad_projects_mvv')
          .select('*')
          .range(offset, offset + batchSize - 1);
        if (error) throw error;
        if (!rows?.length) break;
        allRows.push(...rows);
        if (rows.length < batchSize) break;
        offset += batchSize;
        if (offset >= 2000) break;
      }
      // Map MV rows to shape expected by comparison context and getPropertyLinkUrl
      return allRows.map((row: any) => {
        const id = String(row.project_id ?? row.id ?? '');
        const configurations = Array.isArray(row.configurations) ? row.configurations : [];
        const images = Array.isArray(row.images) ? row.images.filter((u: any) => typeof u === 'string' && u.length > 0) : [];
        let minBudget = 0, maxBudget = 0;
        const prices = configurations.map((c: any) => c.BaseProjectPrice ?? c.baseprojectprice).filter((v: any) => typeof v === 'number' && v > 0);
        if (prices.length) { minBudget = Math.min(...prices); maxBudget = Math.max(...prices); }
        const sqftPrices = configurations.map((c: any) => c.PricePerSqft ?? c.price_per_sft).filter((v: any) => typeof v === 'number' && v > 0);
        const lowestPricePerSqft = sqftPrices.length ? Math.min(...sqftPrices) : (row.min_price_per_sft ?? 0);
        return {
          ...row,
          id,
          _id: id,
          ProjectName: row.projectname ?? 'Unknown Project',
          projectName: row.projectname,
          BuilderName: row.buildername ?? 'Unknown Builder',
          builderName: row.buildername,
          AreaName: row.areaname ?? row.projectlocation ?? 'Unknown Area',
          Area: row.areaname ?? row.projectlocation ?? '',
          Location: row.areaname ?? row.projectlocation ?? '',
          location: row.areaname ?? row.projectlocation ?? '',
          PriceSheet: lowestPricePerSqft,
          Price_per_sft: lowestPricePerSqft,
          pricePerSqft: lowestPricePerSqft,
          Possession_Date: row.possession_date ?? '',
          Possession_date: row.possession_date ?? '',
          RERA_Number: row.rera_number ?? '',
          GRID_Score: row.grid_score ?? null,
          propertyType: row.project_type ?? '',
          configurations,
          images,
          minimumBudget: minBudget,
          maximumBudget: maxBudget,
        };
      });
    },
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const propertiesArray: any[] = propertiesData ?? [];

  // Client-side search and limit: filter by project name, builder, area; exclude already selected; cap at displayLimit
  const availableProperties = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    let list = propertiesArray.filter(
      (prop: any) => !selectedProperties.some(selected => String(selected.id || selected._id) === String(prop.id || prop._id))
    );
    if (term) {
      list = list.filter((prop: any) => {
        const name = (prop.projectname || prop.ProjectName || '').toLowerCase();
        const builder = (prop.buildername || prop.BuilderName || '').toLowerCase();
        const area = (prop.areaname || prop.AreaName || prop.location || '').toLowerCase();
        return name.includes(term) || builder.includes(term) || area.includes(term);
      });
    }
    return list.slice(0, displayLimit);
  }, [propertiesArray, searchTerm, selectedProperties, displayLimit]);

  const addPropertyToComparison = (property: any) => {
    addToCompare(property);
  };

  const removePropertyFromComparison = (propertyId: string | number) => {
    removeFromCompare(propertyId);
  };

  const handleViewDetails = (property: any) => {
    navigate(getPropertyLinkUrl(property));
  };

  const handleWhatsApp = (property: any) => {
    const propertyName = property.ProjectName || property.projectName || 'this property';
    const location = property.Location || property.location || '';
    const priceInfo = property.minimumBudget ? `Price: ₹${(property.minimumBudget / 100000).toFixed(1)} Lac` : 'Price on request';

    const message = `Hi! I'm interested in ${propertyName}${location ? ` located in ${location}` : ''}. ${priceInfo}. Could you please provide more details?`;
    const whatsappUrl = `https://wa.me/917331112955?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <Container className="pt-16 pb-8 px-4 md:px-6">
      {/* Enhanced Header */}
      <div className="bg-gradient-to-r from-[#3350a3] via-[#4a6cb7] to-[#5570c7] rounded-2xl p-4 md:p-8 mb-6 md:mb-8 text-white shadow-xl mt-4">
        <div className="flex items-start md:items-center gap-3 md:gap-4 mb-4">
          <Link href="/properties" className="text-white hover:text-blue-200 transition-colors mt-1 md:mt-0">
            <ArrowLeft className="w-5 h-5 md:w-6 md:h-6" />
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-4xl font-bold mb-1 md:mb-2 leading-tight">Property Comparison Hub</h1>
            <p className="text-blue-100 text-sm md:text-lg">Compare properties side-by-side to make informed decisions</p>
          </div>
          <div className="text-right flex-shrink-0">
            <Badge className="bg-white/20 text-white border-white/30 text-sm md:text-lg px-2 md:px-4 py-1 md:py-2">
              {selectedProperties.length}/3 Properties
            </Badge>
          </div>
        </div>

        {selectedProperties.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:gap-4 gap-3 mt-4 md:mt-6">
            {selectedProperties.map((property, index) => (
              <div key={property.id || property._id} className="bg-white/10 backdrop-blur-sm rounded-lg p-3 lg:flex-1">
                <div className="text-xs md:text-sm font-medium text-blue-100">Property {index + 1}</div>
                <div className="font-bold text-white truncate text-sm md:text-base">
                  {(property.ProjectName || property.projectName || property.name || '').toUpperCase()}
                </div>
                <div className="w-full mt-1">
                  <span className="block text-xs font-semibold text-white/80 drop-shadow-md text-left pl-0.5" style={{ textShadow: '0 1px 6px rgba(30,41,59,0.18)' }}>
                    By {property.BuilderName || property.builderName || property.DeveloperName || property.developerName || 'N/A'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Property Selection - Smart Hiding when 3 properties selected */}
      {selectedProperties.length < 3 && (
        <div className="mb-6 md:mb-8 bg-gradient-to-r from-[#3350a3]/5 to-[#3350a3]/10 rounded-xl p-4 md:p-6 border border-[#3350a3]/20 shadow-sm">
          <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4">Add Properties to Compare</h2>

          <Input
            placeholder="Search properties by name or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mb-4"
          />

          {/* Debug info */}
          {isLoading && (
            <div className="text-center py-4">
              <BrandLoader size="md" text="Loading properties..." />
            </div>
          )}

          {!isLoading && availableProperties.length === 0 && (
            <div className="text-center py-4">
              <p className="text-gray-600">No properties found. Total in database: {propertiesArray.length}</p>
              {propertiesArray.length > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  Try clearing the search or check if all properties are already selected for comparison.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {!isLoading && availableProperties.map((property: any) => (
              <div key={property.id || property._id} className="bg-white rounded-lg border border-gray-200 p-3 md:p-4 hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-xs md:text-sm mb-1 line-clamp-2">
                  {(property.ProjectName || property.projectName || property.name || '').toUpperCase()}
                </h3>
                <p className="text-xs text-gray-600 mb-2">
                  By {property.BuilderName || property.builderName || property.DeveloperName || property.developerName || 'N/A'}
                </p>
                <Button
                  size="sm"
                  onClick={() => addPropertyToComparison(property)}
                  className="w-full text-xs h-8"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add to Compare
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile-Responsive Property Comparison */}
      {selectedProperties.length > 0 && (
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden mt-8">
          {/* Header Section */}
          <div className="bg-gray-50 p-4 md:p-6 border-b border-gray-200">
            <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-4">COMPARE PROPERTIES</h2>

            {/* Mobile View: Horizontal Scroll Cards */}
            <div className="block md:hidden">
              <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory">
                {selectedProperties.map((property) => (
                  <div key={property.id || property._id} className="bg-white rounded-lg border border-gray-200 p-3 relative min-w-[200px] snap-start">
                    <button
                      onClick={() => removePropertyFromComparison(property.id || property._id || 0)}
                      className="absolute top-2 right-2 text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-gray-100 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>

                    <div className="text-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Building className="w-5 h-5 text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 text-xs mb-1 line-clamp-2 min-h-[2rem]">
                        {(property.ProjectName || property.projectName || property.name || '').toUpperCase()}
                      </h3>
                      <span className="text-xs font-medium text-gray-800">
                        By {property.BuilderName || property.builderName || property.DeveloperName || property.developerName || 'N/A'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop View: Grid Layout */}
            <div className="hidden md:grid gap-4" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="flex items-end pb-2">
                <span className="text-gray-600 font-medium">Property Parameters</span>
              </div>

              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="bg-white rounded-lg border border-gray-200 p-4 relative">
                  <button
                    onClick={() => removePropertyFromComparison(property.id || property._id || 0)}
                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <Building className="w-6 h-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2 min-h-[2.5rem]">
                      {(property.ProjectName || property.projectName || property.name || '').toUpperCase()}
                    </h3>
                    <div className="flex flex-col items-center mt-2 space-y-1">
                      <span className="text-xs font-medium text-gray-800">
                        By {property.BuilderName || property.builderName || property.DeveloperName || property.developerName || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile View: Card-Based Comparison */}
          <div className="block md:hidden divide-y divide-gray-200">
            {selectedProperties.map((property, index) => {
              // Calculate price data for mobile display
              let basePrices: number[] = [];
              const configs = property.configurations || property.Configurations;
              if (Array.isArray(configs)) {
                configs.forEach((conf: any) => {
                  if (typeof conf === 'object' && conf !== null && 'BaseProjectPrice' in conf) {
                    const val = Number(conf.BaseProjectPrice);
                    if (!isNaN(val)) basePrices.push(val);
                  }
                });
              }
              if (basePrices.length === 0) {
                if (typeof property.minimumBudget === 'number' && !isNaN(property.minimumBudget)) basePrices.push(property.minimumBudget);
                if (typeof property.maximumBudget === 'number' && !isNaN(property.maximumBudget)) basePrices.push(property.maximumBudget);
                if (typeof property.price === 'number' && !isNaN(property.price)) basePrices.push(property.price);
              }
              let priceDisplay = 'Price not available';
              if (basePrices.length > 0) {
                const min = Math.min(...basePrices);
                const max = Math.max(...basePrices);
                if (min === max) {
                  priceDisplay = `₹${min.toLocaleString()}`;
                } else {
                  priceDisplay = `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`;
                }
              }

              // Calculate price per sqft
              let priceSqftArr: number[] = [];
              if (Array.isArray(configs)) {
                configs.forEach((conf: any) => {
                  if (typeof conf === 'object' && conf !== null) {
                    const val = conf.Price_per_sft || conf.price_per_sft || conf.PricePerSqft || conf.pricePerSqft;
                    if (typeof val === 'number' && !isNaN(val)) priceSqftArr.push(val);
                  }
                });
              }
              if (priceSqftArr.length === 0 && (typeof property.Price_per_sft === 'number' || typeof property.price_per_sft === 'number')) {
                if (typeof property.Price_per_sft === 'number' && !isNaN(property.Price_per_sft)) priceSqftArr.push(property.Price_per_sft);
                if (typeof property.price_per_sft === 'number' && !isNaN(property.price_per_sft)) priceSqftArr.push(property.price_per_sft);
              }
              let priceSqftDisplay = '₹N/A';
              if (priceSqftArr.length > 0) {
                const min = Math.min(...priceSqftArr);
                const max = Math.max(...priceSqftArr);
                if (min === max) {
                  priceSqftDisplay = `₹${min.toLocaleString()}`;
                } else {
                  priceSqftDisplay = `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`;
                }
              }

              return (
                <div key={property.id || property._id} className="p-4">
                  <div className="mb-4 pb-2 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-900 text-sm mb-1">
                      {(property.ProjectName || property.projectName || property.name || '').toUpperCase()}
                    </h3>
                    <p className="text-xs text-gray-600">
                      By {property.BuilderName || property.builderName || property.DeveloperName || property.developerName || 'N/A'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <div className="flex items-center">
                        <TrendingUp className="w-4 h-4 mr-2 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">Price Range</span>
                      </div>
                      <span className="text-sm font-semibold text-blue-600">{priceDisplay}</span>
                    </div>

                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <div className="flex items-center">
                        <IndianRupee className="w-4 h-4 mr-2 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">Price/sq ft</span>
                      </div>
                      <span className="text-sm font-semibold text-blue-600">{priceSqftDisplay}</span>
                    </div>

                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-2 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">Location</span>
                      </div>
                      <span className="text-sm font-semibold text-gray-700">{property.AreaName || property.Area || property.location || 'N/A'}</span>
                    </div>

                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <div className="flex items-center">
                        <Shield className="w-4 h-4 mr-2 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">RERA Number</span>
                      </div>
                      <span className="text-sm font-semibold text-gray-700">{property.RERA_Number || property.reraNumber || 'N/A'}</span>
                    </div>

                    <div className="flex justify-between items-center py-2">
                      <div className="flex items-center">
                        <Star className="w-4 h-4 mr-2 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">Rating</span>
                      </div>
                      <span className="text-sm font-semibold text-yellow-600">{property.rating || property.google_place_rating || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop View: Table Format */}
          <div className="hidden md:block divide-y divide-gray-200">

            {/* GRID Score */}
            <div className="grid items-center py-6 px-6 bg-gradient-to-r from-amber-50 to-yellow-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-amber-900 flex items-center">
                <svg className="w-5 h-5 mr-2 text-amber-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                GRID Score
              </div>
              {selectedProperties.map((property, index) => {
                // Extract GRID score from property data
                const gridScore = property.GRID_Score || property.gridScore || property.GridScore || property['GRID Score'] || property.grid_score;
                let scoreDisplay = 'N/A';
                let numericScore = 0;

                if (typeof gridScore === 'number' && !isNaN(gridScore)) {
                  numericScore = gridScore;
                  scoreDisplay = `${gridScore.toFixed(1)}/10`;
                } else if (typeof gridScore === 'string') {
                  const parsed = parseFloat(gridScore);
                  if (!isNaN(parsed)) {
                    numericScore = parsed;
                    scoreDisplay = `${parsed.toFixed(1)}/10`;
                  }
                }

                // Calculate all GRID scores for comparison
                const allGridScores = selectedProperties.map(p => {
                  const score = p.GRID_Score || p.gridScore || p.GridScore || p['GRID Score'] || p.grid_score;
                  if (typeof score === 'number' && !isNaN(score)) return score;
                  if (typeof score === 'string') {
                    const parsed = parseFloat(score);
                    return !isNaN(parsed) ? parsed : 0;
                  }
                  return 0;
                });

                // Check if there are duplicate GRID scores
                const hasGridDuplicates = allGridScores.filter(scoreVal => scoreVal === numericScore && scoreVal !== 0).length > 1;

                const bestGridIndex = getBestProperty(selectedProperties, (p) => {
                  const score = p.GRID_Score || p.gridScore || p.GridScore || p['GRID Score'] || p.grid_score;
                  if (typeof score === 'number' && !isNaN(score)) return score;
                  if (typeof score === 'string') {
                    const parsed = parseFloat(score);
                    return !isNaN(parsed) ? parsed : 0;
                  }
                  return 0;
                }); // higher is better

                const isBest = !hasGridDuplicates && index === bestGridIndex && numericScore > 0;
                const isLowest = !hasGridDuplicates && selectedProperties.length > 1 && !isBest && numericScore === Math.min(...allGridScores.filter(s => s > 0));

                return (
                  <div key={property.id || property._id} className="text-center p-3">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className={`inline-flex items-center justify-center w-full font-semibold text-amber-800 bg-gradient-to-r from-amber-100 to-yellow-100 rounded-full shadow-md px-6 py-2 text-base border border-amber-200 ring-1 ring-inset ring-white/40 cursor-help hover:ring-2 hover:ring-amber-300 transition-all ${isBest ? 'ring-2 ring-green-400' : isLowest ? 'ring-2 ring-red-300' : ''}`} style={{ boxShadow: '0 2px 8px 0 rgba(245,158,11,0.08), 0 1.5px 0 0 #fff inset' }}>
                            <svg className="w-4 h-4 mr-2 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {scoreDisplay}
                            {isBest && <Crown className="w-4 h-4 ml-2 text-green-500" />}
                            {isLowest && <ArrowDown className="w-4 h-4 ml-2 text-red-400" />}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm p-4 bg-white border border-gray-200 shadow-lg rounded-lg">
                          <div className="space-y-3">
                            <h3 className="font-bold text-gray-900">About GRID Score</h3>
                            <p className="text-sm text-blue-600 font-medium">
                              <span className="text-blue-700">Genuine Real-estate Index by Data</span> - Our evaluation system based on 23 key factors:
                            </p>
                            <div className="space-y-2 text-sm text-gray-700">
                              <div className="flex items-start space-x-2">
                                <span className="text-blue-500">•</span>
                                <div>
                                  <span className="font-medium">Builder Credibility & Delivery:</span> Track record and project completion history
                                </div>
                              </div>
                              <div className="flex items-start space-x-2">
                                <span className="text-blue-500">•</span>
                                <div>
                                  <span className="font-medium">Location & Connectivity:</span> Transport links, proximity to key areas
                                </div>
                              </div>
                              <div className="flex items-start space-x-2">
                                <span className="text-blue-500">•</span>
                                <div>
                                  <span className="font-medium">Construction & Amenities:</span> Build quality and facility offerings
                                </div>
                              </div>
                            </div>
                            <div className="pt-2 border-t border-gray-100">
                              <Link
                                href="/grid-score-explained"
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium inline-flex items-center"
                              >
                                Learn more about our methodology →
                              </Link>
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                );
              })}
            </div>

            {/* Price Range */}
            <div className="grid items-center py-6 px-6 bg-gradient-to-r from-blue-50 to-indigo-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                Price Range
              </div>
              {selectedProperties.map((property, index) => {
                // Get all BaseProjectPrice values from configurations/components
                let basePrices: number[] = [];
                const configs = property.configurations || property.Configurations;
                if (Array.isArray(configs)) {
                  configs.forEach((conf: any) => {
                    if (typeof conf === 'object' && conf !== null && 'BaseProjectPrice' in conf) {
                      const val = Number(conf.BaseProjectPrice);
                      if (!isNaN(val)) basePrices.push(val);
                    }
                  });
                }
                // Fallback to minimumBudget/maximumBudget if no BaseProjectPrice
                if (basePrices.length === 0) {
                  if (typeof property.minimumBudget === 'number' && !isNaN(property.minimumBudget)) basePrices.push(property.minimumBudget);
                  if (typeof property.maximumBudget === 'number' && !isNaN(property.maximumBudget)) basePrices.push(property.maximumBudget);
                  if (typeof property['Min Budget'] === 'number' && !isNaN(property['Min Budget'])) basePrices.push(property['Min Budget']);
                  if (typeof property['Max Budget'] === 'number' && !isNaN(property['Max Budget'])) basePrices.push(property['Max Budget']);
                  if (typeof property.BaseProjectPrice === 'number' && !isNaN(property.BaseProjectPrice)) basePrices.push(property.BaseProjectPrice);
                  if (typeof property.price === 'number' && !isNaN(property.price)) basePrices.push(property.price);
                }
                let priceDisplay = 'Price not available';
                if (basePrices.length > 0) {
                  const min = Math.min(...basePrices);
                  const max = Math.max(...basePrices);
                  if (min === max) {
                    priceDisplay = formatPriceRange(min, min);
                  } else {
                    priceDisplay = formatPriceRange(min, max);
                  }
                }
                // Best value logic remains the same
                const avgPrice = basePrices.length > 0 ? (Math.min(...basePrices) + Math.max(...basePrices)) / 2 : 0;
                const bestPriceIndex = getBestProperty(selectedProperties, (p) => {
                  let prices: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null && 'BaseProjectPrice' in conf) {
                        const val = Number(conf.BaseProjectPrice);
                        if (!isNaN(val)) prices.push(val);
                      }
                    });
                  }
                  if (prices.length === 0) {
                    if (typeof p.minimumBudget === 'number' && !isNaN(p.minimumBudget)) prices.push(p.minimumBudget);
                    if (typeof p.maximumBudget === 'number' && !isNaN(p.maximumBudget)) prices.push(p.maximumBudget);
                    if (typeof p['Min Budget'] === 'number' && !isNaN(p['Min Budget'])) prices.push(p['Min Budget']);
                    if (typeof p['Max Budget'] === 'number' && !isNaN(p['Max Budget'])) prices.push(p['Max Budget']);
                    if (typeof p.BaseProjectPrice === 'number' && !isNaN(p.BaseProjectPrice)) prices.push(p.BaseProjectPrice);
                    if (typeof p.price === 'number' && !isNaN(p.price)) prices.push(p.price);
                  }
                  return prices.length > 0 ? (Math.min(...prices) + Math.max(...prices)) / 2 : 0;
                }, true); // lower is better for price
                const isBest = index === bestPriceIndex && priceDisplay !== 'Price not available';
                const isWorst = selectedProperties.length > 1 && !isBest && avgPrice === Math.max(...selectedProperties.map(p => {
                  let prices: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null && 'BaseProjectPrice' in conf) {
                        const val = Number(conf.BaseProjectPrice);
                        if (!isNaN(val)) prices.push(val);
                      }
                    });
                  }
                  if (prices.length === 0) {
                    if (typeof p.minimumBudget === 'number' && !isNaN(p.minimumBudget)) prices.push(p.minimumBudget);
                    if (typeof p.maximumBudget === 'number' && !isNaN(p.maximumBudget)) prices.push(p.maximumBudget);
                    if (typeof p['Min Budget'] === 'number' && !isNaN(p['Min Budget'])) prices.push(p['Min Budget']);
                    if (typeof p['Max Budget'] === 'number' && !isNaN(p['Max Budget'])) prices.push(p['Max Budget']);
                    if (typeof p.BaseProjectPrice === 'number' && !isNaN(p.BaseProjectPrice)) prices.push(p.BaseProjectPrice);
                    if (typeof p.price === 'number' && !isNaN(p.price)) prices.push(p.price);
                  }
                  return prices.length > 0 ? (Math.min(...prices) + Math.max(...prices)) / 2 : 0;
                }));
                return (
                  <div key={property.id || property._id} className="text-center p-4 rounded-lg bg-white border border-gray-200">
                    <div className="flex items-center justify-center">
                      <span className="font-bold text-lg text-blue-600">
                        {priceDisplay}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Price per sq ft */}
            <div className="grid items-center py-6 px-6 bg-gradient-to-r from-blue-50 to-indigo-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-blue-900 flex items-center">
                <IndianRupee className="w-5 h-5 mr-2 text-blue-600" />
                Price/sq ft
              </div>
              {selectedProperties.map((property, index) => {
                let priceSqftArr: number[] = [];
                const configs = property.configurations || property.Configurations;
                if (Array.isArray(configs)) {
                  configs.forEach((conf: any) => {
                    if (typeof conf === 'object' && conf !== null) {
                      const val = conf.Price_per_sft || conf.price_per_sft || conf.PricePerSqft || conf.pricePerSqft;
                      if (typeof val === 'number' && !isNaN(val)) priceSqftArr.push(val);
                    }
                  });
                }
                if (priceSqftArr.length === 0) {
                  // Prioritize PriceSheet field first
                  if (typeof property.PriceSheet === 'number' && !isNaN(property.PriceSheet)) {
                    priceSqftArr.push(property.PriceSheet);
                  } else if (property.PriceSheet && Array.isArray(property.PriceSheet) && property.PriceSheet.length > 0) {
                    // Handle PriceSheet as array - take first valid number
                    const firstPrice = parseFloat(property.PriceSheet[0]);
                    if (!isNaN(firstPrice)) {
                      priceSqftArr.push(firstPrice);
                    }
                  } else if (typeof property.PriceSheet === 'string') {
                    // Handle PriceSheet as string - could be comma-separated or single value
                    const cleanStr = property.PriceSheet.replace(/[^\d.,]/g, ''); // Remove non-numeric except dots and commas
                    const parsedPrice = parseFloat(cleanStr);
                    if (!isNaN(parsedPrice)) {
                      priceSqftArr.push(parsedPrice);
                    }
                  }

                  // Then try other price per sqft fields
                  if (priceSqftArr.length === 0) {
                    if (typeof property.Price_per_sft === 'number' && !isNaN(property.Price_per_sft)) priceSqftArr.push(property.Price_per_sft);
                    if (typeof property.price_per_sft === 'number' && !isNaN(property.price_per_sft)) priceSqftArr.push(property.price_per_sft);
                    if (typeof property.pricePerSqft === 'number' && !isNaN(property.pricePerSqft)) priceSqftArr.push(property.pricePerSqft);
                  }
                }
                let priceSqftDisplay = 'N/A';
                if (priceSqftArr.length > 0) {
                  const min = Math.min(...priceSqftArr);
                  const max = Math.max(...priceSqftArr);
                  if (min === max) {
                    priceSqftDisplay = `${min.toLocaleString('en-IN')}/sq.ft.`;
                  } else {
                    priceSqftDisplay = `${min.toLocaleString('en-IN')}/sq.ft. - ${max.toLocaleString('en-IN')}/sq.ft.`;
                  }
                }
                // Determine best and highest
                let avg = 0;
                if (priceSqftArr.length > 0) {
                  avg = (Math.min(...priceSqftArr) + Math.max(...priceSqftArr)) / 2;
                }
                // Calculate all averages for comparison
                const allAverages = selectedProperties.map(p => {
                  let arr: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null) {
                        const val = conf.Price_per_sft || conf.price_per_sft || conf.PricePerSqft || conf.pricePerSqft;
                        if (typeof val === 'number' && !isNaN(val)) arr.push(val);
                      }
                    });
                  }
                  if (arr.length === 0) {
                    // Prioritize PriceSheet field first
                    if (typeof p.PriceSheet === 'number' && !isNaN(p.PriceSheet)) {
                      arr.push(p.PriceSheet);
                    } else if (p.PriceSheet && Array.isArray(p.PriceSheet) && p.PriceSheet.length > 0) {
                      const firstPrice = parseFloat(p.PriceSheet[0]);
                      if (!isNaN(firstPrice)) arr.push(firstPrice);
                    } else if (typeof p.PriceSheet === 'string') {
                      const parsedPrice = parseFloat(p.PriceSheet);
                      if (!isNaN(parsedPrice)) arr.push(parsedPrice);
                    }

                    // Then try other fields
                    if (arr.length === 0) {
                      if (typeof p.Price_per_sft === 'number' && !isNaN(p.Price_per_sft)) arr.push(p.Price_per_sft);
                      if (typeof p.price_per_sft === 'number' && !isNaN(p.price_per_sft)) arr.push(p.price_per_sft);
                      if (typeof p.pricePerSqft === 'number' && !isNaN(p.pricePerSqft)) arr.push(p.pricePerSqft);
                    }
                  }
                  return arr.length > 0 ? (Math.min(...arr) + Math.max(...arr)) / 2 : Infinity;
                });

                // Check if there are duplicate values (same price per sqft)
                const hasDuplicates = allAverages.filter(avgVal => avgVal === avg && avgVal !== Infinity).length > 1;

                const bestIndex = getBestProperty(selectedProperties, (p) => {
                  let arr: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null) {
                        const val = conf.Price_per_sft || conf.price_per_sft || conf.PricePerSqft || conf.pricePerSqft;
                        if (typeof val === 'number' && !isNaN(val)) arr.push(val);
                      }
                    });
                  }
                  if (arr.length === 0) {
                    // Prioritize PriceSheet field first
                    if (typeof p.PriceSheet === 'number' && !isNaN(p.PriceSheet)) {
                      arr.push(p.PriceSheet);
                    } else if (p.PriceSheet && Array.isArray(p.PriceSheet) && p.PriceSheet.length > 0) {
                      const firstPrice = parseFloat(p.PriceSheet[0]);
                      if (!isNaN(firstPrice)) arr.push(firstPrice);
                    } else if (typeof p.PriceSheet === 'string') {
                      const parsedPrice = parseFloat(p.PriceSheet);
                      if (!isNaN(parsedPrice)) arr.push(parsedPrice);
                    }

                    // Then try other fields
                    if (arr.length === 0) {
                      if (typeof p.Price_per_sft === 'number' && !isNaN(p.Price_per_sft)) arr.push(p.Price_per_sft);
                      if (typeof p.price_per_sft === 'number' && !isNaN(p.price_per_sft)) arr.push(p.price_per_sft);
                      if (typeof p.pricePerSqft === 'number' && !isNaN(p.pricePerSqft)) arr.push(p.pricePerSqft);
                    }
                  }
                  return arr.length > 0 ? (Math.min(...arr) + Math.max(...arr)) / 2 : Infinity;
                }, true); // lower is better (correct logic for price per sqft)
                const isBest = !hasDuplicates && index === bestIndex && priceSqftArr.length > 0;
                const isHighest = !hasDuplicates && selectedProperties.length > 1 && !isBest && avg === Math.max(...allAverages.filter(a => a !== Infinity));
                return (
                  <div key={property.id || property._id} className="text-center p-3">
                    <span className={`inline-flex items-center justify-center w-full font-semibold rounded-full shadow-md px-6 py-2 text-base border ring-1 ring-inset ring-white/40 ${isBest
                      ? 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border-green-300 ring-2 ring-green-400'
                      : isHighest
                        ? 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border-red-300 ring-2 ring-red-400'
                        : 'bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border-blue-200'
                      }`} style={{ boxShadow: '0 2px 8px 0 rgba(30,64,175,0.08), 0 1.5px 0 0 #fff inset' }}>
                      <IndianRupee className={`w-4 h-4 mr-2 ${isBest ? 'text-green-600' : isHighest ? 'text-red-600' : 'text-blue-400'}`} />
                      {priceSqftDisplay}
                      {isBest && <Crown className="w-4 h-4 ml-2 text-green-600" />}
                      {isHighest && <ArrowUp className="w-4 h-4 ml-2 text-red-600" />}
                    </span>

                  </div>
                );
              })}
            </div>

            {/* Size Range */}
            <div className="grid items-center py-6 px-6 bg-gradient-to-r from-blue-50 to-indigo-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-blue-900 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="2" rx="1" /><rect x="7" y="7" width="2" height="2" rx="1" /><rect x="15" y="15" width="2" height="2" rx="1" /></svg>
                Size Range
              </div>
              {selectedProperties.map((property, index) => {
                let sizes: number[] = [];
                const configs = property.configurations || property.Configurations;
                console.log(`[DEBUG Size] Property ${property.projectName || property.ProjectName} configs:`, configs);
                if (Array.isArray(configs)) {
                  configs.forEach((conf: any) => {
                    if (typeof conf === 'object' && conf !== null) {
                      // Prioritize sizeRange field and handle both string and number types
                      const sizeValue = conf.sizeRange || conf.size || conf.area || conf.Size || conf.superBuiltupArea;
                      console.log(`[DEBUG Size] Found sizeValue:`, sizeValue, typeof sizeValue);
                      if (typeof sizeValue === 'number' && !isNaN(sizeValue)) {
                        sizes.push(sizeValue);
                      } else if (typeof sizeValue === 'string') {
                        const parsedSize = parseFloat(sizeValue.replace(/[^\d.]/g, ''));
                        if (!isNaN(parsedSize) && parsedSize > 0) {
                          console.log(`[DEBUG Size] Parsed string size: ${parsedSize}`);
                          sizes.push(parsedSize);
                        }
                      }
                    }
                  });
                }
                console.log(`[DEBUG Size] Final sizes array:`, sizes);
                if (sizes.length === 0) {
                  const fallback = property.minSizeSqft || property.area || property.Size;
                  if (typeof fallback === 'number' && !isNaN(fallback)) sizes.push(fallback);
                }
                let sizeDisplay = 'N/A';
                if (sizes.length > 0) {
                  const min = Math.min(...sizes);
                  const max = Math.max(...sizes);
                  if (min === max) {
                    sizeDisplay = `${min} sq ft`;
                  } else {
                    sizeDisplay = `${min} - ${max} sq ft`;
                  }
                }
                let avg = 0;
                if (sizes.length > 0) {
                  avg = (Math.min(...sizes) + Math.max(...sizes)) / 2;
                }
                // Calculate all averages for size comparison
                const allSizeAverages = selectedProperties.map(p => {
                  let arr: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null) {
                        const sizeValue = conf.sizeRange || conf.size || conf.area || conf.Size || conf.superBuiltupArea;
                        if (typeof sizeValue === 'number' && !isNaN(sizeValue)) {
                          arr.push(sizeValue);
                        } else if (typeof sizeValue === 'string') {
                          const parsedSize = parseFloat(sizeValue.replace(/[^\d.]/g, ''));
                          if (!isNaN(parsedSize) && parsedSize > 0) {
                            arr.push(parsedSize);
                          }
                        }
                      }
                    });
                  }
                  if (arr.length === 0) {
                    const fallback = p.minSizeSqft || p.area || p.Size;
                    if (typeof fallback === 'number' && !isNaN(fallback)) arr.push(fallback);
                  }
                  return arr.length > 0 ? (Math.min(...arr) + Math.max(...arr)) / 2 : 0;
                });

                // Check if there are duplicate values (same size)
                const hasSizeDuplicates = allSizeAverages.filter(avgVal => avgVal === avg && avgVal !== 0).length > 1;

                const bestIndex = getBestProperty(selectedProperties, (p) => {
                  let arr: number[] = [];
                  const cs = p.configurations || p.Configurations;
                  if (Array.isArray(cs)) {
                    cs.forEach((conf: any) => {
                      if (typeof conf === 'object' && conf !== null) {
                        const sizeValue = conf.sizeRange || conf.size || conf.area || conf.Size || conf.superBuiltupArea;
                        if (typeof sizeValue === 'number' && !isNaN(sizeValue)) {
                          arr.push(sizeValue);
                        } else if (typeof sizeValue === 'string') {
                          const parsedSize = parseFloat(sizeValue.replace(/[^\d.]/g, ''));
                          if (!isNaN(parsedSize) && parsedSize > 0) {
                            arr.push(parsedSize);
                          }
                        }
                      }
                    });
                  }
                  if (arr.length === 0) {
                    const fallback = p.minSizeSqft || p.area || p.Size;
                    if (typeof fallback === 'number' && !isNaN(fallback)) arr.push(fallback);
                  }
                  return arr.length > 0 ? (Math.min(...arr) + Math.max(...arr)) / 2 : 0;
                }, true); // lower is better (now green for smaller sizes)
                const isBest = !hasSizeDuplicates && index === bestIndex && sizes.length > 0;
                const isLargest = !hasSizeDuplicates && selectedProperties.length > 1 && !isBest && avg === Math.max(...allSizeAverages.filter(a => a > 0));
                return (
                  <div key={property.id || property._id} className="text-center p-3">
                    <span className="inline-flex items-center justify-center w-full font-semibold rounded-full shadow-md px-6 py-2 text-base border ring-1 ring-inset ring-white/40 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border-blue-200" style={{ boxShadow: '0 2px 8px 0 rgba(30,64,175,0.08), 0 1.5px 0 0 #fff inset' }}>
                      <svg className="w-4 h-4 mr-2 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="2" rx="1" /><rect x="7" y="7" width="2" height="2" rx="1" /><rect x="15" y="15" width="2" height="2" rx="1" /></svg>
                      {sizeDisplay}
                    </span>

                  </div>
                );
              })}
            </div>

            {/* Configurations */}
            <div className="grid items-center py-5 px-6 bg-gradient-to-r from-purple-50 to-pink-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <Building className="w-5 h-5 mr-2 text-purple-600" />
                Configurations
              </div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                  <span className="font-bold text-purple-700 bg-purple-100 px-3 py-1 rounded-full text-sm">
                    {(() => {
                      const conf = property.Configurations || property.configurations;
                      if (!conf) return 'N/A';
                      let uniqueConfigs: string[] = [];
                      if (typeof conf === 'string') {
                        uniqueConfigs = conf.split(',').map(c => c.trim().toUpperCase());
                      } else if (Array.isArray(conf)) {
                        uniqueConfigs = conf.map(c => typeof c === 'string' ? c.toUpperCase() : (c?.type ? String(c.type).toUpperCase() : ''));
                      } else if (typeof conf === 'object') {
                        if (conf.type) uniqueConfigs = [String(conf.type).toUpperCase()];
                        else uniqueConfigs = [JSON.stringify(conf)];
                      }
                      // Remove empty and duplicate values
                      uniqueConfigs = Array.from(new Set(uniqueConfigs.filter(Boolean)));
                      return uniqueConfigs.join(', ');
                    })()}
                  </span>
                </div>
              ))}
            </div>

            {/* Property Type */}
            <div className="grid items-center py-5 px-6 bg-gradient-to-r from-indigo-50 to-blue-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <Building className="w-5 h-5 mr-2 text-indigo-600" />
                Property Type
              </div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                  <span className="font-bold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full text-sm">
                    {property.PropertyType || 'Apartment'}
                  </span>
                </div>
              ))}
            </div>

            {/* Location Row */}
            <div className="grid items-center py-6 px-6 bg-gradient-to-r from-blue-50 to-indigo-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-blue-900 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-blue-600" />
                Location
              </div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center p-3">
                  <span className="inline-flex items-center justify-center w-full font-semibold text-blue-800 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full shadow-md px-6 py-2 text-base border border-blue-200 ring-1 ring-inset ring-white/40" style={{ boxShadow: '0 2px 8px 0 rgba(30,64,175,0.08), 0 1.5px 0 0 #fff inset' }}>
                    <MapPin className="w-4 h-4 mr-2 text-blue-400" />
                    {property.Area || property.Location || property.location || 'N/A'}
                  </span>
                </div>
              ))}
            </div>

            {/* RERA Status */}
            <div className="grid items-center py-5 px-6 bg-gradient-to-r from-green-50 to-emerald-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <Shield className="w-5 h-5 mr-2 text-green-600" />
                RERA Status
              </div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                  <span className="inline-flex items-center text-green-600 font-bold bg-green-100 px-4 py-2 rounded-full">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approved
                  </span>
                </div>
              ))}
            </div>

            {/* RERA Number */}
            <div className="grid items-center py-5 px-6 bg-gradient-to-r from-slate-50 to-gray-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <Shield className="w-5 h-5 mr-2 text-slate-600" />
                RERA Number
              </div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                  <span className="font-mono text-slate-700 bg-slate-100 px-2 py-1 rounded text-xs">
                    {property.RERA_Number || property['RERA_Number'] || property.reraNumber || 'N/A'}
                  </span>
                </div>
              ))}
            </div>



            {/* Possession */}
            <div className="grid items-center py-5 px-6 bg-gradient-to-r from-green-50 to-emerald-50" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-semibold text-gray-900 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                Possession
              </div>
              {selectedProperties.map((property, index) => {
                // Try to fetch the actual possession date from various fields
                const possessionRaw = property.Possession_Date || property.Possession_date || property.PossessionDate || property.possessionDate || property['Possession_Date'] || property['Possession_date'] || property['PossessionDate'];
                let formattedDate = 'TBD';
                if (possessionRaw && typeof possessionRaw === 'string') {
                  // Handle RTM (Ready to Move)
                  if (possessionRaw.toUpperCase() === 'RTM') {
                    formattedDate = 'Ready to Move';
                  } else {
                    // Try to parse DD/MM/YY format (with slashes)
                    const parts = possessionRaw.split('/');
                    if (parts.length === 3) {
                      // DD/MM/YY
                      const day = parseInt(parts[0], 10);
                      const month = parseInt(parts[1], 10);
                      let year = parseInt(parts[2], 10);
                      // Convert 2-digit year to 4-digit (assuming 20XX for years < 50, 19XX for years >= 50)
                      if (year < 50) {
                        year = 2000 + year;
                      } else if (year < 100) {
                        year = 1900 + year;
                      }
                      if (!isNaN(day) && !isNaN(month) && !isNaN(year) && month >= 1 && month <= 12) {
                        formattedDate = `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]} ${year}`;
                      }
                    } else {
                      // Fallback for other formats
                      formattedDate = possessionRaw;
                    }
                  }
                }

                // Helper function to parse date and convert to comparable number
                const parseDate = (dateStr: string): number => {
                  if (!dateStr || typeof dateStr !== 'string') return 999999; // Far future for invalid dates

                  // RTM is the earliest (priority)
                  if (dateStr.toUpperCase() === 'RTM') return 0;

                  // Parse DD/MM/YY format
                  const parts = dateStr.split('/');
                  if (parts.length === 3) {
                    const day = parseInt(parts[0], 10);
                    const month = parseInt(parts[1], 10);
                    let year = parseInt(parts[2], 10);

                    // Convert 2-digit year to 4-digit
                    if (year < 50) {
                      year = 2000 + year;
                    } else if (year < 100) {
                      year = 1900 + year;
                    }

                    if (!isNaN(day) && !isNaN(month) && !isNaN(year) && month >= 1 && month <= 12) {
                      // Return YYYYMM format for easy comparison (earlier dates = smaller numbers)
                      return year * 100 + month;
                    }
                  }

                  return 999999; // Default for unparseable dates
                };

                // Calculate all possession dates for comparison
                const allPossessionDates = selectedProperties.map(p => {
                  const date = p.Possession_Date || p.Possession_date || p.PossessionDate || p.possessionDate || p['Possession_Date'] || p['Possession_date'] || p['PossessionDate'];
                  return parseDate(date);
                });

                // Check if there are duplicate possession dates
                const currentParsedDate = parseDate(possessionRaw);
                const hasPossessionDuplicates = allPossessionDates.filter(dateVal => dateVal === currentParsedDate && dateVal !== 999999).length > 1;

                const bestDateIndex = getBestProperty(selectedProperties, (p) => {
                  const date = p.Possession_Date || p.Possession_date || p.PossessionDate || p.possessionDate || p['Possession_Date'] || p['Possession_date'] || p['PossessionDate'];
                  return parseDate(date);
                }, true); // true = lower is better (earlier date)
                const isBest = !hasPossessionDuplicates && index === bestDateIndex && formattedDate !== 'TBD';
                return (
                  <div key={property.id || property._id} className={`text-center p-3 rounded-lg transition-all ${isBest ? 'bg-green-100 border-2 border-green-300' : 'bg-white border border-gray-200'
                    }`}>
                    <div className="flex items-center justify-center">
                      <span className={`font-bold ${isBest ? 'text-green-700' : 'text-gray-900'
                        }`}>
                        {formattedDate}
                      </span>
                      <ComparisonIndicator isBest={isBest} isWorst={false} />
                    </div>

                  </div>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="grid items-center py-6 px-6" style={{ gridTemplateColumns: `280px repeat(${selectedProperties.length}, 1fr)` }}>
              <div className="font-medium text-gray-900">Actions</div>
              {selectedProperties.map((property) => (
                <div key={property.id || property._id} className="text-center space-y-2 px-2">
                  <button
                    onClick={() => handleViewDetails(property)}
                    className="w-full bg-blue-600 text-white py-2 px-3 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleWhatsApp(property)}
                    className="w-full bg-green-600 text-white py-2 px-3 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    WhatsApp
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {selectedProperties.length === 0 && (
        <div className="text-center py-12">
          <Building className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Properties Selected</h3>
          <p className="text-gray-600">Search and add properties above to start comparing them.</p>
        </div>
      )}
    </Container>
  );
}