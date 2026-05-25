// import React, { useState, useEffect } from 'react';
// import { useParams, useLocation } from 'wouter';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import { apiRequest } from '@/lib/queryClient';
// import {
//   MapPin,
//   Home,
//   Navigation2,
//   Info,
//   CheckCircle2
// } from 'lucide-react';

// import PropertyAirQuality from '@/components/property-detail/PropertyAirQuality';
// import PropertyNearbyPlaces from '@/components/property-detail/PropertyNearbyPlaces';
// import PropertyMap from '@/components/property-detail/PropertyMap';

// // UI components
// import { Button } from '@/components/ui/button';
// import { Card } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { formatProjectName } from '@/utils/nameFormatter';
// import { Link } from 'wouter';
// import { BrandLoader } from '@/components/ui/brand-loader';

// // Type for configuration
// interface ConfigurationType {
//   type: string;
//   sizeRange: number;
//   sizeUnit: string;
//   facing: string;
//   BaseProjectPrice: number;
// }

// // Placeholder components for missing imports
// const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
//   <div className={`container mx-auto px-4 ${className}`}>{children}</div>
// );

// const ContactPropertyExpertModal = ({ isOpen, onClose, propertyName }: { isOpen: boolean; onClose: () => void; propertyName?: string }) => {
//   if (!isOpen) return null;

//   return (
//     <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
//       <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
//         <h3 className="text-lg font-semibold mb-4">Contact Property Expert</h3>
//         <p className="text-gray-600 mb-4">Interested in {propertyName}? Our experts will get back to you.</p>
//         <Button onClick={onClose} className="w-full">Close</Button>
//       </div>
//     </div>
//   );
// };

// // PropertyMap is now imported from components


// const EnhancedPropertyGallery = ({ images, propertyName }: { images: string[]; propertyName?: string }) => (
//   <div className="w-full">
//     {images.length > 0 ? (
//       <div className={`grid gap-4 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
//         {images.map((image, index) => (
//           <div key={index} className={`${images.length === 1 ? 'aspect-[21/9] h-[50vh] min-h-[400px]' : 'aspect-video'} bg-gray-200 rounded-lg overflow-hidden`}>
//             <img
//               src={image}
//               alt={`${propertyName} - Image ${index + 1}`}
//               className="w-full h-full object-cover"
//               onError={(e) => {
//                 e.currentTarget.src = '/relai-property-fallback.jpg';
//                 e.currentTarget.onerror = null;
//               }}
//             />
//           </div>
//         ))}
//       </div>
//     ) : (
//       <div className="aspect-video bg-gray-200 rounded-lg overflow-hidden flex items-center justify-center">
//         <img
//           src="/relai-property-fallback.jpg"
//           alt="No images available"
//           className="w-full h-full object-cover"
//         />
//       </div>
//     )}
//   </div>
// );

// export default function PropertyDetailPageNew() {
//   const { id } = useParams<{ id: string }>();
//   const [_, navigate] = useLocation();
//   const [isContactModalOpen, setIsContactModalOpen] = useState(false);
//   const [geoCoords, setGeoCoords] = useState<{ lat: number; lon: number } | null>(null);

//   // Handle navigation back to properties with preserved search state
//   const handlePropertiesNavigation = () => {
//     // Try to get the stored referrer URL from sessionStorage
//     const storedReferrer = sessionStorage.getItem('propertyDetailReferrer');

//     if (storedReferrer && storedReferrer.includes('/properties')) {
//       // Navigate back to the exact URL the user came from
//       navigate(storedReferrer.replace(window.location.origin, ''));
//     } else {
//       // Fallback to browser back or default properties page
//       if (window.history.length > 1) {
//         window.history.back();
//       } else {
//         navigate('/properties');
//       }
//     }
//   };

//   const queryClient = useQueryClient();

//   // Fetch property data from API - using relative URLs to avoid CORS issues
//   const { data, isLoading, error } = useQuery({
//     queryKey: ['/api/property-by-id', id],
//     queryFn: async () => {
//       console.log(`Fetching property with ID: ${id}`);
//       const response = await apiRequest<any>(`/api/property-by-id/${encodeURIComponent(id!)}`);
//       console.log('API Response:', response);
//       return response;
//     },
//     enabled: !!id,
//   });

//   const property = data?.property;

//   console.log('Property data:', property);


//   useEffect(() => {
//     if (property && typeof property === 'object') {
//       // Use existing coordinates if available
//       if (property.latitude && property.longitude) {
//         setGeoCoords({ lat: property.latitude, lon: property.longitude });
//       } else {
//         // Try to geocode the address
//         const address =
//           (property as any).ProjectName ||
//           property.projectName ||
//           property.name ||
//           (property as any).Name ||
//           (property as any).Area ||
//           property.location ||
//           (property as any).Location;

//         if (address) {
//           // Using relative URL to avoid CORS issues
//           apiRequest<any>(`/api/geocode?location=${encodeURIComponent(address + ', Hyderabad')}`)
//             .then((response) => {
//               if (response.lat && response.lon) {
//                 const coords = { lat: response.lat, lon: response.lon };
//                 setGeoCoords(coords);

//                 // Persist coordinates to backend
//                 const propertyId = (property as any)._id?.$oid || (property as any)._id?.toString?.() || property.id;
//                 apiRequest(`/api/properties/${propertyId}/set-coords`, 'POST', { latitude: coords.lat, longitude: coords.lon })
//                   .then(() => {
//                     console.log('Coordinates saved to backend');
//                     queryClient.invalidateQueries({ queryKey: ['/api/property-by-id', propertyId] });
//                   })
//                   .catch((err) => {
//                     console.error('Failed to save coordinates:', err);
//                   });
//               }
//             })
//             .catch((err) => {
//               console.error('Failed to geocode address:', err);
//             });
//         }
//       }
//     }
//   }, [property, queryClient]);


//   // Loading state
//   if (isLoading) {
//     return (
//       <Container className="py-20">
//         <div className="flex flex-col items-center justify-center min-h-[60vh]">
//           <BrandLoader size="lg" text="Loading property details..." />
//         </div>
//       </Container>
//     );
//   }

//   // Error state
//   if (error || !property) {
//     return (
//       <Container className="py-20">
//         <div className="flex flex-col items-center justify-center min-h-[60vh]">
//           <h2 className="text-2xl font-bold text-gray-800">Property Not Found</h2>
//           <p className="mt-2 text-gray-600">The property you're looking for doesn't exist or has been removed.</p>
//           <Button className="mt-4 bg-[#3350a3]" onClick={() => navigate("/properties")}>
//             Browse All Properties
//           </Button>
//         </div>
//       </Container>
//     );
//   }


//   // Format price for display
//   const formatPrice = (price: number) => {
//     if (!price || price === 0) {
//       return "Price on Request";
//     }

//     if (price >= 10000000) {
//       return `₹${(price / 10000000).toFixed(2)} Cr`;
//     } else if (price >= 100000) {
//       return `₹${(price / 100000).toFixed(2)} Lac`;
//     } else {
//       return `₹${price.toLocaleString()}`;
//     }
//   };




//   // Parse configurations from string to array
//   const parseConfigurations = (configurations: string | any): ConfigurationType[] => {
//     if (Array.isArray(configurations)) {
//       return configurations;
//     }

//     if (typeof configurations === 'string') {
//       try {
//         const parsed = JSON.parse(configurations);
//         return parsed;
//       } catch (e) {
//         console.warn('Failed to parse configurations:', e);
//         return [];
//       }
//     }
//       }
//       return imgPath.startsWith('/') ? imgPath : `/${imgPath}`;
//     })
//     .filter((img: string) =>
//       !img.includes('maps.googleapis.com') &&
//       !img.includes('googleusercontent.com') &&
//       img !== '__FETCH_FROM_GOOGLE_MAPS__'
//     );

//   // Parse configurations
//   let unitType = "N/A";
//   if (property.configurations) {
//     let configs = property.configurations;
//     if (typeof configs === "string") {
//       try {
//         configs = JSON.parse(configs);
//       } catch {
//         configs = [];
//       }
//     }
//     if (Array.isArray(configs) && configs.length > 0 && configs[0].type) {
//       unitType = configs[0].type;
//     }
//   }



//   return (
//     <div className="bg-white pb-0">
//       {/* Main Content - Add top padding to clear navigation header */}
//       <Container className="py-8 pt-24">


//         {/* Breadcrumbs */}
//         <div className="text-sm text-gray-500 mb-6">
//           <span onClick={() => navigate("/")} className="hover:text-[#3350a3] cursor-pointer">Home</span> &gt;{' '}
//           <span onClick={handlePropertiesNavigation} className="hover:text-[#3350a3] cursor-pointer">Properties</span> &gt;{' '}
//           <span className="text-[#3350a3]">{formatProjectName((property as any).ProjectName || property.projectName || property.name)}</span>
//         </div>

//         {/* Main Grid Layout */}
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//           {/* Left Column - Property Content */}
//           <div className="md:col-span-2 space-y-6">
//             <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-3 tracking-tight leading-tight">
//               {formatProjectName(property.ProjectName || property.projectName)}
//             </h1>
//             <EnhancedPropertyGallery
//               images={fullImageUrls}
//               propertyName={property.projectName || property.name}
//             />

//             {/* Key Details Cards */}
//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//               {/* Key Details Card */}
//               <Card className="overflow-hidden">
//                 <div className="bg-[#3350a3] p-3">
//                   <h3 className="text-white font-medium flex items-center">
//                     <Info className="w-4 h-4 mr-2" />
//                     Key Details
//                   </h3>
//                 </div>
//                 <div className="p-4 space-y-4">
//                   <div>
//                     <p className="text-sm text-gray-500">Project Name</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">{(property as any)["ProjectName"] || property.projectName || property.name || 'N/A'}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Builder Name</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">{(property as any)["BuilderName"] || property.developerName || 'N/A'}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">RERA Number</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">{(property as any)["RERA_Number"] || property.reraNumber || 'N/A'}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Price per Sq.Ft.</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">
//                       {((property as any)["Price_per_sft"] || property.pricePerSqft)
//                         ? `₹${((property as any)["Price_per_sft"] || property.pricePerSqft).toLocaleString()}/sq.ft.`
//                         : 'N/A'}
//                     </p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Possession</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">
//                       {(property as any)["Possession_date"] || property.possessionDate || 'N/A'}
//                     </p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Location</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">
//                       {(property as any)["Area"] || (property as any)["Location"] || property.location || (property as any)["AreaName"] || 'N/A'}
//                     </p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Property Type</p>
//                     <p className="text-lg font-bold text-[#1e2a56]">
//                       {property.propertyType || (property as any)["PropertyType"] || 'Apartment'}
//                     </p>
//                   </div>
//                   {property.GRID_Score && (
//                     <div className="relative group/grid">
//                       <p className="text-sm text-gray-500">GRID Score</p>
//                       <div
//                         className="flex items-center gap-2 cursor-help"
//                         onClick={(e) => e.stopPropagation()}
//                       >
//                         <p className="text-lg font-bold text-[#1e2a56]">
//                           {(property.GRID_Score === "Avaiable Soon" || property.GRID_Score === "Available Soon")
//                             ? "Available Soon"
//                             : `${property.GRID_Score}/10`
//                           }
//                         </p>
//                         {(property.GRID_Score !== "Avaiable Soon" && property.GRID_Score !== "Available Soon") && (
//                           <Link to="/grid-score-explained" className="text-xs text-[#3350a3] hover:text-[#284080] underline">
//                             How we calculate
//                           </Link>
//                         )}
//                       </div>

//                       {/* Educational Hover Tooltip */}
//                       <div
//                         className="absolute z-50 w-80 p-4 bg-white rounded-lg shadow-xl border border-gray-200 opacity-0 invisible group-hover/grid:opacity-100 group-hover/grid:visible transition-all duration-200 top-full mt-2 left-0"
//                         onClick={(e) => e.stopPropagation()}
//                       >
//                         <h4 className="font-semibold text-gray-800 mb-2">About GRID Score</h4>
//                         <p className="text-xs text-gray-600 mb-3">
//                           <strong>Genuine Real-estate Index by Data</strong> - Our comprehensive evaluation system that analyzes properties based on 23 key factors:
//                         </p>

//                         <div className="space-y-1.5 text-xs text-gray-700">
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Builder Credibility & Delivery:</strong> Track record and project completion history</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Location & Connectivity:</strong> Transport links, proximity to key areas</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Construction & Amenities:</strong> Build quality and facility offerings</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Value for Money:</strong> Price competitiveness in the area</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Surroundings & Livability:</strong> Neighborhood quality and lifestyle</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Property Living Experience:</strong> Design and comfort factors</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Investment Potential:</strong> Growth prospects and rental yields</span>
//                           </div>
//                           <div className="flex items-start gap-2">
//                             <span className="text-[#3350a3]">•</span>
//                             <span><strong>Customer Feedback:</strong> Reviews and satisfaction ratings</span>
//                           </div>
//                         </div>

//                         <Link to="/grid-score-explained" className="text-xs text-[#3350a3] hover:text-[#284080] underline mt-3 block">
//                           Learn more about our evaluation methodology →
//                         </Link>
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               </Card>

//               {/* Specs & Pricing (Merged) - now full width */}
//               <Card className="overflow-hidden md:col-span-2 w-full">
//                 <div className="bg-[#3350a3] p-3">
//                   <h3 className="text-white font-medium flex items-center">
//                     <Home className="w-4 h-4 mr-2" />
//                     Property Specs & Pricing
//                   </h3>
//                 </div>
//                 <div className="p-4 space-y-6">
//                   <div className="flex gap-2 items-center text-base font-semibold mb-2">
//                     <span>Configuration:</span>
//                     <span>{unitType}</span>
//                   </div>
//                   <div className="overflow-x-auto">
//                     <table className="min-w-full w-full border rounded-lg">
//                       <thead>
//                         <tr className="bg-gray-50 border-b">
//                           <th className="text-left px-6 py-4 font-semibold text-base">Unit Type</th>
//                           <th className="text-left px-6 py-4 font-semibold text-base">Size</th>
//                           <th className="text-left px-6 py-4 font-semibold text-base">Facing</th>
//                           <th className="text-left px-6 py-4 font-semibold text-base">Price*</th>
//                         </tr>
//                       </thead>
//                       <tbody>
//                         {configurations.map((config: any, idx: number) => (
//                           <tr key={idx} className="border-b last:border-0">
//                             <td className="px-6 py-4 font-medium text-base">
//                               {config.type}
//                             </td>
//                             <td className="px-6 py-4 font-medium text-base">
//                               {config.sizeRange} {config.sizeUnit || 'Sq ft'}
//                             </td>
//                             <td className="px-6 py-4 font-medium text-base text-gray-600">
//                               {config.facing || config.Facing || config.FACING || 'N/A'}
//                             </td>
//                             <td className="px-6 py-4 font-bold text-[#1e2a56] text-base">
//                               {formatPrice(config.BaseProjectPrice)}
//                             </td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   </div>
//                   {configurations.length === 0 && (
//                     <p className="text-gray-500 text-center py-4">No configuration details available</p>
//                   )}
//                 </div>
//               </Card>
//             </div>

//             {/* Description */}
//             {property.description && (
//               <Card className="p-5">
//                 <h3 className="text-lg font-semibold mb-3">Description</h3>
//                 <p className="text-gray-700 whitespace-pre-line">{property.description}</p>
//               </Card>
//             )}

//             {/* Amenities & Location Tabs */}
//             <Card>
//               <Tabs defaultValue="amenities" className="w-full">
//                 <div className="border-b">
//                   <TabsList className="h-12">
//                     <TabsTrigger value="amenities" className="flex-1">Amenities</TabsTrigger>
//                     <TabsTrigger value="location" className="flex-1">Location</TabsTrigger>
//                     <TabsTrigger value="nearby" className="flex-1">Nearby Places</TabsTrigger>
//                     <TabsTrigger value="aqi" className="flex-1">Air Quality</TabsTrigger>
//                   </TabsList>
//                 </div>

//                 <TabsContent value="amenities" className="p-5">
//                   <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
//                     {(property.amenities || []).map((amenity: string, index: number) => (
//                       <div key={index} className="flex items-start gap-2">
//                         <CheckCircle2 className="text-[#3350a3] h-5 w-5 flex-shrink-0" />
//                         <span>{amenity}</span>
//                       </div>
//                     ))}
//                     {/* Add some default amenities if none are available */}
//                     {(!property.amenities || property.amenities.length === 0) && [
//                       "Round-the-clock security",
//                       "CCTV surveillance",
//                       "Landscaped gardens",
//                       "Children's play area"
//                     ].map((amenity: string, index: number) => (
//                       <div key={index} className="flex items-start gap-2">
//                         <CheckCircle2 className="text-[#3350a3] h-5 w-5 flex-shrink-0" />
//                         <span>{amenity}</span>
//                       </div>
//                     ))}
//                   </div>
//                 </TabsContent>

//                 <TabsContent value="location" className="p-5">
//                   {((property.latitude && property.longitude) || (geoCoords && geoCoords.lat && geoCoords.lon)) ? (
//                     <div className="w-full rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
//                       {/* Location Header */}
//                       <div className="bg-gradient-to-r from-[#3350a3] to-[#284080] px-6 py-4 border-b-4 border-[#1e2a56]">
//                         <div className="flex items-center text-white">
//                           <MapPin className="w-5 h-5 mr-3 flex-shrink-0" />
//                           <div>
//                             <h3 className="text-lg font-semibold">{(property as any).ProjectName || property.projectName || property.name}</h3>
//                             <p className="text-[#e8ebf5] text-sm mt-1">{(property as any).Area || property.location}</p>
//                             <div className="flex items-center mt-2 text-xs text-[#d0d6e5]">
//                               <Navigation2 className="w-3 h-3 mr-1" />
//                               <span>
//                                 {(property.latitude ?? geoCoords?.lat)?.toFixed(6)}, {(property.longitude ?? geoCoords?.lon)?.toFixed(6)}
//                               </span>
//                             </div>
//                           </div>
//                         </div>
//                       </div>
//                       {/* Map Container */}
//                       <div className="h-[400px]">
//                         <PropertyMap
//                           latitude={property.latitude ?? geoCoords?.lat!}
//                           longitude={property.longitude ?? geoCoords?.lon!}
//                           propertyName={(property as any).ProjectName || property.projectName || property.name}
//                           location={(property as any).Area || property.location}
//                         />
//                       </div>
//                     </div>
//                   ) : (
//                     <div className="bg-gray-100 p-8 rounded-lg text-center border border-gray-200">
//                       <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
//                       <p className="text-gray-600">Map location not available for this property</p>
//                       <p className="text-sm text-gray-500 mt-1">Contact our experts for location details</p>
//                     </div>
//                   )}
//                 </TabsContent>

//                 <TabsContent value="nearby" className="p-5">
//                   {(property.latitude && property.longitude) || (geoCoords && geoCoords.lat && geoCoords.lon) ? (
//                     <PropertyNearbyPlaces
//                       latitude={property.latitude ?? geoCoords?.lat!}
//                       longitude={property.longitude ?? geoCoords?.lon!}
//                       propertyName={(property as any).ProjectName || property.projectName || property.name}
//                     />
//                   ) : (
//                     <div className="bg-gray-100 p-4 rounded text-center">
//                       <p>Nearby places information not available</p>
//                     </div>
//                   )}
//                 </TabsContent>

//                 <TabsContent value="aqi" className="p-5">
//                   {(property.latitude && property.longitude) || (geoCoords && geoCoords.lat && geoCoords.lon) ? (
//                     <PropertyAirQuality
//                       latitude={property.latitude ?? geoCoords?.lat!}
//                       longitude={property.longitude ?? geoCoords?.lon!}
//                       propertyName={(property as any).ProjectName || property.projectName || property.name}
//                       location={(property as any).Area || property.location}
//                     />
//                   ) : (
//                     <div className="bg-gray-100 p-4 rounded text-center">
//                       <p>Air quality information not available</p>
//                       <p className="text-sm text-gray-500 mt-1">Property coordinates required for air quality data</p>
//                     </div>
//                   )}
//                 </TabsContent>
//               </Tabs>
//             </Card>

//             {/* Right Column - Benefits */}
//             <div className="space-y-4">

//               {/* Benefits Card */}
//               <Card className="p-5">
//                 <h3 className="font-bold text-lg mb-4">Relai Buyer Benefits</h3>
//                 <ul className="space-y-3">
//                   <li className="flex gap-2">
//                     <CheckCircle2 className="h-5 w-5 text-[#3350a3] flex-shrink-0" />
//                     <span>Legal fees waiver up to ₹10,000</span>
//                   </li>
//                   <li className="flex gap-2">
//                     <CheckCircle2 className="h-5 w-5 text-[#3350a3] flex-shrink-0" />
//                     <span>First EMI covered up to ₹1 Lakh</span>
//                   </li>
//                   <li className="flex gap-2">
//                     <CheckCircle2 className="h-5 w-5 text-[#3350a3] flex-shrink-0" />
//                     <span>Loyalty discount of ₹1 Lakh</span>
//                   </li>
//                   <li className="flex gap-2">
//                     <CheckCircle2 className="h-5 w-5 text-[#3350a3] flex-shrink-0" />
//                     <span>30% discount on interior design</span>
//                   </li>
//                 </ul>
//                 <div className="mt-4 text-center">
//                   <Button variant="link" className="text-[#3350a3]" onClick={() => navigate("/benefits")} >View All Benefits</Button>
//                 </div>
//               </Card>

//               {/* Additional Info Cards */}
//               {(property.loanApprovedBanks && property.loanApprovedBanks.length > 0) && (
//                 <Card className="p-5">
//                   <h3 className="font-bold text-lg mb-4">Loan Approved Banks</h3>
//                   <div className="flex flex-wrap gap-2">
//                     {property.loanApprovedBanks.map((bank: string, index: number) => (
//                       <Badge key={index} variant="outline" className="bg-gray-50">
//                         {bank}
//                       </Badge>
//                     ))}
//                   </div>
//                 </Card>
//               )}
//             </div>
//           </div>
//         </div>
//       </Container>

//       {/* Contact Property Expert Modal */}
//       <ContactPropertyExpertModal
//         isOpen={isContactModalOpen}
//         onClose={() => setIsContactModalOpen(false)}
//         propertyName={(property as any)?.ProjectName || property?.projectName || property?.name}
//       />
//     </div>
//   );
// }


import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { fetchPropertyById } from '@/lib/supabasePropertyFetch';
import { formatProjectName, formatBuilderName } from '@/utils/nameFormatter';
import {
  MapPin,
  CheckCircle2,
  Calendar,
  Building2,
  Wind,
  FileText,
  Download,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserCheck
} from 'lucide-react';

import PropertyNearbyPlaces from '@/components/property-detail/PropertyNearbyPlaces';
import PropertyMap from '@/components/property-detail/PropertyMap';
import PropertyAirQuality from '@/components/property-detail/PropertyAirQuality';
import PropertyVisitForm from '@/components/PropertyVisitForm';

// UI components
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BrandLoader } from '@/components/ui/brand-loader';






import EnhancedPropertyGallery from '@/components/property-detail/EnhancedPropertyGallery';
import PropertyRecommendations from '@/components/property-detail/PropertyRecommendations';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const GateWarning = ({ gate1, gate2, gate3 }: { gate1?: any, gate2?: any, gate3?: any }) => {
  const gates = [
    { data: gate1, label: 'HYDRA / FTL' },
    { data: gate2, label: 'TS-RERA Status' },
    { data: gate3, label: 'Statutory Permits' }
  ];

  const failedGates = gates.filter(g => g.data?.warning === 'RED');
  const warningGates = gates.filter(g => g.data?.warning === 'ORANGE');

  if (failedGates.length === 0 && warningGates.length === 0) return null;

  return (
    <div className="space-y-3 mb-8">
      {failedGates.map((g, i) => (
        <div key={i} className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start gap-3 shadow-sm">
          <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-red-800 uppercase text-sm tracking-wider">{g.label} ERROR</h4>
            <p className="text-red-700 font-medium">{g.data.message}</p>
          </div>
        </div>
      ))}
      {warningGates.map((g, i) => (
        <div key={i} className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-6 h-6 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-orange-800 uppercase text-sm tracking-wider">{g.label} WARNING</h4>
            <p className="text-orange-700 font-medium">{g.data.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

const GRIDScoreV2 = ({ property }: { property: any }) => {
  const breakdown = property.GRID_Score_Breakdown;
  if (!breakdown) return null;

  const euScore = breakdown.eu_score;
  const invScore = breakdown.inv_score;

  return (
    <Card className="overflow-hidden border-0 shadow-2xl bg-white mb-10">
      <div className="bg-gradient-to-r from-[#1e2a56] to-[#3350a3] p-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-green-400" />
              GRID Score v2.0
            </h2>
            <p className="text-blue-100 text-sm mt-1">Dual-Mode Persona Scoring (Authentic Data-Backed Index)</p>
          </div>
          <Badge className="bg-white/20 text-white border-white/30 px-3 py-1">V2.0 Logic</Badge>
        </div>
      </div>
      
      <Tabs defaultValue="enduser" className="w-full">
        <div className="px-6 pt-6">
          <TabsList className="grid w-full grid-cols-2 bg-gray-100 p-1 h-14 rounded-xl">
            <TabsTrigger value="enduser" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-md gap-2 h-12">
              <UserCheck className="w-4 h-4" />
              <span className="font-bold">End-User Mode</span>
            </TabsTrigger>
            <TabsTrigger value="investor" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-md gap-2 h-12">
              <TrendingUp className="w-4 h-4" />
              <span className="font-bold">Investor Mode</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="enduser" className="p-6 focus-visible:outline-none">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative flex-shrink-0">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-100" />
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" 
                        strokeDasharray={440} strokeDashoffset={440 - (440 * (euScore || 0) / 10)} 
                        className="text-[#3350a3] transition-all duration-1000" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-[#1e2a56]">{euScore || 'N/A'}</span>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Score</span>
              </div>
            </div>
            <div className="flex-1 space-y-4">
              <h3 className="text-xl font-bold text-gray-800">Best for Living & Lifestyle</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                This score prioritizes **Commute Time**, **Air Quality**, **Living Experience**, and **Amenities**. 
                Ideal for families looking for a home to stay.
              </p>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                  <p className="text-[10px] text-green-700 font-bold uppercase">Commute weight</p>
                  <p className="text-lg font-black text-green-900">2.5 pts</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                  <p className="text-[10px] text-blue-700 font-bold uppercase">Lifestyle weight</p>
                  <p className="text-lg font-black text-blue-900">1.5 pts</p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="investor" className="p-6 focus-visible:outline-none">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative flex-shrink-0">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-100" />
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" 
                        strokeDasharray={440} strokeDashoffset={440 - (440 * (invScore || 0) / 10)} 
                        className="text-[#10b981] transition-all duration-1000" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-[#064e3b]">{invScore || 'N/A'}</span>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Score</span>
              </div>
            </div>
            <div className="flex-1 space-y-4">
              <h3 className="text-xl font-bold text-gray-800">Best for ROI & Growth</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                This score prioritizes **Investment Appreciation**, **Rental Yield**, and **Metro Proximity**.
                Ideal for long-term growth and passive income.
              </p>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                  <p className="text-[10px] text-emerald-700 font-bold uppercase">Investment weight</p>
                  <p className="text-lg font-black text-emerald-900">2.5 pts</p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                  <p className="text-[10px] text-indigo-700 font-bold uppercase">Growth weight</p>
                  <p className="text-lg font-black text-indigo-900">1.0 pts</p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
};




const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`container mx-auto px-4 ${className}`}>{children}</div>
);



interface PropertyDetailPageNewProps {
  /** When provided, skip fetch and use this data (e.g. from SEO wrapper) */
  initialProperty?: Record<string, unknown> | null;
}

export default function PropertyDetailPageNew({ initialProperty: initialPropertyProp }: PropertyDetailPageNewProps = {}) {
  const { id } = useParams<{ id: string }>();
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [showVisitForm, setShowVisitForm] = useState(false);

  // Fetch property data directly from Supabase (no Express backend needed)
  const { data, isLoading, error } = useQuery({
    queryKey: ['supabase-property-by-id', id],
    queryFn: () => fetchPropertyById(id!),
    enabled: !!id && !initialPropertyProp,
  });

  const property = initialPropertyProp ?? data?.property;

  useEffect(() => {
    if (!property || typeof property !== 'object') return;

    console.log('[PropertyDetail] Resolving coords for', property.ProjectName || property.projectName);
    console.log('[PropertyDetail] latitude:', property.latitude, 'longitude:', property.longitude);
    console.log('[PropertyDetail] google_place_location:', property.google_place_location);

    // 1. Try explicit latitude/longitude fields
    if (property.latitude && property.longitude) {
      const lat = Number(property.latitude);
      const lng = Number(property.longitude);
      if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
        console.log('[PropertyDetail] Using lat/lng fields:', lat, lng);
        setGeoCoords({ lat, lon: lng });
        return;
      }
    }

    // 2. Try google_place_location (jsonb or JSON string from Supabase)
    let gpl = property.google_place_location;
    if (typeof gpl === 'string') {
      try { gpl = JSON.parse(gpl); } catch { gpl = null; }
    }
    if (gpl && typeof gpl === 'object') {
      const lat = typeof gpl.lat === 'number' ? gpl.lat : parseFloat(gpl.lat);
      const lng = typeof gpl.lng === 'number' ? gpl.lng : parseFloat(gpl.lng);
      if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
        console.log('[PropertyDetail] Using google_place_location:', lat, lng);
        setGeoCoords({ lat, lon: lng });
        return;
      }
    }

    // No valid coordinates found — leave geoCoords as null
    console.warn('[PropertyDetail] No valid coordinates found for this property');
  }, [property]);

  // Scroll spy for active section
  useEffect(() => {
    const handleScroll = () => {
      const sections = ['overview', 'pricing', 'amenities', 'location', 'air-quality', 'about'];
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top >= 0 && rect.top <= 300) {
            setActiveSection(section);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 140; // Height of sticky headers
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      setActiveSection(sectionId);
    }
  };

  if (isLoading) return <div className="h-screen flex items-center justify-center"><BrandLoader /></div>;
  if (error || !property) return <div className="h-screen flex items-center justify-center">Property not found</div>;

  const imagesToShow = property.images || [];
  const fullImageUrls = imagesToShow.map((imgPath: string) =>
    imgPath.startsWith('http') ? imgPath : imgPath.startsWith('/') ? imgPath : `/${imgPath}`
  );

  const configurations = property.configurations ? (Array.isArray(property.configurations) ? property.configurations : JSON.parse(property.configurations)) : [];

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      {/* Sticky Sub-Navigation */}


      <Container className="pt-24">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6 font-medium">
          <Link href="/" className="hover:text-[#3350a3] transition-colors">Home</Link>
          <span className="text-gray-300">/</span>
          <Link href="/properties" className="hover:text-[#3350a3] transition-colors">Properties</Link>
          <span className="text-gray-300">/</span>
          <span className="text-[#3350a3] font-semibold truncate max-w-[200px]">
            {formatProjectName(property.ProjectName || property.projectName)}
          </span>
        </nav>

        {/* Hero Section */}
        <div className="mb-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-3 tracking-tight leading-tight">
                {formatProjectName(property.ProjectName || property.projectName)}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-gray-600 text-base">
                <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1 rounded-full">
                  <MapPin className="w-4 h-4 text-[#3350a3]" />
                  <span className="font-medium text-gray-700">{property.AreaName || property.location || property.Area}</span>
                </div>
                <span className="text-gray-300 hidden md:inline">|</span>
                <span className="flex items-center gap-1">
                  By <span className="font-bold text-gray-900 ml-1">{formatBuilderName(property.BuilderName || property.builderName)}</span>
                  <CheckCircle2 className="w-4 h-4 text-[#3350a3] ml-0.5" />
                </span>
              </div>
            </div>
          </div>
          <EnhancedPropertyGallery images={fullImageUrls} propertyName={property.ProjectName} />
        </div>
      </Container>

      {/* Sticky Sub-Navigation */}
      <div className="sticky top-20 z-40 bg-white border-b shadow-sm hidden md:block">
        <Container>
          <div className="flex items-center gap-8 h-14 overflow-x-auto">
            {['Overview', 'Pricing', 'Amenities', 'Location', 'Air Quality', 'About'].map((item) => (
              <button
                key={item}
                onClick={() => scrollToSection(item.toLowerCase().replace(' ', '-'))}
                className={`text-sm font-semibold whitespace-nowrap h-full border-b-2 transition-colors ${activeSection === item.toLowerCase().replace(' ', '-')
                  ? 'border-[#3350a3] text-[#3350a3]'
                  : 'border-transparent text-gray-600 hover:text-[#3350a3]'
                  } `}
              >
                {item}
              </button>
            ))}
          </div>
        </Container>
      </div>

      <Container className="pt-6">

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* GRID V2 Gate Warnings */}
            <GateWarning 
              gate1={property.Gate1} 
              gate2={property.Gate2} 
              gate3={property.Gate3} 
            />

            {/* GRID V2 Score Display */}
            <GRIDScoreV2 property={property} />

            {/* Overview Section */}
            <section id="overview" className="scroll-mt-40">
              <Card className="overflow-hidden border-0 shadow-xl">
                <CardContent className="p-0">
                  {/* Header with gradient */}
                  <div className="bg-gradient-to-r from-[#3350a3] to-[#4a69bd] p-6">
                    <h2 className="text-2xl font-bold text-white">Property Overview</h2>
                    <p className="text-blue-100 text-sm mt-1">Complete details about this property</p>
                  </div>

                  {/* Grid of property details – consistent 2 cards per row */}
                  <div className="p-6 sm:p-8 bg-gradient-to-br from-gray-50 to-white">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                      {/* Project Name */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-[#3350a3] transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-blue-50 rounded-xl group-hover:bg-[#3350a3] transition-colors shrink-0">
                            <Building2 className="w-5 h-5 text-[#3350a3] group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Project Name</p>
                            <p className="font-bold text-gray-900 text-base leading-snug">{formatProjectName(property.ProjectName || property.projectName || "N/A")}</p>
                          </div>
                        </div>
                      </div>

                      {/* Builder Name */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-[#3350a3] transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-blue-50 rounded-xl group-hover:bg-[#3350a3] transition-colors shrink-0">
                            <Building2 className="w-5 h-5 text-[#3350a3] group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Builder Name</p>
                            <p className="font-bold text-gray-900 text-base leading-snug">{formatBuilderName(property.BuilderName || property.builderName || "N/A")}</p>
                          </div>
                        </div>
                      </div>

                      {/* RERA Number */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-green-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-green-50 rounded-xl group-hover:bg-green-600 transition-colors shrink-0">
                            <FileText className="w-5 h-5 text-green-600 group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">RERA Number</p>
                            <p className="font-bold text-gray-900 text-base leading-snug">{property.RERA_Number || property.reraNumber || "Registered"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Price per Sq.Ft. */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-purple-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-purple-50 rounded-xl group-hover:bg-purple-600 transition-colors shrink-0">
                            <svg className="w-5 h-5 text-purple-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Price / Sq.Ft.</p>
                            <p className="font-bold text-gray-900 text-base">{(property.Price_per_sft || property.pricePerSqft) ? `₹${(property.Price_per_sft || property.pricePerSqft).toLocaleString()}` : "On Request"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Possession */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-orange-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-orange-50 rounded-xl group-hover:bg-orange-600 transition-colors shrink-0">
                            <Calendar className="w-5 h-5 text-orange-600 group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Possession</p>
                            <p className="font-bold text-gray-900 text-base">{property.Possession_Date || property.possessionDate || "Ready"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Location */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-red-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-red-50 rounded-xl group-hover:bg-red-600 transition-colors shrink-0">
                            <MapPin className="w-5 h-5 text-red-600 group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Location</p>
                            <p className="font-bold text-gray-900 text-base leading-snug">{property.AreaName || property.location || property.Area || "Hyderabad"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Property Type */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-indigo-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-indigo-50 rounded-xl group-hover:bg-indigo-600 transition-colors shrink-0">
                            <svg className="w-5 h-5 text-indigo-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Property Type</p>
                            <p className="font-bold text-gray-900 text-base">{property.PropertyType || property.propertyType || "Residential"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Configurations */}
                      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-teal-500 transition-all duration-300 hover:shadow-lg group">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-teal-50 rounded-xl group-hover:bg-teal-600 transition-colors shrink-0">
                            <Building2 className="w-5 h-5 text-teal-600 group-hover:text-white transition-colors" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5 font-semibold uppercase tracking-wider">Configurations</p>
                            <p className="font-bold text-gray-900 text-base">{property.BHK || property.bhk || "2, 3 BHK"}</p>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                </CardContent >
              </Card >
            </section >

            {/* Pricing Section */}
            < section id="pricing" className="scroll-mt-40" >
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Pricing & Floor Plans</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Unit Type</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Size</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Facing</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Price*</th>
                        </tr>
                      </thead>
                      <tbody>
                        {configurations.map((config: any, idx: number) => (
                          <tr key={idx} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                            <td className="py-4 px-4 font-medium">{config.type}</td>
                            <td className="py-4 px-4 text-gray-600">{config.sizeRange}</td>
                            <td className="py-4 px-4 text-gray-600">{config.facing || config.Facing || config.FACING || "N/A"}</td>
                            <td className="py-4 px-4 font-bold text-[#3350a3]">
                              ₹{config.BaseProjectPrice ? (config.BaseProjectPrice / 100000).toFixed(2) : "N/A"} L
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </section >

            {/* Amenities Section */}
            < section id="amenities" className="scroll-mt-40" >
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Amenities</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {(property.amenities || ["Clubhouse", "Swimming Pool", "Gym", "Park", "Security", "Power Backup"]).map((amenity: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-[#3350a3]" />
                        <span className="text-gray-700 font-medium">{amenity}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </section >

            {/* Location Section */}
            < section id="location" className="scroll-mt-40" >
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Location & Connectivity</h2>
                  <div className="h-[400px] rounded-xl overflow-hidden mb-6 border">
                    {geoCoords ? (
                      <PropertyMap
                        latitude={geoCoords.lat}
                        longitude={geoCoords.lon}
                        propertyName={property.ProjectName}
                        location={property.AreaName}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center bg-gray-100">
                        <p className="text-gray-500">Map loading...</p>
                      </div>
                    )}
                  </div>
                  <PropertyNearbyPlaces
                    property_id={String(property.id)}
                    latitude={geoCoords?.lat || 0}
                    longitude={geoCoords?.lon || 0}
                    propertyName={property.ProjectName}
                    hospitals_count={property.hospitals_count}
                    shopping_malls_count={property.shopping_malls_count}
                    schools_count={property.schools_count}
                    restaurants_count={property.restaurants_count}
                    supermarkets_count={property.supermarkets_count}
                    it_offices_count={property.it_offices_count}
                    metro_stations_count={property.metro_stations_count}
                    railway_stations_count={property.railway_stations_count}
                    nearest_hospitals={property.nearest_hospitals}
                    nearest_shopping_malls={property.nearest_shopping_malls}
                    nearest_schools={property.nearest_schools}
                    nearest_restaurants={property.nearest_restaurants}
                    high_rated_restaurants={property.high_rated_restaurants}
                    nearest_supermarkets={property.nearest_supermarkets}
                    nearest_it_offices={property.nearest_it_offices}
                    nearest_metro_station={property.nearest_metro_station}
                    nearest_railway_station={property.nearest_railway_station}
                    nearest_orr_access={property.nearest_orr_access}
                  />
                </CardContent>
              </Card>
            </section >

            {/* Air Quality Section */}
            <section id="air-quality" className="scroll-mt-40">
              {geoCoords ? (
                <PropertyAirQuality
                  latitude={geoCoords.lat}
                  longitude={geoCoords.lon}
                  builderName={property.BuilderName || property.buildername || ""}
                  location={property.AreaName || property.location || property.Area}
                />
              ) : (
                <Card className="p-6 text-center">
                  <Wind className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">Air quality data requires location coordinates</p>
                  <p className="text-sm text-gray-500 mt-1">Coordinates not available for this property</p>
                </Card>
              )}
            </section>

            {/* About Section */}
            < section id="about" className="scroll-mt-40" >
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">About {formatProjectName(property.ProjectName)}</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                    {property.description || `Experience luxury living at ${formatProjectName(property.ProjectName)}. Located in the prime area of ${property.AreaName || property.location || property.Area || "Hyderabad"}, this project offers world-class amenities and excellent connectivity.`}
                  </p>
                </CardContent>
              </Card>
            </section >

          </div >

          {/* Right Column - Sticky Sidebar */}
          < div className="lg:col-span-1" >
            <div className="sticky top-40 space-y-6">
              {/* Contact Form Card */}
              <Card className="border-t-4 border-t-[#3350a3] shadow-lg">
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Interested?</h3>
                  <p className="text-sm text-gray-500 mb-6">Get the best quote and expert advice.</p>

                  <div className="space-y-4">
                    <Button
                      onClick={() => setShowVisitForm(true)}
                      className="w-full bg-[#3350a3] hover:bg-[#284080] text-white font-bold h-12"
                    >
                      Schedule Site Visit
                    </Button>
                    <p className="text-xs text-center text-gray-500">
                      Get instant callback from our property experts.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Free Site Visit</span>
                    <span className="text-gray-300">|</span>
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Best Price</span>
                  </div>
                </CardContent>
              </Card>

              {/* Trust Signals */}
              <Card className="bg-[#f0f3fa] border-none">
                <CardContent className="p-6">
                  <h4 className="font-semibold text-[#3350a3] mb-4">Why Choose Relai?</h4>
                  <ul className="space-y-3">
                    <li className="flex gap-3 text-sm text-gray-700">
                      <div className="bg-white p-1 rounded-full shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-[#3350a3]" />
                      </div>
                      <span>Zero Brokerage on New Projects</span>
                    </li>
                    <li className="flex gap-3 text-sm text-gray-700">
                      <div className="bg-white p-1 rounded-full shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-[#3350a3]" />
                      </div>
                      <span>Unbiased Property Advice</span>
                    </li>
                    <li className="flex gap-3 text-sm text-gray-700">
                      <div className="bg-white p-1 rounded-full shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-[#3350a3]" />
                      </div>
                      <span>End-to-End Documentation Support</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Button
                variant="outline"
                className="w-full gap-2 border-[#3350a3] text-[#3350a3] hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={!(property.brochure || property.projectbrochure)}
                title={
                  property.brochure || property.projectbrochure
                    ? 'Download project brochure'
                    : 'Brochure not available for this property'
                }
                onClick={() => {
                  const raw = property.brochure || property.projectbrochure;
                  if (!raw) return;
                  let url: string = raw as string;
                  const driveMatch = url.match(/\/file\/d\/([^/]+)\//);
                  if (driveMatch) {
                    url = `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
                  }
                  window.open(url, '_blank', 'noopener,noreferrer');
                }}
              >
                <Download className="w-4 h-4" /> Download Brochure
              </Button>
            </div>
          </div >
        </div >
      </Container >

      {/* Similar Properties Section - Full Width */}
      <Container className="mt-12 mb-8">
        <PropertyRecommendations
          currentProperty={property}
          latitude={geoCoords?.lat || 0}
          longitude={geoCoords?.lon || 0}
        />
      </Container>

      <PropertyVisitForm
        isOpen={showVisitForm}
        onClose={() => setShowVisitForm(false)}
        propertyName={property.ProjectName || property.projectName}
      />
    </div >
  );
}
