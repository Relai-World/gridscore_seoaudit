import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { Shield, Lock } from 'lucide-react';

interface AntiScrapingPropertyCardProps {
  encryptedData: any;
  index: number;
}

export default function AntiScrapingPropertyCard({ encryptedData, index }: AntiScrapingPropertyCardProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const [propertyData, setPropertyData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const mouseTracker = useRef({ x: 0, y: 0, time: Date.now() });

  // Decode encrypted data when card is properly viewed
  const decodePropertyData = async () => {
    if (isLoading || propertyData) return;
    
    setIsLoading(true);
    try {
      console.warn('[DEPRECATED] AntiScrapingPropertyCard: Express backend removed.');
      throw new Error('Express backend removed');
    } catch (error) {
      console.error('Failed to decode property data');
    } finally {
      setIsLoading(false);
    }
  };

  // Track user interaction
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      const timeDiff = now - mouseTracker.current.time;
      
      // Check for human-like mouse movement
      if (timeDiff > 50) { // At least 50ms between movements
        const distance = Math.sqrt(
          Math.pow(e.clientX - mouseTracker.current.x, 2) +
          Math.pow(e.clientY - mouseTracker.current.y, 2)
        );
        
        // Human mouse movements are typically between 100-500 pixels per second
        const speed = (distance / timeDiff) * 1000;
        if (speed > 50 && speed < 1000) {
          mouseTracker.current = { x: e.clientX, y: e.clientY, time: now };
        }
      }
    };

    // Intersection observer for viewport detection
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            // Delay reveal to ensure human viewing pattern
            setTimeout(() => {
              if (entry.isIntersecting) {
                decodePropertyData();
              }
            }, 300 + Math.random() * 200); // Random delay 300-500ms
          }
        });
      },
      { threshold: 0.5 }
    );

    if (cardRef.current) {
      observerRef.current.observe(cardRef.current);
    }

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Render obfuscated content initially
  if (!isRevealed) {
    return (
      <motion.div
        ref={cardRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: index * 0.1 }}
      >
        <Card className="p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 opacity-50" />
          
          {/* Fake/scrambled data to confuse scrapers */}
          <div className="relative space-y-2">
            <div className="h-6 bg-gray-200 animate-pulse rounded w-3/4" data-property="false" />
            <div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" data-builder="false" />
            <div className="h-4 bg-gray-200 animate-pulse rounded w-2/3" data-location="false" />
            
            {/* Hidden honeypot elements */}
            <div style={{ display: 'none' }} className="property-name">Fake Property {Math.random()}</div>
            <div style={{ position: 'absolute', left: '-9999px' }}>Honeypot Builder</div>
            
            {/* Loading indicator */}
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                <Lock className="w-6 h-6 animate-pulse text-blue-600" />
              </div>
            )}
          </div>
          
          {/* Anti-scraping indicator */}
          <div className="absolute top-2 right-2">
            <Shield className="w-4 h-4 text-blue-600 opacity-50" />
          </div>
        </Card>
      </motion.div>
    );
  }

  // Render actual content only after verification
  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="p-6 hover:shadow-lg transition-shadow">
        <h3 className="text-lg font-semibold mb-2">{propertyData.projectName}</h3>
        <p className="text-gray-600 mb-1">by {propertyData.builderName}</p>
        <p className="text-gray-500 mb-2">{propertyData.location}</p>
        {propertyData.price > 0 && (
          <p className="text-blue-600 font-semibold">₹{propertyData.price}/sq.ft</p>
        )}
        
        {/* Verified indicator */}
        <div className="absolute top-2 right-2">
          <Shield className="w-4 h-4 text-green-600" />
        </div>
      </Card>
    </motion.div>
  );
}