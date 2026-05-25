// Client-side session tracking for progressive access
export class SessionTracker {
  private static instance: SessionTracker;
  private viewedProperties: Set<string> = new Set();
  private pageViews: Map<number, number> = new Map();
  private sessionStart: number = Date.now();
  
  private constructor() {
    // Load from sessionStorage if available
    const stored = sessionStorage.getItem('property_session');
    if (stored) {
      try {
        const data = JSON.parse(stored);
        this.viewedProperties = new Set(data.viewedProperties || []);
        this.pageViews = new Map(data.pageViews || []);
        this.sessionStart = data.sessionStart || Date.now();
      } catch (e) {
        console.error('Failed to parse session data:', e);
      }
    }
  }
  
  static getInstance(): SessionTracker {
    if (!SessionTracker.instance) {
      SessionTracker.instance = new SessionTracker();
    }
    return SessionTracker.instance;
  }
  
  trackPropertyView(propertyId: string) {
    this.viewedProperties.add(propertyId);
    this.saveSession();
  }
  
  trackPageView(page: number) {
    const count = this.pageViews.get(page) || 0;
    this.pageViews.set(page, count + 1);
    this.saveSession();
  }
  
  getViewedPropertiesCount(): number {
    return this.viewedProperties.size;
  }
  
  getPagesViewed(): number {
    return this.pageViews.size;
  }
  
  getSessionDuration(): number {
    return Date.now() - this.sessionStart;
  }
  
  isRapidBrowsing(): boolean {
    const duration = this.getSessionDuration();
    const propertiesPerMinute = (this.viewedProperties.size / (duration / 60000));
    return propertiesPerMinute > 30; // More than 30 properties per minute is suspicious
  }
  
  private saveSession() {
    const data = {
      viewedProperties: Array.from(this.viewedProperties),
      pageViews: Array.from(this.pageViews.entries()),
      sessionStart: this.sessionStart
    };
    sessionStorage.setItem('property_session', JSON.stringify(data));
  }
  
  // Check if user is trying to bypass restrictions
  detectBypassAttempt(): boolean {
    const pages = Array.from(this.pageViews.keys()).sort((a, b) => a - b);
    
    // Check for non-sequential page access (jumping pages)
    for (let i = 1; i < pages.length; i++) {
      if (pages[i] - pages[i-1] > 3) {
        console.warn('Page jumping detected:', pages);
        return true;
      }
    }
    
    // Check for repeated page refreshes
    for (const [page, count] of this.pageViews) {
      if (count > 5) {
        console.warn('Excessive page refreshes detected on page:', page);
        return true;
      }
    }
    
    return false;
  }
  
  reportSuspiciousBehavior(type: string) {
    console.warn(`Suspicious behavior reported: ${type}`);
    // You can extend this to send analytics or take other actions
  }
}