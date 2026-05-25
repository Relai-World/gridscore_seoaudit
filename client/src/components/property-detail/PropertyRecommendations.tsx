import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Loader2, ArrowRight, MapPin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import { Card } from '@/components/ui/card';
import { formatProjectName, formatBuilderName } from '@/utils/nameFormatter';
import PropertyImage from '@/components/property/PropertyImage';
import { supabaseClient } from '@/lib/supabaseClient';
import { getPropertyLinkUrl } from '@/utils/seoUtils';

interface PropertyRecommendationsProps {
    currentProperty: any;
    latitude: number;
    longitude: number;
}

export default function PropertyRecommendations({ currentProperty }: PropertyRecommendationsProps) {
    const [, setLocation] = useLocation();

    // Calculate budget range from current property (+/- 30% for flexibility)
    const calculateBudgetRange = () => {
        // Try to get price from various possible fields
        let price = 0;
        
        // First try direct price fields
        if (currentProperty.price) {
            price = typeof currentProperty.price === 'number' ? currentProperty.price : parseInt(currentProperty.price, 10);
        } else if (currentProperty.BaseProjectPrice) {
            price = typeof currentProperty.BaseProjectPrice === 'number' ? currentProperty.BaseProjectPrice : parseInt(currentProperty.BaseProjectPrice, 10);
        } else if (currentProperty.baseprojectprice) {
            price = typeof currentProperty.baseprojectprice === 'number' ? currentProperty.baseprojectprice : parseInt(currentProperty.baseprojectprice, 10);
        }
        
        // If no direct price, try configurations array
        if (!price && currentProperty.configurations) {
            const configs = Array.isArray(currentProperty.configurations) 
                ? currentProperty.configurations 
                : (typeof currentProperty.configurations === 'string' 
                    ? JSON.parse(currentProperty.configurations) 
                    : []);
            
            if (configs.length > 0) {
                // Get the first configuration's price, or average if multiple
                const prices = configs
                    .map((cfg: any) => cfg.BaseProjectPrice || cfg.baseProjectPrice || 0)
                    .filter((p: number) => p > 0);
                
                if (prices.length > 0) {
                    price = prices.reduce((sum: number, p: number) => sum + p, 0) / prices.length;
                }
            }
        }
        
        if (!price || price === 0) {
            return { minPrice: null, maxPrice: null };
        }

        // Calculate +/- 30% range for similar budget properties
        const minPrice = Math.floor(price * 0.7); // 30% below
        const maxPrice = Math.ceil(price * 1.3);   // 30% above
        
        return { minPrice, maxPrice };
    };

    const { minPrice, maxPrice } = calculateBudgetRange();
    const currentPrice = currentProperty.price || currentProperty.BaseProjectPrice || 0;

    // Get location with robust fallbacks
    const locationName = currentProperty.AreaName ||
        currentProperty.location ||
        currentProperty.Location ||
        currentProperty.Area ||
        currentProperty.city ||
        currentProperty.City ||
        "Hyderabad"; // Default fallback to ensure we always show something

    // Fetch similar properties directly from Supabase MV (no Express backend)
    const { data, isLoading, error } = useQuery({
        queryKey: ['supabase-similar-properties', locationName],
        queryFn: async () => {
            // Try location-filtered query first for relevance
            if (locationName && locationName !== 'Hyderabad') {
                const { data: locRows } = await supabaseClient
                    .from('properties_hyderabad_projects_mvv')
                    .select('*')
                    .ilike('areaname', `%${locationName}%`)
                    .limit(30);

                if (locRows && locRows.length > 5) {
                    return { properties: locRows };
                }
            }

            // Fallback: fetch a broader set
            const { data: rows, error: err } = await supabaseClient
                .from('properties_hyderabad_projects_mvv')
                .select('*')
                .limit(50);

            if (err) {
                console.error('Failed to fetch similar properties:', err);
                return { properties: [] };
            }
            return { properties: rows || [] };
        },
        enabled: !!locationName,
        staleTime: 10 * 60 * 1000,
    });

    if (error) {
        console.error('PropertyRecommendations Query Error:', error);
    }

    // Filter and rank properties client-side
    const recommendations = (data?.properties || [])
        .filter((p: any) => {
            // Exclude current property
            const pProjectName = (p.projectname || p.projectName || p.ProjectName || '').toLowerCase().trim();
            const pBuilderName = (p.buildername || p.builderName || p.BuilderName || '').toLowerCase().trim();
            
            const currentProjectName = (currentProperty.projectName || currentProperty.ProjectName || currentProperty.projectname || '').toLowerCase().trim();
            const currentBuilderName = (currentProperty.builderName || currentProperty.BuilderName || currentProperty.buildername || '').toLowerCase().trim();
            
            if (pProjectName === currentProjectName && pBuilderName === currentBuilderName) {
                return false;
            }
            
            // Exclude by ID
            const pId = p.project_id || p.id || p._id;
            const currentId = currentProperty.id || currentProperty._id || currentProperty.project_id;
            if (pId && currentId && String(pId) === String(currentId)) {
                return false;
            }
            
            return true;
        })
        // Deduplicate by ID
        .filter((p: any, index: number, self: any[]) =>
            index === self.findIndex((t: any) => {
                const tId = t.project_id || t.id || t._id;
                const pId = p.project_id || p.id || p._id;
                return String(tId) === String(pId);
            })
        )
        // Score and sort properties by relevance
        .map((p: any) => {
            let score = 0;
            
            // Location match bonus
            const pLocation = (p.areaname || p.AreaName || p.location || '').toLowerCase();
            const currentLocation = locationName.toLowerCase();
            if (pLocation.includes(currentLocation) || currentLocation.includes(pLocation)) {
                score += 10;
            }
            
            // Price similarity bonus - use price range if available
            if (currentPrice > 0) {
                const pMinPrice = p.min_budget || p.minimumBudget || 0;
                const pMaxPrice = p.max_budget || p.maximumBudget || 0;
                const pPrice = p.min_budget || p.BaseProjectPrice || (pMinPrice > 0 ? pMinPrice : 0);
                
                if (pPrice > 0 || (pMinPrice > 0 && pMaxPrice > 0)) {
                    // Use average of min/max if range is available
                    const avgPrice = (pMinPrice > 0 && pMaxPrice > 0) 
                        ? (pMinPrice + pMaxPrice) / 2 
                        : pPrice;
                    
                    if (avgPrice > 0) {
                        const priceDiff = Math.abs(avgPrice - currentPrice) / currentPrice;
                        if (priceDiff <= 0.3) score += 5; // Within 30%
                        else if (priceDiff <= 0.5) score += 2; // Within 50%
                        
                        // Bonus if within calculated budget range
                        if (minPrice && maxPrice) {
                            // Check if price range overlaps with budget range
                            const priceOverlaps = (pMinPrice > 0 && pMaxPrice > 0)
                                ? !(pMaxPrice < minPrice || pMinPrice > maxPrice)
                                : (avgPrice >= minPrice && avgPrice <= maxPrice);
                            
                            if (priceOverlaps) {
                                score += 3;
                            }
                        }
                    }
                }
            }
            
            return { ...p, _relevanceScore: score };
        })
        // Sort by relevance score (highest first), then by price similarity
        .sort((a: any, b: any) => {
            if (b._relevanceScore !== a._relevanceScore) {
                return b._relevanceScore - a._relevanceScore;
            }
            if (!currentPrice) return 0;
            const priceA = a.price || a.BaseProjectPrice || 0;
            const priceB = b.price || b.BaseProjectPrice || 0;
            return Math.abs(priceA - currentPrice) - Math.abs(priceB - currentPrice);
        })
        .slice(0, 10) // Limit to 10 similar properties
        .map(({ _relevanceScore, ...p }) => p); // Remove the score field

    // Helper to format price
    const formatPrice = (price: number | string) => {
        if (!price) return 'Price on Request';
        const numPrice = typeof price === 'string' ? parseFloat(price) : price;
        if (isNaN(numPrice)) return 'Price on Request';

        if (numPrice >= 10000000) {
            return `₹${(numPrice / 10000000).toFixed(2)} Cr`;
        } else if (numPrice >= 100000) {
            return `₹${(numPrice / 100000).toFixed(2)} L`;
        }
        return `₹${numPrice.toLocaleString()}`;
    };

    // Get price range or single price
    const getPriceDisplay = (property: any) => {
        if (property.min_budget && property.max_budget) {
            return `${formatPrice(property.min_budget)} - ${formatPrice(property.max_budget)}`;
        }
        if (property.minimumBudget && property.maximumBudget) {
            return `${formatPrice(property.minimumBudget)} - ${formatPrice(property.maximumBudget)}`;
        }
        // Try to get price from configurations
        if (property.configurations) {
            const configs = Array.isArray(property.configurations) 
                ? property.configurations 
                : (typeof property.configurations === 'string' 
                    ? JSON.parse(property.configurations) 
                    : []);
            if (configs.length > 0) {
                const prices = configs
                    .map((cfg: any) => cfg.BaseProjectPrice || cfg.baseProjectPrice || 0)
                    .filter((p: number) => p > 0);
                if (prices.length > 0) {
                    const minP = Math.min(...prices);
                    const maxP = Math.max(...prices);
                    if (minP === maxP) {
                        return formatPrice(minP);
                    }
                    return `${formatPrice(minP)} - ${formatPrice(maxP)}`;
                }
            }
        }
        return formatPrice(property.price || property.Price || property.minimumBudget || property.BaseProjectPrice);
    };

    // Calculate rating (using GRID Score if available, otherwise default)
    const getRating = (property: any) => {
        const score = property.grid_score ?? property.GRID_Score;
        if (score && typeof score === 'number') {
            return score.toFixed(1);
        }
        return '7.5';
    };

    return (
        <div className="relative my-8">
            {/* Header - Always visible */}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Similar Properties</h2>
                <button
                    onClick={() => setLocation('/properties-hyderabad')}
                    className="text-[#3350a3] hover:text-[#2a428a] font-semibold flex items-center gap-1 transition-colors"
                >
                    View All <ArrowRight className="w-4 h-4" />
                </button>
            </div>

            {/* Loading State */}
            {isLoading && (
                <div className="flex justify-center p-8">
                    <Loader2 className="animate-spin text-[#3350a3]" />
                </div>
            )}

            {/* No Results State */}
            {!isLoading && recommendations.length === 0 && (
                <div className="text-center p-8 text-gray-500">
                    <p>No similar properties found at the moment.</p>
                </div>
            )}

            {/* Carousel - Only show if we have recommendations */}
            {!isLoading && recommendations.length > 0 && (

            <Carousel
                opts={{
                    align: "start",
                    loop: true,
                }}
                className="w-full py-4 px-12 relative"
            >
                <CarouselContent className="-ml-4">
                    {recommendations.map((property: any, index: number) => (
                        <CarouselItem key={property.project_id || property.id || property._id || `recommendation-${index}`} className="pl-4 md:basis-1/2 lg:basis-1/3">
                            <Card 
                                className="overflow-hidden border border-gray-200 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer h-full flex flex-col"
                                onClick={() => {
                                    const propForUrl = {
                                        id: property.project_id || property.id || property._id,
                                        ProjectName: property.projectname || property.ProjectName || property.projectName || '',
                                    };
                                    setLocation(getPropertyLinkUrl(propForUrl));
                                    window.scrollTo(0, 0);
                                }}
                            >
                                {/* Image Section */}
                                <div className="relative h-48 w-full overflow-hidden bg-gray-100">
                                    <PropertyImage
                                        images={property.images || []}
                                        propertyName={property.projectname || property.ProjectName || property.projectName || 'Property'}
                                        location={property.areaname || property.AreaName || property.location || 'Hyderabad'}
                                        builderName={property.buildername || property.BuilderName || property.builderName}
                                        alt={`${property.projectname || 'Property'} in ${property.areaname || 'Hyderabad'} by ${property.buildername || 'Expert Builder'}`}
                                        className="w-full h-full"
                                        imageClassName="object-cover"
                                        disableImageCarousel={true}
                                    />
                                    
                                    {/* Rating Badge - Top Left */}
                                    <div className="absolute top-3 left-3 bg-blue-600 text-white px-2.5 py-1 rounded-md flex items-center gap-1 shadow-lg">
                                        <Star className="w-3.5 h-3.5 fill-current" />
                                        <span className="text-sm font-bold">{getRating(property)}</span>
                                    </div>
                                </div>

                                {/* Content Section */}
                                <div className="p-4 flex-1 flex flex-col">
                                    {/* Property Name */}
                                    <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-1">
                                        {formatProjectName(property.projectname || property.ProjectName || property.projectName || "Unnamed Project")}
                                    </h3>
                                    
                                    {/* Developer Name */}
                                    <p className="text-sm text-gray-600 mb-2">
                                        • by {formatBuilderName(property.buildername || property.BuilderName || property.builderName || "Unknown Builder")}
                                    </p>
                                    
                                    {/* Price Range */}
                                    <p className="text-base font-semibold text-gray-900 mb-2">
                                        {getPriceDisplay(property)}
                                    </p>
                                    
                                    {/* Location */}
                                    <div className="flex items-center gap-1.5 text-gray-600 mb-4">
                                        <MapPin className="w-4 h-4 text-gray-500" />
                                        <span className="text-sm">{property.areaname || property.AreaName || property.location || "Location Not Available"}</span>
                                    </div>

                                    {/* View Details Button */}
                                    <Button
                                        className="w-full bg-[#3350a3] hover:bg-[#284080] text-white font-semibold mt-auto"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const propForUrl = {
                                                id: property.project_id || property.id || property._id,
                                                ProjectName: property.projectname || property.ProjectName || property.projectName || '',
                                            };
                                            setLocation(getPropertyLinkUrl(propForUrl));
                                            window.scrollTo(0, 0);
                                        }}
                                    >
                                        View Details
                                    </Button>
                                </div>
                            </Card>
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 h-10 w-10 border-none bg-white/90 backdrop-blur-md shadow-xl hover:bg-white hover:scale-110 text-gray-800 hover:text-[#3350a3] transition-all duration-300 z-20 rounded-full" />
                <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 h-10 w-10 border-none bg-white/90 backdrop-blur-md shadow-xl hover:bg-white hover:scale-110 text-gray-800 hover:text-[#3350a3] transition-all duration-300 z-20 rounded-full" />
            </Carousel>
            )}
        </div>
    );
}