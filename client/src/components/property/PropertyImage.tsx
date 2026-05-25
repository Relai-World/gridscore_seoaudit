import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PropertyImageProps {
  images: string[];
  propertyName: string;
  location?: string;
  builderName?: string;
  className?: string;
  imageClassName?: string;
  disableImageCarousel?: boolean;
}

const PropertyImage: React.FC<PropertyImageProps> = ({ images, propertyName, location, builderName, className, imageClassName = "", disableImageCarousel = false }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<string[]>([]);
  const [error] = useState<string | null>(null);

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? loadedImages.length - 1 : prevIndex - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prevIndex) => (prevIndex === loadedImages.length - 1 ? 0 : prevIndex + 1));
  };

  useEffect(() => {
    // Only use images from Supabase (API returns http/https URLs). No codebase or local paths.
    let validImages: string[] = [];
    if (images && images.length > 0) {
      validImages = images.filter(
        (img): img is string =>
          typeof img === 'string' &&
          img.length > 0 &&
          (img.startsWith('http://') || img.startsWith('https://'))
      );
    }
    setLoadedImages(validImages);
  }, [images]);



  if (error || !loadedImages || loadedImages.length === 0) {
    return (
      <div className={`relative w-full h-full bg-gray-100 ${className} overflow-hidden`}>
        <img
          src="/fallback-property.jpg"
          alt="Property Placeholder"
          className={`w-full h-full object-cover opacity-80 ${imageClassName}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full ${className}`}>
      <img
        src={loadedImages[currentIndex] || loadedImages[0] || '/fallback-property.jpg'}
        alt={`${propertyName} in ${location || 'Hyderabad'} - ${builderName || 'Relai Verified'} - Image ${currentIndex + 1}`}
        className={`w-full h-full object-cover ${imageClassName}`}
        data-pattern-index="0"
        onError={(e) => {
          const target = e.currentTarget;
          const src = target.src;
          if (src.includes('fallback-property.jpg') || src.includes('relai-placeholder.png')) return;
          // Try next image from Supabase list if any
          if (loadedImages.length > 1) {
            const idx = parseInt(target.getAttribute('data-pattern-index') || '0', 10);
            if (idx < loadedImages.length - 1) {
              const nextSrc = loadedImages[idx + 1];
              target.setAttribute('data-pattern-index', String(idx + 1));
              target.src = nextSrc;
              return;
            }
          }
          target.src = '/fallback-property.jpg';
          target.onerror = null;
        }}
      />

      {loadedImages.length > 1 && !disableImageCarousel && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-1 rounded-full hover:bg-opacity-75 transition-opacity"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-1 rounded-full hover:bg-opacity-75 transition-opacity"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded-full">
            {currentIndex + 1} / {loadedImages.length}
          </div>
        </>
      )}
    </div>
  );
};

export default PropertyImage; 