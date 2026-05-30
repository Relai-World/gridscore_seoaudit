import { Request, Response, NextFunction } from 'express';

// Legacy rate limiting store (keeping for compatibility)
const requestCounts = new Map<string, { count: number, lastReset: number, blocked: boolean }>();

// Create rate limiting middleware (legacy version)
export const createRateLimit = (windowMs: number = 15 * 60 * 1000, max: number = 100) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    
    if (!requestCounts.has(ip)) {
      // Prevent memory exhaustion
      if (requestCounts.size > 100000) {
        console.warn('Rate limiter requestCounts exceeded 100,000 entries. Clearing to prevent OOM.');
        requestCounts.clear();
      }
      requestCounts.set(ip, { count: 1, lastReset: now, blocked: false });
      return next();
    }
    
    const data = requestCounts.get(ip)!;
    
    // Reset count if window has passed
    if (now - data.lastReset > windowMs) {
      data.count = 1;
      data.lastReset = now;
      data.blocked = false;
      return next();
    }
    
    // Check if IP is blocked
    if (data.blocked) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded. Access temporarily blocked.',
        retryAfter: Math.ceil((windowMs - (now - data.lastReset)) / 1000)
      });
    }
    
    data.count++;
    
    // Block if limit exceeded
    if (data.count > max) {
      data.blocked = true;
      return res.status(429).json({ 
        error: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((windowMs - (now - data.lastReset)) / 1000)
      });
    }
    
    next();
  };
};

// Data obfuscation for suspicious requests
export const obfuscatePropertyDataResponse = (data: Record<string, any>, req: Request): Record<string, any> => {
  // Check if request should receive obfuscated data
  if ((req as any).returnObfuscatedData) {
    if (Array.isArray(data.properties)) {
      return {
        ...data,
        properties: data.properties.map((property: Record<string, any>) => ({
          ...property,
          projectName: `Property_${Math.random().toString(36).substr(2, 8)}`,
          developerName: `Builder_${Math.random().toString(36).substr(2, 6)}`,
          pricePerSqft: Math.floor(Math.random() * 5000) + 2000,
          price: Math.floor(Math.random() * 10000000) + 5000000,
          location: `Area_${Math.random().toString(36).substr(2, 5)}`,
          images: [], // Remove images for suspicious requests
          latitude: 0,
          longitude: 0,
          reraNumber: 'RERA' + Math.random().toString(36).substr(2, 8).toUpperCase(),
          builderContactInfo: '',
          projectDocumentsLink: ''
        }))
      };
    } else if (data.projectName) {
      // Single property obfuscation
      return {
        ...data,
        projectName: `Property_${Math.random().toString(36).substr(2, 8)}`,
        developerName: `Builder_${Math.random().toString(36).substr(2, 6)}`,
        pricePerSqft: Math.floor(Math.random() * 5000) + 2000,
        price: Math.floor(Math.random() * 10000000) + 5000000,
        location: `Area_${Math.random().toString(36).substr(2, 5)}`,
        images: [],
        latitude: 0,
        longitude: 0,
        reraNumber: 'RERA' + Math.random().toString(36).substr(2, 8).toUpperCase(),
        builderContactInfo: '',
        projectDocumentsLink: ''
      };
    }
  }
  
  return data;
};

// Enhanced browser fingerprinting for server-side detection
export const analyzeRequestFingerprint = (req: Request): { score: number, reasons: string[] } => {
  const reasons: string[] = [];
  let score = 0;
  
  const userAgent = req.headers['user-agent'] || '';
  const acceptHeader = req.headers['accept'] || '';
  const acceptLanguage = req.headers['accept-language'] || '';
  const acceptEncoding = req.headers['accept-encoding'] || '';
  
  // User agent analysis
  const suspiciousUAPatterns = [
    'python-requests', 'scrapy', 'beautifulsoup', 'curl', 'wget', 'httpie',
    'bot', 'crawler', 'spider', 'headless', 'phantom', 'selenium'
  ];
  
  suspiciousUAPatterns.forEach(pattern => {
    if (userAgent.toLowerCase().includes(pattern)) {
      score += 10;
      reasons.push(`Suspicious user agent: ${pattern}`);
    }
  });
  
  // Missing standard headers
  const isApiRoute = req.path.startsWith('/api/');
  
  if (!acceptHeader || acceptHeader === '*/*') {
    if (!isApiRoute) {
      score += 5;
      reasons.push('Missing or generic Accept header');
    }
  }
  
  if (!acceptLanguage) {
    if (!isApiRoute) {
      score += 3;
      reasons.push('Missing Accept-Language header');
    }
  }
  
  if (!acceptEncoding || !acceptEncoding.includes('gzip')) {
    if (!isApiRoute) {
      score += 3;
      reasons.push('Missing or unusual Accept-Encoding header');
    }
  }
  
  // Check for automation headers
  const automationHeaders = ['webdriver', 'selenium', 'phantom'];
  Object.keys(req.headers).forEach(header => {
    automationHeaders.forEach(auto => {
      if (header.toLowerCase().includes(auto)) {
        score += 15;
        reasons.push(`Automation header detected: ${header}`);
      }
    });
  });
  
  // Request timing analysis
  const clientTime = req.headers['x-client-time'] as string;
  if (clientTime) {
    const timeDiff = Math.abs(Date.now() - parseInt(clientTime));
    if (timeDiff > 60000) { // More than 1 minute difference
      score += 5;
      reasons.push('Suspicious client time difference');
    }
  }
  
  return { score, reasons };
};

// Advanced rate limiting with fingerprinting
export const createAdvancedRateLimit = (windowMs: number = 5 * 60 * 1000, max: number = 100) => {
  const requestData = new Map<string, { 
    count: number, 
    lastReset: number, 
    blocked: boolean,
    fingerprint: string,
    suspicionScore: number
  }>();
  
  // Clean up interval for this specific rate limiter to prevent memory leak
  setInterval(() => {
    const now = Date.now();
    const maxAge = 2 * 60 * 60 * 1000; // 2 hours
    const keysToDelete: string[] = [];
    requestData.forEach((data, ip) => {
      if (now - data.lastReset > maxAge) {
        keysToDelete.push(ip);
      }
    });
    keysToDelete.forEach(ip => requestData.delete(ip));
  }, 60 * 60 * 1000);
  
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const fingerprint = (req.headers['x-browser-fingerprint'] as string) || 'unknown';
    const now = Date.now();
    
    // Analyze request fingerprint
    const analysis = analyzeRequestFingerprint(req);
    
    if (!requestData.has(ip)) {
      // Prevent memory exhaustion
      if (requestData.size > 100000) {
        console.warn('Advanced rate limiter requestData exceeded 100,000 entries. Clearing to prevent OOM.');
        requestData.clear();
      }
      
      requestData.set(ip, { 
        count: 1, 
        lastReset: now, 
        blocked: false,
        fingerprint,
        suspicionScore: analysis.score
      });
      
      // If high suspicion score, apply immediate restrictions - LOWER THRESHOLD
      if (analysis.score >= 20) {
        console.warn(`High suspicion request from ${ip}: ${analysis.reasons.join(', ')}`);
        return res.status(429).json({ 
          error: 'Access temporarily restricted',
          code: 'SUSPICIOUS_ACTIVITY'
        });
      }
      
      return next();
    }
    
    const data = requestData.get(ip)!;
    
    // Reset count if window has passed
    if (now - data.lastReset > windowMs) {
      data.count = 1;
      data.lastReset = now;
      data.blocked = false;
      data.suspicionScore = Math.max(0, data.suspicionScore - 5); // Reduce suspicion over time
    }
    
    // Update suspicion score
    data.suspicionScore += analysis.score;
    
    // Check if IP is blocked
    if (data.blocked || data.suspicionScore >= 100) {
      return res.status(429).json({ 
        error: 'Access blocked due to suspicious activity',
        retryAfter: Math.ceil((windowMs - (now - data.lastReset)) / 1000),
        code: 'BLOCKED'
      });
    }
    
    data.count++;
    
    // Dynamic rate limiting based on suspicion score
    const dynamicMax = Math.max(30, max - Math.floor(data.suspicionScore / 3));
    
    // Block if limit exceeded
    if (data.count > dynamicMax) {
      data.blocked = true;
      console.warn(`Rate limit exceeded for ${ip} (suspicion score: ${data.suspicionScore})`);
      return res.status(429).json({ 
        error: 'Rate limit exceeded',
        retryAfter: Math.ceil((windowMs - (now - data.lastReset)) / 1000),
        code: 'RATE_LIMIT'
      });
    }
    
    next();
  };
};

// Property data protection middleware
export const protectPropertyData = (req: Request, res: Response, next: NextFunction) => {
  const analysis = analyzeRequestFingerprint(req);
  
  // Store analysis in request for later use
  (req as any).securityAnalysis = analysis;
  
  // If highly suspicious, return obfuscated or limited data - LOWER THRESHOLD
  if (analysis.score >= 8) {
    (req as any).returnObfuscatedData = true;
    console.warn(`Serving obfuscated data to suspicious request: ${analysis.reasons.join(', ')}`);
  }
  
  next();
};

// User agent validation with enhanced detection
export const validateUserAgent = (req: Request, res: Response, next: NextFunction) => {
  const userAgent = req.headers['user-agent'];
  
  // Allow admin routes, website pages, and encrypted endpoints to have relaxed validation
  if (req.path.startsWith('/api/admin/') || req.path.startsWith('/admin/') ||
        (!req.path.startsWith('/api/') && req.method === 'GET') ||
        req.path === '/api/encrypted-properties' || req.path === '/api/decode-property' ||
        req.headers.host?.includes('chrome-extension')) {
    // For encrypted endpoints, just check basic user agent
    if (req.path.includes('encrypted') || req.path.includes('decode')) {
      if (!userAgent || userAgent.length < 10) {
        return res.status(403).json({ error: 'Invalid request' });
      }
    }
    return next();
  }
  
  // Allow requests without user agent from legitimate sources, but mark as suspicious
  if (!userAgent) {
    (req as any).securityAnalysis = { score: 5, reasons: ['Missing user agent'] };
    return next();
  }
  
  // Enhanced blocking patterns - COMPREHENSIVE LIST
  const blockedAgents = [
    'python-requests', 'scrapy', 'beautifulsoup', 'curl', 'wget', 'httpie',
    'node-fetch', 'axios/0', 'go-http-client', 'okhttp', 'apache-httpclient',
    'java/', 'ruby', 'php/', 'perl', 'python', 'bot', 'crawler', 'spider',
    'postman', 'insomnia', 'thunder client', 'requests-html', 'mechanize',
    'browser_cookie3', 'selenium', 'playwright', 'puppeteer', 'headless'
  ]; // Retained for API bots; UI browsers send standard agents
  
  const isBlocked = blockedAgents.some(agent => 
    userAgent.toLowerCase().includes(agent.toLowerCase())
  );
  
  if (isBlocked) {
    console.warn(`Blocked user agent: ${userAgent}`);
    return res.status(403).json({ 
      error: 'Access denied',
      code: 'BLOCKED_USER_AGENT'
    });
  }
  
  next();
};

// Request pattern analysis
export const analyzeRequestPattern = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  const shortInterval = 5 * 1000; // 5 seconds
  
  if (!requestCounts.has(ip)) {
    // Prevent memory exhaustion
    if (requestCounts.size > 100000) {
      console.warn('analyzeRequestPattern requestCounts exceeded 100,000 entries. Clearing to prevent OOM.');
      requestCounts.clear();
    }
    requestCounts.set(ip, { count: 1, lastReset: now, blocked: false });
    return next();
  }
  
  const data = requestCounts.get(ip)!;
  
  // Check for extremely rapid requests (likely bot behavior)
  if (now - data.lastReset < shortInterval && data.count > 50) {
    console.log(`Blocking IP ${ip} for rapid requests: ${data.count} in ${now - data.lastReset}ms`);
    data.blocked = true;
    return res.status(429).json({ 
      error: 'Too many requests',
      message: 'Please slow down and try again later'
    });
  }
  
  next();
};

// Add random delays to responses (makes scraping less predictable)
export const addRandomDelay = (req: Request, res: Response, next: NextFunction) => {
  // Only add delay for API endpoints
  if (req.path.startsWith('/api/')) {
    const delay = Math.random() * 500 + 200; // 200-700ms random delay
    setTimeout(next, delay);
  } else {
    next();
  }
};

// Request validation
export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  // Check request size only
  const contentLength = parseInt(req.headers['content-length'] || '0');
  if (contentLength > 10 * 1024 * 1024) { // 10MB limit
    return res.status(413).json({ error: 'Request too large' });
  }
  
  next();
};

// Honeypot middleware - add hidden endpoints that only bots would access
export const honeypot = (req: Request, res: Response, next: NextFunction) => {
  const honeypotPaths = [
    '/robots.txt',
    '/sitemap.xml',
    '/admin',
    '/wp-admin',
    '/api/internal',
    '/.env',
    '/config',
    '/backup'
  ];
  
  if (honeypotPaths.some(path => req.path.includes(path))) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    console.log(`Honeypot triggered by ${ip}: ${req.path}`);
    
    // Block this IP
    if (requestCounts.has(ip)) {
      requestCounts.get(ip)!.blocked = true;
    }
    
    return res.status(404).json({ error: 'Not found' });
  }
  
  next();
};

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  const keysToDelete: string[] = [];
  requestCounts.forEach((data, ip) => {
    if (now - data.lastReset > maxAge) {
      keysToDelete.push(ip);
    }
  });
  
  keysToDelete.forEach(ip => requestCounts.delete(ip));
}, 60 * 60 * 1000); // Clean up every hour