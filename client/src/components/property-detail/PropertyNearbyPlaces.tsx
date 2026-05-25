import React, { useState, useEffect } from 'react';
import {
  Hospital,
  Building2,
  School as SchoolIcon,
  Utensils,
  Coffee,
  Laptop,
  Train,
  Bus,
  Map as RoadIcon,
  Clock,
  MapPin,
  ChevronDown,
  ChevronUp,
  Star,
} from 'lucide-react';

interface PropertyNearbyPlacesProps {
  // Optional: kept for future caching / debugging
  property_id?: string;
  latitude: number;
  longitude: number;
  propertyName: string;
  showTransportationOnly?: boolean;

  // Aggregated counts from unified_data_DataType_Raghu
  hospitals_count?: string | number | null;
  shopping_malls_count?: string | number | null;
  schools_count?: string | number | null;
  restaurants_count?: string | number | null;
  supermarkets_count?: string | number | null;
  it_offices_count?: string | number | null;
  metro_stations_count?: string | number | null;
  railway_stations_count?: string | number | null;

  // Nearest places (stored as text containing JSON-like arrays in unified_data_DataType_Raghu)
  nearest_hospitals?: string | null;
  nearest_shopping_malls?: string | null;
  nearest_schools?: string | null;
  nearest_restaurants?: string | null;
  high_rated_restaurants?: string | null;
  nearest_supermarkets?: string | null;
  nearest_it_offices?: string | null;
  nearest_metro_station?: string | null;
  nearest_railway_station?: string | null;
  nearest_orr_access?: string | null;
}

interface PlaceDetail {
  name: string;
  distance: string;
  duration: string;
  rating?: number;
}

interface PlaceCategory {
  type: string;
  count: number;
  places: PlaceDetail[];
}

interface TransitInfo {
  name: string;
  distance: string;
  duration: string;
  type: string;
}

interface NearbyPlacesData {
  amenities: PlaceCategory[];
  transitPoints: TransitInfo[];
}

// Safely parse a text column that contains a JSON-like array of places.
// Handles nulls, empty strings, and trivial formatting issues.
function safeParsePlaces(raw: string | null | undefined): PlaceDetail[] {
  if (!raw) return [];
  try {
    // Ensure we have a string without leading/trailing whitespace
    const text = String(raw).trim();
    if (!text) return [];
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p: any) => ({
        name: String(p.name ?? '').trim(),
        distance: typeof p.distance === 'string' ? `${p.distance} km` : String(p.distance ?? ''),
        duration: '', // Duration not available in unified_data_DataType_Raghu; we keep it blank for now
        rating: typeof p.rating === 'number' ? p.rating : p.rating ? Number(p.rating) : undefined,
      }))
      .filter(p => p.name);
  } catch {
    return [];
  }
}

function toNumber(value: string | number | null | undefined): number {
  if (value == null) return 0;
  if (typeof value === 'number') return value;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

const PlaceIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'Hospitals':
      return <Hospital className="h-5 w-5 text-red-500" />;
    case 'Shopping Malls':
      return <Building2 className="h-5 w-5 text-purple-500" />;
    case 'Schools':
      return <SchoolIcon className="h-5 w-5 text-blue-500" />;
    case 'Restaurants':
      return <Utensils className="h-5 w-5 text-orange-500" />;
    case 'Supermarkets':
      return <Building2 className="h-5 w-5 text-teal-500" />;
    case 'IT Companies':
      return <Laptop className="h-5 w-5 text-indigo-500" />;
    default:
      return <MapPin className="h-5 w-5 text-gray-500" />;
  }
};

const TransitIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'metro':
      return <Train className="h-5 w-5 text-blue-500" />;
    case 'train':
      return <Train className="h-5 w-5 text-green-500" />;
    case 'highway':
      return <RoadIcon className="h-5 w-5 text-yellow-500" />;
    default:
      return <Bus className="h-5 w-5 text-gray-500" />;
  }
};

function PropertyNearbyPlaces({
  property_id,
  latitude,
  longitude,
  propertyName,
  showTransportationOnly = false,
  hospitals_count,
  shopping_malls_count,
  schools_count,
  restaurants_count,
  supermarkets_count,
  it_offices_count,
  metro_stations_count,
  railway_stations_count,
  nearest_hospitals,
  nearest_shopping_malls,
  nearest_schools,
  nearest_restaurants,
  high_rated_restaurants,
  nearest_supermarkets,
  nearest_it_offices,
  nearest_metro_station,
  nearest_railway_station,
  nearest_orr_access,
}: PropertyNearbyPlacesProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<NearbyPlacesData | null>(null);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  useEffect(() => {
    // Build amenities data purely from unified_data_DataType_Raghu columns passed in props
    try {
      const amenities: PlaceCategory[] = [];

      const hospitalsPlaces = safeParsePlaces(nearest_hospitals);
      const hospitalsCountNum = toNumber(hospitals_count) || hospitalsPlaces.length;
      if (hospitalsCountNum > 0 || hospitalsPlaces.length > 0) {
        amenities.push({
          type: 'Hospitals',
          count: hospitalsCountNum,
          places: hospitalsPlaces,
        });
      }

      const mallsPlaces = safeParsePlaces(nearest_shopping_malls);
      const mallsCountNum = toNumber(shopping_malls_count) || mallsPlaces.length;
      if (mallsCountNum > 0 || mallsPlaces.length > 0) {
        amenities.push({
          type: 'Shopping Malls',
          count: mallsCountNum,
          places: mallsPlaces,
        });
      }

      const schoolsPlaces = safeParsePlaces(nearest_schools);
      const schoolsCountNum = toNumber(schools_count) || schoolsPlaces.length;
      if (schoolsCountNum > 0 || schoolsPlaces.length > 0) {
        amenities.push({
          type: 'Schools',
          count: schoolsCountNum,
          places: schoolsPlaces,
        });
      }

      // Restaurants: combine all nearby plus high-rated list for richer info
      const restaurantsPlaces = safeParsePlaces(nearest_restaurants);
      const highRatedPlaces = safeParsePlaces(high_rated_restaurants);
      const mergedRestaurants = [...restaurantsPlaces];
      for (const hr of highRatedPlaces) {
        if (!mergedRestaurants.find(p => p.name === hr.name)) {
          mergedRestaurants.push(hr);
        }
      }
      const restaurantsCountNum = toNumber(restaurants_count) || mergedRestaurants.length;
      if (restaurantsCountNum > 0 || mergedRestaurants.length > 0) {
        amenities.push({
          type: 'Restaurants',
          count: restaurantsCountNum,
          places: mergedRestaurants,
        });
      }

      const supermarketsPlaces = safeParsePlaces(nearest_supermarkets);
      const supermarketsCountNum = toNumber(supermarkets_count) || supermarketsPlaces.length;
      if (supermarketsCountNum > 0 || supermarketsPlaces.length > 0) {
        amenities.push({
          type: 'Supermarkets',
          count: supermarketsCountNum,
          places: supermarketsPlaces,
        });
      }

      const itOfficesPlaces = safeParsePlaces(nearest_it_offices);
      const itOfficesCountNum = toNumber(it_offices_count) || itOfficesPlaces.length;
      if (itOfficesCountNum > 0 || itOfficesPlaces.length > 0) {
        amenities.push({
          type: 'IT Companies',
          count: itOfficesCountNum,
          places: itOfficesPlaces,
        });
      }

      const transitPoints: TransitInfo[] = [];

      const metroPlaces = safeParsePlaces(nearest_metro_station);
      for (const m of metroPlaces) {
        transitPoints.push({
          name: m.name,
          distance: m.distance,
          duration: m.duration,
          type: 'metro',
        });
      }

      const railwayPlaces = safeParsePlaces(nearest_railway_station);
      for (const r of railwayPlaces) {
        transitPoints.push({
          name: r.name,
          distance: r.distance,
          duration: r.duration,
          type: 'train',
        });
      }

      const orrPlaces = safeParsePlaces(nearest_orr_access);
      for (const o of orrPlaces) {
        transitPoints.push({
          name: o.name,
          distance: o.distance,
          duration: o.duration,
          type: 'highway',
        });
      }

      if (amenities.length === 0 && transitPoints.length === 0) {
        setData(null);
      } else {
        setData({ amenities, transitPoints });
      }
      setError(null);
    } catch (err) {
      console.error('PropertyNearbyPlaces: failed to build nearby places data', err);
      setError('Nearby amenities information is not available for this property.');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [
    property_id,
    latitude,
    longitude,
    propertyName,
    hospitals_count,
    shopping_malls_count,
    schools_count,
    restaurants_count,
    supermarkets_count,
    it_offices_count,
    metro_stations_count,
    railway_stations_count,
    nearest_hospitals,
    nearest_shopping_malls,
    nearest_schools,
    nearest_restaurants,
    high_rated_restaurants,
    nearest_supermarkets,
    nearest_it_offices,
    nearest_metro_station,
    nearest_railway_station,
    nearest_orr_access,
  ]);

  if (isLoading) {
    return (
      <div className="py-4">
        <div className="h-24 bg-gray-100 rounded-lg animate-pulse"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="py-4">
        <p className="text-gray-500 text-center">
          {error || 'Nearby amenities information is not available for this property.'}
        </p>
      </div>
    );
  }

  const toggleCategory = (categoryType: string) => {
    if (expandedCategory === categoryType) {
      setExpandedCategory(null);
    } else {
      setExpandedCategory(categoryType);
    }
  };

  return (
    <div className="py-4 space-y-8">
      {/* Nearby Amenities Section - Only show when not in transportation-only mode */}
      {!showTransportationOnly && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-semibold mb-5 text-blue-700">Nearby Amenities (Within 5km)</h3>
          <p className="text-sm text-gray-600 mb-5">High-rated places near this property</p>
          <div className="space-y-4">
            {data.amenities.map((amenity) => (
              <div key={amenity.type} className="bg-gray-50 rounded-lg overflow-hidden shadow-sm">
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => toggleCategory(amenity.type)}
                >
                  <div className="flex items-center gap-3">
                    <PlaceIcon type={amenity.type} />
                    <div>
                      <p className="font-medium">{amenity.count}</p>
                      <p className="text-sm text-gray-600">{amenity.type}</p>
                    </div>
                  </div>
                  {amenity.count > 0 && (
                    expandedCategory === amenity.type 
                      ? <ChevronUp className="h-5 w-5 text-gray-500" /> 
                      : <ChevronDown className="h-5 w-5 text-gray-500" />
                  )}
                </div>

                {/* Detailed places list */}
                {expandedCategory === amenity.type && amenity.places.length > 0 && (
                  <div className="border-t border-gray-200 divide-y divide-gray-200">
                    {amenity.places.map((place, idx) => (
                      <div key={idx} className="p-3 pl-12 hover:bg-gray-100">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{place.name}</p>
                          {place.rating && (
                            <div className="flex items-center gap-1 text-amber-500">
                              <Star className="h-4 w-4 fill-current" />
                              <span className="text-sm">{place.rating.toFixed(1)}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-sm text-gray-600 mt-1">
                          <p>Distance: {place.distance}</p>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{place.duration}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transportation & Connectivity Section – dropdown-style UI like amenities */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-xl font-semibold mb-4 text-blue-700">Transportation & Connectivity</h3>
        <p className="text-sm text-gray-600 mb-5">Nearby transit points for easy commute</p>

        {data.transitPoints.length === 0 ? (
          <p className="text-gray-500">No transit information available</p>
        ) : (
          <div className="space-y-4">
            {['metro', 'train', 'highway'].map((categoryType) => {
              const label =
                categoryType === 'metro'
                  ? 'Metro Stations'
                  : categoryType === 'train'
                  ? 'Railway Stations'
                  : 'Highways / ORR Access';

              const points = data.transitPoints.filter((t) => t.type === categoryType);
              if (!points.length) return null;

              const isExpanded = expandedCategory === `transit-${categoryType}`;

              return (
                <div
                  key={categoryType}
                  className="bg-gray-50 rounded-lg overflow-hidden shadow-sm"
                >
                  <div
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() =>
                      setExpandedCategory(isExpanded ? null : `transit-${categoryType}`)
                    }
                  >
                    <div className="flex items-center gap-3">
                      <TransitIcon type={categoryType} />
                      <div>
                        <p className="font-medium">{points.length}</p>
                        <p className="text-sm text-gray-600">{label}</p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-gray-500 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-200 divide-y divide-gray-200">
                      {points.map((transit, index) => (
                        <div key={index} className="p-3 pl-12 hover:bg-gray-100">
                          <div className="flex items-center justify-between">
                            <p className="font-medium">{transit.name}</p>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            Distance: {transit.distance}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default PropertyNearbyPlaces;