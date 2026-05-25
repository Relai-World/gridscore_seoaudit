import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';

/**
 * ScrollToTop Component
 * Automatically scrolls to the top of the page when the route changes
 * This more robust implementation ensures it works across all browsers and with different navigation patterns
 */
export default function ScrollToTop() {
  const [location] = useLocation();
  const prevLocationRef = useRef(location);

  useEffect(() => {
    // If the location has changed
    if (location !== prevLocationRef.current) {
      // Only scroll for route changes, use requestAnimationFrame to prevent conflicts
      requestAnimationFrame(() => {
        try {
          // Use instant scrolling to prevent conflicts with other scroll behaviors
          window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'instant'
          });
        } catch (error) {
          // Fallback for older browsers
          window.scrollTo(0, 0);
        }
      });
      
      // Update the previous location reference
      prevLocationRef.current = location;
    }
  }, [location]);

  // This component doesn't render anything
  return null;
}