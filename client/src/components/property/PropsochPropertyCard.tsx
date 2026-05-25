import React from 'react';
import { useLocation } from 'wouter';
import { MapPin, ArrowRightLeft, Check } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import PropertyImage from '@/components/property/PropertyImage';
import { formatProjectName, formatBuilderName } from '@/utils/nameFormatter';
import { usePropertyComparison } from '@/context/PropertyComparisonContext';

interface PropsochPropertyCardProps {
    property: any;
    onClick: () => void;
    disableImageCarousel?: boolean;
}

export default function PropsochPropertyCard({ property, onClick, disableImageCarousel }: PropsochPropertyCardProps) {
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
    const getPriceDisplay = () => {
        if (property.minPrice && property.maxPrice) {
            return `${formatPrice(property.minPrice)} - ${formatPrice(property.maxPrice)}`;
        }
        if (property.minimumBudget && property.maximumBudget) {
            return `${formatPrice(property.minimumBudget)} - ${formatPrice(property.maximumBudget)}`;
        }
        return formatPrice(property.price || property.Price || property.minimumBudget || property.BaseProjectPrice);
    };

    // Comparison Context
    const { addToCompare, removeFromCompare, isInCompare, selectedProperties } = usePropertyComparison();
    const isCompared = isInCompare(property.id || property._id);
    const [, setLocation] = useLocation();

    const handleCompareClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isCompared) {
            removeFromCompare(property.id || property._id);
        } else {
            addToCompare(property);
            // If we already have at least 1 property and are adding another, redirect to comparison page
            if (selectedProperties.length >= 1) {
                setLocation('/compare-properties');
            }
        }
    };

    return (
        <div className="h-full cursor-pointer group perspective-1000" onClick={onClick}>
            <Card className="h-full flex flex-col overflow-hidden border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 backdrop-blur-sm rounded-2xl group-hover:-translate-y-2">
                {/* Image Section */}
                <div className="relative h-72 w-full overflow-hidden">
                    <PropertyImage
                        images={property.images || []}
                        propertyName={property.ProjectName || property.projectName || 'Property'}
                        location={property.AreaName || property.location || 'Hyderabad'}
                        className="w-full h-full"
                        imageClassName="group-hover:scale-110 transition-transform duration-700"
                        disableImageCarousel={disableImageCarousel}
                    />

                    {/* Glass Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 pointer-events-none" />

                    {/* Badges Overlay */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
                        {property.GRID_Score && (
                            <div className="bg-white/90 backdrop-blur-md border border-white/40 text-[#3350a3] px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
                                <div className="w-2 h-2 rounded-full bg-[#3350a3]"></div>
                                {typeof property.GRID_Score === 'number' ? property.GRID_Score.toFixed(1) : property.GRID_Score}
                            </div>
                        )}
                        {property.constructionStatus === 'Ready to Move' && (
                            <div className="bg-green-500/80 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg border border-green-400/30">
                                Ready to Move
                            </div>
                        )}
                    </div>



                    {/* Project Info on Image */}
                    <div className="absolute bottom-0 left-0 right-0 p-5 text-white transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300 pointer-events-none">
                        <h3 className="text-2xl font-bold truncate tracking-tight mb-1 drop-shadow-md">
                            {formatProjectName(property.ProjectName || property.projectName || "Unnamed Project")}
                        </h3>
                        <p className="text-sm text-gray-200 truncate font-medium flex items-center gap-1 opacity-90">
                            <span className="w-1 h-1 bg-white rounded-full inline-block"></span>
                            by {formatBuilderName(property.BuilderName || property.builderName || "Unknown Builder")}
                        </p>
                    </div>
                </div>

                {/* Content Section */}
                <CardContent className="flex-1 p-5 flex flex-col justify-between relative bg-gradient-to-b from-white to-gray-50/50">
                    <div>
                        {/* Price & Location */}
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <p className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#3350a3] to-[#5572c7]">
                                    {getPriceDisplay()}
                                </p>
                                <div className="flex items-center gap-1.5 text-gray-500 mt-1">
                                    <MapPin className="h-3.5 w-3.5" />
                                    <span className="text-sm font-medium truncate max-w-[150px]">
                                        {property.AreaName || property.location || property.Area || "Location Not Available"}
                                    </span>
                                </div>
                            </div>
                        </div>


                    </div>
                </CardContent>

                {/* Footer Actions */}
                <CardFooter className="px-4 pb-4 pt-0 bg-gray-50/50 flex gap-2">
                    <Button
                        onClick={onClick}
                        className="flex-[1.2] h-10 rounded-xl bg-gradient-to-r from-[#3350a3] to-[#4a69bd] hover:from-[#2a428a] hover:to-[#3d58a3] text-white font-bold shadow-lg shadow-blue-900/20 hover:shadow-blue-900/30 transition-all duration-300 hover:scale-[1.02] text-sm whitespace-nowrap"
                    >
                        View Details
                    </Button>
                    <Button
                        variant={isCompared ? "default" : "outline"}
                        className={`flex-1 h-10 rounded-xl font-bold border transition-all duration-300 hover:scale-[1.02] text-sm relative overflow-hidden group/compare px-2 ${isCompared
                            ? "bg-gradient-to-r from-emerald-500 to-green-600 border-transparent text-white shadow-lg shadow-green-500/20"
                            : "bg-white border-blue-200 text-[#3350a3] hover:border-blue-300 hover:bg-blue-50 shadow-sm"
                            }`}
                        onClick={handleCompareClick}
                    >
                        <span className="relative z-10 flex items-center justify-center gap-1">
                            {isCompared ? (
                                <>
                                    <Check className="w-4 h-4" />
                                    Added
                                </>
                            ) : (
                                <>
                                    <ArrowRightLeft className="w-4 h-4" />
                                    Compare
                                </>
                            )}
                        </span>
                        {!isCompared && (
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-100/0 via-blue-100/30 to-blue-100/0 translate-x-[-100%] group-hover/compare:translate-x-[100%] transition-transform duration-1000" />
                        )}
                    </Button>
                </CardFooter>
            </Card >
        </div >
    );
}