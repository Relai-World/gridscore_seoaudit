import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Container from '@/components/ui/container';
import { getPropertyLinkUrl } from '@/utils/seoUtils';
import { 
  X, 
  Plus, 
  MapPin, 
  IndianRupee, 
  Building, 
  ArrowLeft,
  Scale
} from 'lucide-react';

export default function PropertyComparisonPage() {
  const [location, navigate] = useLocation();
  const [selectedProperties, setSelectedProperties] = useState<any[]>([]);
  const [showPropertySelector, setShowPropertySelector] = useState(false);

  // Get the initial property from URL parameter
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const initialPropertyId = urlParams.get('property');

  // Fetch all available properties for comparison (direct Supabase)
  const { data: allPropertiesData, isLoading } = useQuery({
    queryKey: ['supabase-all-properties-comparison'],
    queryFn: async () => {
      const { supabaseClient } = await import('@/lib/supabaseClient');
      const { data } = await supabaseClient
        .from('property_master_view')
        .select('*')
        .limit(200);
      return { properties: data || [] };
    },
  });

  useEffect(() => {
    if (allPropertiesData && (allPropertiesData as any).properties && initialPropertyId) {
      const initialProperty = (allPropertiesData as any).properties.find((p: any) => p.id.toString() === initialPropertyId);
      if (initialProperty && selectedProperties.length === 0) {
        setSelectedProperties([initialProperty]);
      }
    }
  }, [allPropertiesData, initialPropertyId, selectedProperties]);

  const addPropertyToComparison = (property: any) => {
    if (selectedProperties.length < 4) {
      setSelectedProperties([...selectedProperties, property]);
      setShowPropertySelector(false);
    }
  };

  const removePropertyFromComparison = (propertyId: number) => {
    setSelectedProperties(selectedProperties.filter(p => p.id !== propertyId));
  };

  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(1)} Cr`;
    } else if (price >= 100000) {
      return `₹${(price / 100000).toFixed(1)} Lac`;
    }
    return `₹${price.toLocaleString()}`;
  };

  const formatPriceRange = (min: number, max: number) => {
    return `${formatPrice(min)} - ${formatPrice(max)}`;
  };

  const availableProperties = (allPropertiesData && (allPropertiesData as any).properties) ? 
    (allPropertiesData as any).properties.filter((prop: any) => !selectedProperties.find(selected => selected.id === prop.id)) : [];

  return (
    <Container className="py-8 pt-24">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Button 
            variant="outline" 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Compare Properties</h1>
            <p className="text-gray-600">Compare up to 4 properties side by side</p>
          </div>
        </div>

        {/* Breadcrumbs */}
        <div className="text-sm text-gray-500">
          <span onClick={() => navigate("/")} className="hover:text-[#3350a3] cursor-pointer">Home</span> &gt;{' '}
          <span onClick={() => navigate("/properties")} className="hover:text-[#3350a3] cursor-pointer">Properties</span> &gt;{' '}
          <span className="text-[#3350a3]">Compare</span>
        </div>
      </div>

      {/* Unified Comparison Layout */}
      <Card className="overflow-hidden">
        {/* Section Headers */}
        <div className="bg-gray-50 border-b">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
            {selectedProperties.map((property) => (
              <div key={property.id} className="text-center relative">
                {/* Remove button */}
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-white/90 hover:bg-white z-10 rounded-full"
                  onClick={() => removePropertyFromComparison(property.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
                
                <div className="flex items-center justify-center mb-2">
                  <Building className="h-8 w-8 text-[#3350a3]" />
                </div>
                <h3 className="font-bold text-lg leading-tight">{property.ProjectName || property.projectName}</h3>
                <p className="text-sm text-gray-600">By {property.DeveloperName || property.developerName}</p>
              </div>
            ))}
            
            {/* Add Property Slots */}
            {Array.from({ length: 4 - selectedProperties.length }).map((_, index) => (
              <div key={`empty-header-${index}`} className="text-center">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex flex-col items-center gap-1 h-auto py-4 border-2 border-dashed border-gray-300 hover:border-[#4461b5] hover:bg-[#f0f3fa] w-full"
                  onClick={() => setShowPropertySelector(true)}
                >
                  <Plus className="h-6 w-6 text-gray-400" />
                  <span className="text-xs text-gray-600">Add Property</span>
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Property Parameters with Images */}
        <div className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Scale className="h-5 w-5 text-[#3350a3]" />
            <h3 className="font-semibold text-lg">Property Parameters</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {selectedProperties.map((property) => (
              <div key={`params-${property.id}`} className="space-y-3">
                {/* Property Image */}
                <div className="mb-3">
                  <div className="w-full h-32 bg-gray-100 rounded-lg overflow-hidden relative">
                    {property.images && property.images.length > 0 ? (
                      <img 
                        src={
                          property.images[0].startsWith('http://') || property.images[0].startsWith('https://')
                            ? property.images[0]
                            : '/fallback-property.jpg'
                        }
                        alt={property.ProjectName || property.projectName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`absolute inset-0 flex flex-col items-center justify-center ${property.images && property.images.length > 0 ? 'hidden' : ''}`}>
                      <Building className="h-8 w-8 text-gray-400 mb-1" />
                      <span className="text-gray-500 text-xs">No Image Available</span>
                    </div>
                  </div>
                </div>
                
                {/* Price Range Highlight */}
                <div className="bg-[#f0f3fa] rounded-lg p-4 text-center">
                  <p className="text-xl font-bold text-[#3350a3]">
                    {formatPriceRange(
                      property['Min Budget'] || property.minimumBudget || 0,
                      property['Max Budget'] || property.maximumBudget || 0
                    )}
                  </p>
                </div>
                
                {/* Parameter Details */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Size:</span>
                    <span className="font-semibold">
                      {property.MinSizeSqft || property.minSizeSqft || 0} - {property.MaxSizeSqft || property.maxSizeSqft || 0} sq ft
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price/sq ft:</span>
                    <span className="font-semibold">₹{(property['Project Price per SFT'] || property.pricePerSqft || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Configurations:</span>
                    <span className="font-semibold">{property.Configurations || property.configurations || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Possession:</span>
                    <span className="font-semibold">{property.PossessionDate || property.possessionDate || 'TBD'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-semibold">{property.Location || property.location}</span>
                  </div>
                  {(property.RERA_Number || property.reraNumber) && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">RERA:</span>
                      <span className="font-semibold text-green-600">✓ Approved</span>
                    </div>
                  )}
                </div>
                
                <Button 
                  className="w-full mt-3 bg-[#3350a3] hover:bg-[#284080]"
                  onClick={() => navigate(getPropertyLinkUrl(property))}
                  data-testid={`button-view-details-${property.id}`}
                >
                  View Details
                </Button>
              </div>
            ))}
            
            {/* Empty Parameter Slots */}
            {Array.from({ length: 4 - selectedProperties.length }).map((_, index) => (
              <div key={`empty-params-${index}`} className="bg-gray-50 rounded-lg p-4 border-2 border-dashed border-gray-300 h-96"></div>
            ))}
          </div>
        </div>

      </Card>


      {/* Property Selector Modal */}
      {showPropertySelector && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-4xl max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Select Property to Compare</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPropertySelector(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3350a3] mx-auto mb-2"></div>
                    <p className="text-gray-600">Loading properties...</p>
                  </div>
                </div>
              ) : availableProperties.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-600">No more properties available for comparison</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableProperties.slice(0, 12).map((property: any) => (
                    <Card 
                      key={property.id} 
                      className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-[#4461b5]"
                      onClick={() => addPropertyToComparison(property)}
                    >
                      <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center">
                        <Building className="h-8 w-8 text-gray-400" />
                      </div>
                      
                      <div className="p-3">
                        <h3 className="font-semibold text-sm leading-tight">{property.ProjectName || property.projectName}</h3>
                        <p className="text-xs text-gray-600">{property.Location || property.location}</p>
                        <p className="text-sm font-semibold text-[#3350a3] mt-1">
                          {formatPriceRange(
                            property['Min Budget'] || property.minimumBudget || 0,
                            property['Max Budget'] || property.maximumBudget || 0
                          )}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </Container>
  );
}