import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useSearch } from 'wouter';
import { 
  SearchIcon, FilterIcon, HomeIcon, MapPinIcon, BedDoubleIcon, Calendar as CalendarIcon, 
  X, ChevronLeft, ChevronRight, MapIcon, ListIcon, Target, AlertCircle, 
  SearchX, Loader2, ChevronDown, Building2, Ruler, Wallet, Calendar, MapPin,
  Shield, Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { BrandLoader } from '@/components/ui/brand-loader';
import AntiScrapingPropertyCard from '@/components/AntiScrapingPropertyCard';
import { antiScrapingSystem } from '@/lib/advancedAntiScraping';

export default function AllPropertiesPageSecure() {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [showFilters, setShowFilters] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [encryptedProperties, setEncryptedProperties] = useState<any[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [, setLocation] = useLocation();

  // Track user behavior
  const pageViewTime = useRef(Date.now());
  const propertyViewCount = useRef(0);

  // Fetch encrypted properties with advanced protection
  useEffect(() => {
    const fetchEncryptedProperties = async () => {
      try {
        // Check if user is likely a bot
        if (antiScrapingSystem.isLikelyBot()) {
          console.warn('Bot-like behavior detected, limiting access');
          return;
        }

        setIsLoadingProperties(true);
        
        // Add random delay to prevent timing attacks
        await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));
        
        console.warn('[DEPRECATED] AllPropertiesPageSecure: Express backend removed.');
        throw new Error('Express backend removed');
      } catch (error) {
        console.error('Error fetching properties:', error);
      } finally {
        setIsLoadingProperties(false);
      }
    };

    fetchEncryptedProperties();
  }, [currentPage, searchTerm]);

  // Monitor property viewing patterns
  useEffect(() => {
    const checkViewingPattern = () => {
      const timeSincePageLoad = Date.now() - pageViewTime.current;
      const viewRate = propertyViewCount.current / (timeSincePageLoad / 1000);
      
      // If viewing more than 1 property per second, it's suspicious
      if (viewRate > 1 && propertyViewCount.current > 5) {
        console.warn('Rapid property viewing detected');
        antiScrapingSystem.getSuspicionLevel(); // Increase suspicion
      }
    };

    const interval = setInterval(checkViewingPattern, 5000);
    return () => clearInterval(interval);
  }, []);

  // Paginated properties
  const itemsPerPage = 12;
  const paginatedProperties = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return encryptedProperties.slice(startIndex, startIndex + itemsPerPage);
  }, [encryptedProperties, currentPage]);

  const totalPages = Math.ceil(encryptedProperties.length / itemsPerPage);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const params = new URLSearchParams(searchString);
    params.set('page', page.toString());
    setLocation(`/all-properties?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-50" data-protected>
      {/* Security Notice */}
      <div className="bg-blue-50 border-b border-blue-200 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center space-x-2">
          <Shield className="h-5 w-5 text-blue-600" />
          <p className="text-sm text-blue-800">
            This page is protected with advanced anti-scraping technology to ensure data security
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <h1 className="text-2xl font-bold text-gray-900">
              All Properties ({encryptedProperties.length})
            </h1>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => setShowMap(!showMap)}
                className="flex items-center space-x-2"
              >
                {showMap ? <ListIcon className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
                <span>{showMap ? 'List View' : 'Map View'}</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2"
              >
                <FilterIcon className="h-4 w-4" />
                <span>Filters</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoadingProperties ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <BrandLoader size="lg" />
          </div>
        ) : encryptedProperties.length === 0 ? (
          <Card className="p-12 text-center">
            <SearchX className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Properties Found</h3>
            <p className="text-gray-600">Try adjusting your filters or search criteria</p>
          </Card>
        ) : (
          <>
            {/* Property Grid with Anti-Scraping Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-property-grid>
              {paginatedProperties.map((encryptedProperty, index) => (
                <div 
                  key={encryptedProperty._id} 
                  data-property-card
                  onMouseEnter={() => {
                    propertyViewCount.current++;
                  }}
                >
                  <AntiScrapingPropertyCard
                    encryptedData={encryptedProperty}
                    index={index}
                  />
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          className="w-10"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Anti-Scraping Indicator */}
      <div className="fixed bottom-4 right-4 opacity-50">
        <Lock className="h-6 w-6 text-gray-600" />
      </div>
    </div>
  );
}