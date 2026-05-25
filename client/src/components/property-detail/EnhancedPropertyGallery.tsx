import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, Grid3X3 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EnhancedPropertyGalleryProps {
  images: string[];
  propertyName: string;
}

const EnhancedPropertyGallery: React.FC<EnhancedPropertyGalleryProps> = ({ images, propertyName }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Filter out Google Maps URLs and invalid images
  const validImages = React.useMemo(() => {
    if (!images || images.length === 0) return ['/relai-property-fallback.jpg'];

    const filtered = images.filter(img =>
      img &&
      !img.includes('maps.googleapis.com') &&
      !img.includes('googleusercontent.com') &&
      img !== '__FETCH_FROM_GOOGLE_MAPS__'
    );

    return filtered.length > 0 ? filtered : ['/relai-property-fallback.jpg'];
  }, [images]);

  const openLightbox = (index: number) => {
    setSelectedIndex(index);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prevIndex) => (prevIndex + 1) % validImages.length);
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prevIndex) => (prevIndex - 1 + validImages.length) % validImages.length);
  };

  // Keyboard navigation for lightbox
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isLightboxOpen) return;
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'Escape') closeLightbox();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, validImages.length]);

  if (!validImages || validImages.length === 0) {
    return (
      <div className="aspect-[16/9] bg-gray-200 rounded-lg flex items-center justify-center">
        <img src="/relai-property-fallback.jpg" alt="No images" className="w-full h-full object-cover rounded-lg" />
      </div>
    );
  }

  // Bento Grid Renderers
  const renderBentoGrid = () => {
    const itemCount = validImages.length;

    // Mobile/Tablet View (Standard Carousel-ish or Simple Stack)
    // We'll use a hidden class for desktop and block for mobile if we want separate layouts,
    // but CSS grid with responsive classes is better.

    if (itemCount === 1) {
      return (
        <div
          className="w-full h-[300px] md:h-[500px] rounded-2xl overflow-hidden cursor-pointer relative group"
          onClick={() => openLightbox(0)}
        >
          <img
            src={validImages[0]}
            alt={propertyName}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          <Button
            className="absolute bottom-4 right-4 bg-white/90 text-black hover:bg-white border-none gap-2 z-10"
            onClick={(e) => { e.stopPropagation(); openLightbox(0); }}
          >
            <Grid3X3 className="w-4 h-4" /> Show all photos
          </Button>
        </div>
      );
    }

    if (itemCount === 2) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 h-[300px] md:h-[500px]">
          {validImages.map((img, idx) => (
            <div
              key={idx}
              className="relative h-full rounded-2xl overflow-hidden cursor-pointer group"
              onClick={() => openLightbox(idx)}
            >
              <img
                src={img}
                alt={`${propertyName} ${idx + 1}`}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
              {idx === 1 && (
                <Button
                  className="absolute bottom-4 right-4 bg-white/90 text-black hover:bg-white border-none gap-2 z-10"
                  onClick={(e) => { e.stopPropagation(); openLightbox(0); }}
                >
                  <Grid3X3 className="w-4 h-4" /> Show all photos
                </Button>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (itemCount === 3) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-[400px] md:h-[500px]">
          {/* Main Large Image */}
          <div
            className="md:col-span-2 md:row-span-2 rounded-2xl overflow-hidden cursor-pointer relative group"
            onClick={() => openLightbox(0)}
          >
            <img
              src={validImages[0]}
              alt={propertyName}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>
          {/* Side Images */}
          <div
            className="md:col-span-2 md:row-span-1 rounded-2xl overflow-hidden cursor-pointer relative group"
            onClick={() => openLightbox(1)}
          >
            <img src={validImages[1]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>
          <div
            className="md:col-span-2 md:row-span-1 rounded-2xl overflow-hidden cursor-pointer relative group"
            onClick={() => openLightbox(2)}
          >
            <img src={validImages[2]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
            <Button
              className="absolute bottom-4 right-4 bg-white/90 text-black hover:bg-white border-none gap-2 z-10"
              onClick={(e) => { e.stopPropagation(); openLightbox(0); }}
            >
              <Grid3X3 className="w-4 h-4" /> Show all photos
            </Button>
          </div>
        </div>
      );
    }

    if (itemCount === 4) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-[400px] md:h-[500px]">
          <div
            className="md:col-span-2 md:row-span-2 rounded-2xl overflow-hidden cursor-pointer relative group"
            onClick={() => openLightbox(0)}
          >
            <img src={validImages[0]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>
          <div className="md:col-span-1 md:row-span-2 rounded-2xl overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(1)}>
            <img src={validImages[1]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>
          <div className="md:col-span-1 md:row-span-1 rounded-2xl overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(2)}>
            <img src={validImages[2]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>
          <div className="md:col-span-1 md:row-span-1 rounded-2xl overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(3)}>
            <img src={validImages[3]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
            <Button
              className="absolute bottom-4 right-4 bg-white/90 text-black hover:bg-white border-none gap-2 z-10"
              onClick={(e) => { e.stopPropagation(); openLightbox(0); }}
            >
              <Grid3X3 className="w-4 h-4" /> Show all photos
            </Button>
          </div>
        </div>
      );
    }

    // Default: 5+ images (The Full Bento Grid)
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-[400px] md:h-[500px]">
        {/* Main Image (Left) - Spans 2 cols, 2 rows */}
        <div
          className="md:col-span-2 md:row-span-2 rounded-l-2xl overflow-hidden cursor-pointer relative group"
          onClick={() => openLightbox(0)}
        >
          <img
            src={validImages[0]}
            alt={propertyName}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
        </div>

        {/* Right Grid - 4 images */}
        <div className="md:col-span-1 md:row-span-1 relative overflow-hidden cursor-pointer group" onClick={() => openLightbox(1)}>
          <img src={validImages[1]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
        </div>

        <div className="md:col-span-1 md:row-span-1 rounded-tr-2xl overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(2)}>
          <img src={validImages[2]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
        </div>

        <div className="md:col-span-1 md:row-span-1 overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(3)}>
          <img src={validImages[3]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
        </div>

        <div className="md:col-span-1 md:row-span-1 rounded-br-2xl overflow-hidden cursor-pointer relative group" onClick={() => openLightbox(4)}>
          <img src={validImages[4]} alt={propertyName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />

          {/* Overlay Button */}
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
          <Button
            className="absolute bottom-4 right-4 bg-white text-black hover:bg-gray-100 border-none gap-2 z-10 shadow-lg font-semibold"
            size="sm"
            onClick={(e) => { e.stopPropagation(); openLightbox(0); }}
          >
            <Grid3X3 className="w-4 h-4" /> Show all photos
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full select-none">
      {/* Mobile Swipe Indicator / Carousel (Simple scroll for now if we want, but grid stacks naturally on mobile with CSS above. 
          Actually, the CSS above uses `grid-cols-1 md:grid-cols-X` so it stacks vertically on mobile. 
          Ideally mobile should be a horizontal scroll or swipe. 
          Let's enforce mobile horizontal scroll for better UX if needed.
      */}

      {/* Desktop/Tablet Grid */}
      <div className="hidden md:block">
        {renderBentoGrid()}
      </div>

      {/* Mobile View - Horizontal Scroll Snap */}
      <div className="md:hidden relative h-[300px] w-full rounded-2xl overflow-hidden group">
        {/* Just show main image with overlay for simplicity on mobile as Bento is hard to adapt. 
             OR use a simple swipeable container. 
             Let's use the lightbox trigger on a single hero image for mobile.
         */}
        <div
          className="w-full h-full relative"
          onClick={() => openLightbox(0)}
        >
          <img
            src={validImages[0]}
            alt={propertyName}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/10" />
          <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1">
            <Grid3X3 className="w-3 h-3" />
            <span>1/{validImages.length}</span>
          </div>
        </div>
        {/* Hint to swipe/click */}
      </div>

      {isLightboxOpen && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center backdrop-blur-sm"
            onClick={closeLightbox}
          >
            <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
              {/* Header */}
              <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 text-white">
                <span className="font-medium text-lg hidden md:block">{propertyName}</span>
                <span className="text-gray-400 text-sm">
                  {selectedIndex + 1} / {validImages.length}
                </span>
                <button
                  onClick={closeLightbox}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Main Image */}
              <div
                className="relative max-w-7xl w-full h-full flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={validImages[selectedIndex]}
                  alt={`${propertyName} - ${selectedIndex + 1}`}
                  className="max-h-[85vh] max-w-full object-contain shadow-2xl rounded-sm"
                  onError={(e) => {
                    e.currentTarget.src = '/relai-property-fallback.jpg';
                    e.currentTarget.onerror = null;
                  }}
                />
              </div>

              {/* Navigation Arrows */}
              {validImages.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 md:left-8 top-1/2 -translate-y-1/2 text-white bg-black/50 hover:bg-black/80 rounded-full p-3 transition-all transform hover:scale-110"
                  >
                    <ChevronLeft className="h-6 w-6 md:h-8 md:w-8" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 md:right-8 top-1/2 -translate-y-1/2 text-white bg-black/50 hover:bg-black/80 rounded-full p-3 transition-all transform hover:scale-110"
                  >
                    <ChevronRight className="h-6 w-6 md:h-8 md:w-8" />
                  </button>
                </>
              )}

              {/* Thumbnails Strip (Optional - kept simple for now) */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 hidden md:flex gap-2 p-2 bg-black/40 rounded-full max-w-[90vw] overflow-x-auto scrollbar-hide">
                {validImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={(e) => { e.stopPropagation(); setSelectedIndex(idx); }}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${selectedIndex === idx ? 'border-white scale-110' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                  >
                    <img src={img} className="w-full h-full object-cover" alt="" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default EnhancedPropertyGallery;