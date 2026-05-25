import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HoneypotPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSuspiciousBehavior?: () => void;
}

export default function HoneypotPagination({ 
  currentPage, 
  totalPages, 
  onPageChange,
  onSuspiciousBehavior 
}: HoneypotPaginationProps) {
  const [clickTimestamps, setClickTimestamps] = useState<number[]>([]);
  const [honeypotTriggered, setHoneypotTriggered] = useState(false);
  
  // Hidden honeypot buttons with randomized positions
  const honeypotStyle: React.CSSProperties = {
    position: 'absolute',
    left: '-9999px',
    width: '1px',
    height: '1px',
    opacity: 0,
    pointerEvents: 'auto',
    zIndex: -1
  };
  
  // Track click patterns
  const handlePageClick = (page: number, isHoneypot = false) => {
    if (isHoneypot) {
      console.warn('Honeypot pagination triggered!');
      setHoneypotTriggered(true);
      if (onSuspiciousBehavior) {
        onSuspiciousBehavior();
      }
      return;
    }
    
    const now = Date.now();
    const recentClicks = [...clickTimestamps, now].filter(t => now - t < 5000);
    setClickTimestamps(recentClicks);
    
    // Detect rapid clicking (more than 5 clicks in 5 seconds)
    if (recentClicks.length > 5) {
      console.warn('Rapid pagination detected!');
      if (onSuspiciousBehavior) {
        onSuspiciousBehavior();
      }
      return;
    }
    
    // Add random delay to prevent automated clicking
    const delay = Math.random() * 300 + 200; // 200-500ms random delay
    setTimeout(() => {
      onPageChange(page);
    }, delay);
  };
  
  // Generate page numbers with gaps
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const delta = 2; // Pages to show around current page
    
    if (totalPages <= 7) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show first page
      pages.push(1);
      
      // Show pages around current page
      const start = Math.max(2, currentPage - delta);
      const end = Math.min(totalPages - 1, currentPage + delta);
      
      if (start > 2) pages.push('...');
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      
      if (end < totalPages - 1) pages.push('...');
      
      // Show last page
      pages.push(totalPages);
    }
    
    return pages;
  };
  
  // Add invisible text to prevent scraping
  const invisibleText = (
    <span style={{ 
      position: 'absolute', 
      fontSize: '0.001px', 
      color: 'transparent',
      userSelect: 'none'
    }}>
      {/* Random text to confuse scrapers */}
      Page {Math.floor(Math.random() * 1000)} of {Math.floor(Math.random() * 1000)}
    </span>
  );
  
  if (honeypotTriggered) {
    return (
      <div className="flex justify-center items-center py-8">
        <p className="text-red-600 font-semibold">
          Automated behavior detected. Please refresh the page.
        </p>
      </div>
    );
  }
  
  return (
    <div className="flex items-center justify-center space-x-2 py-8 relative">
      {/* Honeypot buttons - invisible to users but detectable by bots */}
      <button 
        style={honeypotStyle}
        onClick={() => handlePageClick(currentPage + 1, true)}
        aria-hidden="true"
        tabIndex={-1}
      >
        Next Page
      </button>
      
      <button 
        style={honeypotStyle}
        onClick={() => handlePageClick(totalPages, true)}
        aria-hidden="true"
        tabIndex={-1}
      >
        Last Page
      </button>
      
      {/* Real pagination */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => handlePageClick(currentPage - 1)}
        disabled={currentPage === 1}
        className="relative"
      >
        <ChevronLeft className="h-4 w-4" />
        {invisibleText}
      </Button>
      
      {getPageNumbers().map((page, index) => (
        <React.Fragment key={index}>
          {page === '...' ? (
            <span className="px-2 text-gray-400">...</span>
          ) : (
            <Button
              variant={currentPage === page ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePageClick(page as number)}
              className="min-w-[40px] relative"
            >
              {page}
              {index % 2 === 0 && invisibleText}
            </Button>
          )}
        </React.Fragment>
      ))}
      
      <Button
        variant="outline"
        size="sm"
        onClick={() => handlePageClick(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="relative"
      >
        <ChevronRight className="h-4 w-4" />
        {invisibleText}
      </Button>
      
      {/* Decoy next button with wrong data attribute */}
      <button 
        data-page={currentPage - 1}
        data-action="previous"
        style={{ display: 'none' }}
        onClick={() => handlePageClick(1, true)}
      >
        Hidden Next
      </button>
    </div>
  );
}