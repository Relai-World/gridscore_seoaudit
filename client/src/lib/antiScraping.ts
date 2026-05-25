// Client-side anti-scraping utilities

// Detect headless browsers and automation tools
export const detectAutomation = (): boolean => {
  const checks = [
    // Check for headless browser indicators
    () => window.navigator.webdriver === true,
    () => !(window as any).chrome || !(window as any).chrome.runtime,
    () => window.outerHeight === 0,
    () => window.outerWidth === 0,
    
    // Check for common automation frameworks
    () => 'webdriver' in window,
    () => 'phantom' in window,
    () => '_phantom' in window,
    () => 'callPhantom' in window,
    () => '_selenium' in window,
    () => 'selenium' in window,
    () => '__selenium_unwrapped' in window,
    () => '__webdriver_evaluate' in window,
    () => '__driver_evaluate' in window,
    () => '__webdriver_script_function' in window,
    () => '__webdriver_script_func' in window,
    () => '__webdriver_script_fn' in window,
    () => '__fxdriver_evaluate' in window,
    () => '__driver_unwrapped' in window,
    () => '__webdriver_unwrapped' in window,
    () => '__selenium_evaluate' in window,
    () => '__fxdriver_unwrapped' in window,
    
    // Check user agent
    () => {
      const ua = navigator.userAgent.toLowerCase();
      return ua.includes('headless') || 
             ua.includes('phantom') || 
             ua.includes('selenium') ||
             ua.includes('chromedriver') ||
             ua.includes('bot');
    },
    
    // Check for missing features that real browsers have
    () => !window.Notification,
    () => !window.localStorage,
    () => !window.sessionStorage,
    () => typeof window.ontouchstart === 'undefined' && 
          typeof window.onmousedown === 'undefined'
  ];
  
  return checks.some(check => {
    try {
      return check();
    } catch {
      return false;
    }
  });
};

// Rate limit client-side requests
class ClientRateLimit {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;
  
  constructor(maxRequests: number = 5, windowMs: number = 30000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }
  
  canMakeRequest(): boolean {
    const now = Date.now();
    
    // Remove old requests outside the window
    this.requests = this.requests.filter(time => now - time < this.windowMs);
    
    if (this.requests.length >= this.maxRequests) {
      return false;
    }
    
    this.requests.push(now);
    return true;
  }
  
  getRemainingRequests(): number {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.windowMs);
    return Math.max(0, this.maxRequests - this.requests.length);
  }
}

export const clientRateLimit = new ClientRateLimit();

// Detect rapid property viewing (bot behavior)
export const detectRapidViewing = (): boolean => {
  const key = 'property_views';
  const maxViews = 5;
  const timeWindow = 15000; // 15 seconds
  
  try {
    const stored = localStorage.getItem(key);
    const views = stored ? JSON.parse(stored) : [];
    const now = Date.now();
    
    // Filter recent views
    const recentViews = views.filter((time: number) => now - time < timeWindow);
    
    if (recentViews.length >= maxViews) {
      return true;
    }
    
    // Add current view
    recentViews.push(now);
    localStorage.setItem(key, JSON.stringify(recentViews));
    
    return false;
  } catch {
    return false;
  }
};

// Add mouse movement tracking
export const trackMouseMovement = (): void => {
  let mouseMovements = 0;
  let lastMouseTime = 0;
  
  const handleMouseMove = () => {
    const now = Date.now();
    if (now - lastMouseTime > 100) { // Throttle to every 100ms
      mouseMovements++;
      lastMouseTime = now;
    }
  };
  
  document.addEventListener('mousemove', handleMouseMove);
  
  // Check for human-like mouse movement after 10 seconds
  setTimeout(() => {
    if (mouseMovements < 5) {
      // Silently track low mouse activity
    }
    document.removeEventListener('mousemove', handleMouseMove);
  }, 10000);
};

// Scramble property data display order
export const scramblePropertyOrder = <T>(properties: T[]): T[] => {
  if (detectAutomation()) {
    // Return shuffled array for potential bots
    return [...properties].sort(() => Math.random() - 0.5);
  }
  return properties;
};

// Add request fingerprinting
export const addRequestFingerprint = (headers: Record<string, string> = {}): Record<string, string> => {
  return {
    ...headers,
    'X-Client-Time': Date.now().toString(),
    'X-Screen-Resolution': `${screen.width}x${screen.height}`,
    'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    'X-Language': navigator.language,
  };
};

// Advanced browser fingerprinting for bot detection
export const generateBrowserFingerprint = (): string => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('Property data protection', 2, 2);
  }
  
  const fingerprint = {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    cookieEnabled: navigator.cookieEnabled,
    doNotTrack: navigator.doNotTrack,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${screen.width}x${screen.height}x${screen.colorDepth}`,
    canvas: canvas.toDataURL(),
    webgl: (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl');
        return gl ? gl.getParameter(gl.RENDERER) : 'none';
      } catch {
        return 'blocked';
      }
    })()
  };
  
  return btoa(JSON.stringify(fingerprint)).slice(0, 32);
};

// Enhanced automation detection with more checks
export const detectAdvancedAutomation = (): boolean => {
  const checks = [
    // Original checks
    () => window.navigator.webdriver === true,
    () => !(window as any).chrome || !(window as any).chrome.runtime,
    () => window.outerHeight === 0,
    () => window.outerWidth === 0,
    
    // Browser extension detection
    () => {
      const extensionIds = [
        'cjpalhdlnbpafiamejdnhcphjbkeiagm', // uBlock Origin
        'gighmmpiobklfepjocnamgkkbiglidom', // AdBlock
        'cfhdojbkjhnklbpkdaibdccddilifddb', // Adblock Plus
      ];
      return extensionIds.some(id => {
        try {
          const img = new Image();
          img.src = `chrome-extension://${id}/icon.png`;
          return img.complete;
        } catch {
          return false;
        }
      });
    },
    
    // Advanced automation frameworks
    () => 'webdriver' in window,
    () => 'phantom' in window,
    () => '_phantom' in window,
    () => 'callPhantom' in window,
    () => '_selenium' in window,
    () => 'selenium' in window,
    () => '__selenium_unwrapped' in window,
    () => '__webdriver_evaluate' in window,
    () => '__driver_evaluate' in window,
    () => '__webdriver_script_function' in window,
    () => '__fxdriver_evaluate' in window,
    () => '__driver_unwrapped' in window,
    () => '__webdriver_unwrapped' in window,
    () => '__selenium_evaluate' in window,
    () => '__fxdriver_unwrapped' in window,
    
    // Puppeteer detection
    () => !!(window as any).chrome && !!(window as any).chrome.runtime && !!(window as any).chrome.runtime.onConnect,
    () => (window as any).chrome && (window as any).chrome.webstore && !(window as any).chrome.webstore.onInstallStageChanged,
    
    // Check for missing features that real browsers have
    () => !window.Notification,
    () => !window.localStorage,
    () => !window.sessionStorage,
    () => typeof window.ontouchstart === 'undefined' && 
          typeof window.onmousedown === 'undefined',
    
    // Performance timing anomalies
    () => {
      const timing = performance.timing;
      return timing.loadEventEnd - timing.navigationStart < 100;
    },
    
    // User agent analysis
    () => {
      const ua = navigator.userAgent.toLowerCase();
      return ua.includes('headless') || 
             ua.includes('phantom') || 
             ua.includes('selenium') ||
             ua.includes('chromedriver') ||
             ua.includes('bot') ||
             ua.includes('crawler') ||
             ua.includes('spider');
    }
  ];
  
  const suspiciousCount = checks.filter(check => {
    try {
      return check();
    } catch {
      return false;
    }
  }).length;
  
  // If more than 2 checks are positive, likely automation
  return suspiciousCount >= 2;
};

// Property data obfuscation
export const obfuscatePropertyData = <T extends Record<string, any>>(data: T[]): T[] => {
  if (detectAdvancedAutomation()) {
    return data.map(item => ({
      ...item,
      projectName: `Property_${Math.random().toString(36).substr(2, 8)}`,
      developerName: `Builder_${Math.random().toString(36).substr(2, 6)}`,
      pricePerSqft: Math.floor(Math.random() * 5000) + 2000,
      price: Math.floor(Math.random() * 10000000) + 5000000,
      location: `Area_${Math.random().toString(36).substr(2, 5)}`,
      images: [], // Remove images for bots
      latitude: 0,
      longitude: 0
    }));
  }
  return data;
};

// Data access monitoring
export const trackDataAccess = (endpoint: string, dataType: string = 'property'): void => {
  const accessKey = `data_access_${dataType}`;
  const now = Date.now();
  
  try {
    const stored = localStorage.getItem(accessKey);
    const accesses = stored ? JSON.parse(stored) : [];
    
    // Add current access
    accesses.push({ endpoint, timestamp: now, fingerprint: generateBrowserFingerprint() });
    
    // Keep only last 50 accesses
    const recentAccesses = accesses.slice(-50);
    localStorage.setItem(accessKey, JSON.stringify(recentAccesses));
    
    // Check for suspicious patterns
    const recentMinute = accesses.filter((access: any) => now - access.timestamp < 60000);
    if (recentMinute.length > 10) {
      console.warn('Suspicious data access pattern detected');
      // Could trigger additional protection measures
    }
  } catch (error) {
    console.warn('Data access tracking failed:', error);
  }
};

// Initialize comprehensive anti-scraping measures - DISABLED to prevent auto-refresh
export const initAntiScraping = (): void => {
  // All anti-scraping functionality disabled to prevent auto-refresh issues
  console.log('Anti-scraping monitoring disabled to prevent auto-refresh');
  return;
  
  // Rapid viewing monitoring disabled to prevent auto-refresh issues
  // let rapidViewingDetected = false;
  // const checkRapidViewing = setInterval(() => {
  //   if (!rapidViewingDetected && detectRapidViewing()) {
  //     rapidViewingDetected = true;
  //     if (isBot) {
  //       localStorage.setItem('access_restricted', 'true');
  //     }
  //     clearInterval(checkRapidViewing);
  //   }
  // }, 3000);
  // 
  // setTimeout(() => {
  //   clearInterval(checkRapidViewing);
  // }, 120000);
  
  // Console monitoring disabled to prevent auto-refresh issues
  // let devtools = false;
  // setInterval(() => {
  //   if (window.outerHeight - window.innerHeight > 200 || window.outerWidth - window.innerWidth > 200) {
  //     if (!devtools) {
  //       devtools = true;
  //       console.warn('Developer tools detected');
  //       if (isBot) {
  //         trackDataAccess('devtools', 'security');
  //       }
  //     }
  //   } else {
  //     devtools = false;
  //   }
  // }, 1000);
};