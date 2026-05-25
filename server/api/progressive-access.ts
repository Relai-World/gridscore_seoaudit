import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// Store session data for progressive access control
const sessionData = new Map<string, {
  viewedPages: Set<number>;
  lastPageView: number;
  totalPropertiesViewed: number;
  sessionStart: number;
  fingerprint: string;
  suspicious: boolean;
}>();

// Generate session ID from request
const getSessionId = (req: Request): string => {
  const ip = req.ip || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  const acceptLanguage = req.headers['accept-language'] || 'unknown';
  
  // Create a fingerprint from request data
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${ip}-${userAgent}-${acceptLanguage}`)
    .digest('hex');
    
  return fingerprint;
};

// Track page views and detect suspicious patterns
export const trackPageView = (req: Request, res: Response, next: NextFunction) => {
  const sessionId = getSessionId(req);
  const page = parseInt(req.query.page as string) || 1;
  const now = Date.now();
  
  if (!sessionData.has(sessionId)) {
    sessionData.set(sessionId, {
      viewedPages: new Set([page]),
      lastPageView: now,
      totalPropertiesViewed: 0,
      sessionStart: now,
      fingerprint: sessionId,
      suspicious: false
    });
    return next();
  }
  
  const session = sessionData.get(sessionId)!;
  
  // Check for suspicious patterns
  const timeSinceLastView = now - session.lastPageView;
  const sessionDuration = now - session.sessionStart;
  const pagesPerMinute = (session.viewedPages.size / (sessionDuration / 60000));
  
  // Detect rapid page switching (bot behavior)
  if (timeSinceLastView < 1000 && session.viewedPages.size > 3) { // Less than 1 second between pages
    session.suspicious = true;
    console.log(`Suspicious rapid page switching from session ${sessionId}`);
  }
  
  // Detect systematic scraping (viewing pages in sequence)
  const pageNumbers = Array.from(session.viewedPages).sort((a, b) => a - b);
  let sequential = true;
  for (let i = 1; i < pageNumbers.length; i++) {
    if (pageNumbers[i] !== pageNumbers[i-1] + 1) {
      sequential = false;
      break;
    }
  }
  
  if (sequential && pageNumbers.length > 5) {
    session.suspicious = true;
    console.log(`Suspicious sequential page viewing from session ${sessionId}`);
  }
  
  // Detect high page view rate
  if (pagesPerMinute > 10 && session.viewedPages.size > 5) {
    session.suspicious = true;
    console.log(`Suspicious page view rate from session ${sessionId}: ${pagesPerMinute} pages/min`);
  }
  
  // Update session data
  session.viewedPages.add(page);
  session.lastPageView = now;
  
  next();
};

// Limit access based on behavior
export const progressiveAccessControl = (req: Request, res: Response, next: NextFunction) => {
  const sessionId = getSessionId(req);
  const page = parseInt(req.query.page as string) || 1;
  const session = sessionData.get(sessionId);
  
  if (!session) {
    return next();
  }
  
  // Free access to first 3 pages for everyone
  if (page <= 3) {
    return next();
  }
  
  // If suspicious behavior detected, limit to first 3 pages only
  if (session.suspicious) {
    return res.status(403).json({
      error: 'Access restricted',
      message: 'Due to unusual browsing patterns, access is limited. Please contact support if you need more information.',
      allowedPages: 3
    });
  }
  
  // Limit non-authenticated users to 10 pages
  if (page > 10 && !req.headers.authorization) {
    return res.status(403).json({
      error: 'Authentication required',
      message: 'To view more properties, please sign in or contact our sales team.',
      allowedPages: 10
    });
  }
  
  // Allow access
  next();
};

// Implement data masking for higher page numbers
export const maskSensitiveData = (properties: any[], page: number, isAuthenticated: boolean) => {
  // First 3 pages: Full data for everyone
  if (page <= 3) {
    return properties;
  }
  
  // Pages 4-10: Partial data for non-authenticated users
  if (page <= 10 && !isAuthenticated) {
    return properties.map(prop => ({
      ...prop,
      // Hide exact price, show range
      PriceSheet: undefined,
      priceRange: getPriceRange(prop.PriceSheet || prop.minimumBudget),
      // Hide exact address
      exactLocation: undefined,
      area: prop.AreaName || prop.Area,
      // Hide contact details
      contactNumber: 'Sign in to view',
      // Keep other essential info
      ProjectName: prop.ProjectName,
      BuilderName: prop.BuilderName,
      configurations: prop.configurations,
      images: prop.images
    }));
  }
  
  // Beyond page 10: Require authentication
  return [];
};

// Helper to get price range
const getPriceRange = (price: number): string => {
  if (!price) return 'Contact for price';
  
  const crore = 10000000;
  const lakh = 100000;
  
  if (price < 50 * lakh) return 'Under 50L';
  if (price < crore) return '50L - 1Cr';
  if (price < 2 * crore) return '1Cr - 2Cr';
  if (price < 3 * crore) return '2Cr - 3Cr';
  if (price < 5 * crore) return '3Cr - 5Cr';
  return 'Above 5Cr';
};

// Clean up old sessions periodically
setInterval(() => {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  sessionData.forEach((session, id) => {
    if (now - session.sessionStart > maxAge) {
      sessionData.delete(id);
    }
  });
}, 60 * 60 * 1000); // Clean up every hour

// Export session analytics
export const getSessionAnalytics = (req: Request, res: Response) => {
  const analytics = {
    totalSessions: sessionData.size,
    suspiciousSessions: Array.from(sessionData.values()).filter(s => s.suspicious).length,
    averagePagesViewed: Array.from(sessionData.values()).reduce((sum, s) => sum + s.viewedPages.size, 0) / sessionData.size || 0,
    sessions: Array.from(sessionData.entries()).map(([id, data]) => ({
      id: id.substring(0, 8) + '...',
      pagesViewed: data.viewedPages.size,
      suspicious: data.suspicious,
      duration: Date.now() - data.sessionStart
    }))
  };
  
  res.json(analytics);
};