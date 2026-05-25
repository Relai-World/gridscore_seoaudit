// Advanced anti-scraping protection system

class AdvancedAntiScraping {
  private canvasFingerprint: string = '';
  private webglFingerprint: string = '';
  private audioFingerprint: string = '';
  private behaviorScore: number = 0;
  private interactionEvents: Array<{ type: string; time: number }> = [];
  private suspicionLevel: number = 0;

  constructor() {
    this.initializeProtection();
  }

  private async initializeProtection() {
    // Generate canvas fingerprint
    this.canvasFingerprint = this.generateCanvasFingerprint();
    
    // Generate WebGL fingerprint
    this.webglFingerprint = this.generateWebGLFingerprint();
    
    // Generate audio fingerprint
    this.audioFingerprint = await this.generateAudioFingerprint();
    
    // Start behavior monitoring
    this.startBehaviorMonitoring();
    
    // Implement DOM mutation observer
    this.protectDOM();
    
    // Disable right-click and text selection on property data
    this.disableDataExtraction();
    
    // Monitor console usage
    this.detectConsoleUsage();
    
    // Implement timing attack protection
    this.implementTimingProtection();
  }

  private generateCanvasFingerprint(): string {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      
      canvas.width = 280;
      canvas.height = 60;
      
      // Draw unique patterns
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, 280, 60);
      ctx.fillStyle = '#333';
      ctx.font = '14px Arial';
      ctx.fillText('Relai Property Protection 🏠', 10, 25);
      
      // Add noise
      for (let i = 0; i < 100; i++) {
        ctx.fillStyle = `rgba(${Math.random() * 255},${Math.random() * 255},${Math.random() * 255},0.1)`;
        ctx.fillRect(Math.random() * 280, Math.random() * 60, 1, 1);
      }
      
      return canvas.toDataURL();
    } catch {
      return 'canvas-blocked';
    }
  }

  private generateWebGLFingerprint(): string {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return '';
      
      const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
      if (!debugInfo) return 'webgl-limited';
      
      const vendor = (gl as any).getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
      const renderer = (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      
      return `${vendor}-${renderer}`;
    } catch {
      return 'webgl-blocked';
    }
  }

  private async generateAudioFingerprint(): Promise<string> {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const analyser = context.createAnalyser();
      const gain = context.createGain();
      const scriptProcessor = context.createScriptProcessor(4096, 1, 1);
      
      gain.gain.value = 0; // Mute
      oscillator.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(gain);
      gain.connect(context.destination);
      
      oscillator.start(0);
      
      return new Promise((resolve) => {
        let fingerprint = '';
        scriptProcessor.onaudioprocess = (event) => {
          const output = event.inputBuffer.getChannelData(0);
          fingerprint = output.slice(0, 10).join(',');
          oscillator.stop();
          context.close();
          resolve(fingerprint);
        };
      });
    } catch {
      return 'audio-blocked';
    }
  }

  private startBehaviorMonitoring() {
    // Monitor mouse movements with advanced pattern detection
    let lastMouseTime = Date.now();
    let mousePattern: number[] = [];
    
    document.addEventListener('mousemove', (e) => {
      const now = Date.now();
      const timeDiff = now - lastMouseTime;
      
      if (timeDiff > 10) {
        mousePattern.push(timeDiff);
        if (mousePattern.length > 20) {
          mousePattern.shift();
        }
        
        // Check for non-human patterns
        const avgInterval = mousePattern.reduce((a, b) => a + b, 0) / mousePattern.length;
        const variance = mousePattern.reduce((sum, val) => sum + Math.pow(val - avgInterval, 2), 0) / mousePattern.length;
        
        // Human mouse movements have high variance
        if (variance < 100) {
          this.suspicionLevel += 5;
          console.warn('Suspicious mouse pattern detected');
        }
        
        lastMouseTime = now;
      }
    });

    // Monitor scrolling patterns
    let scrollPattern: number[] = [];
    let lastScrollTime = Date.now();
    
    window.addEventListener('scroll', () => {
      const now = Date.now();
      const timeDiff = now - lastScrollTime;
      
      scrollPattern.push(timeDiff);
      if (scrollPattern.length > 10) {
        scrollPattern.shift();
      }
      
      // Check for automated scrolling
      const intervals = scrollPattern.slice(1).map((val, i) => Math.abs(val - scrollPattern[i]));
      const avgDiff = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      
      if (avgDiff < 50 && scrollPattern.length === 10) {
        this.suspicionLevel += 10;
        console.warn('Automated scrolling detected');
      }
      
      lastScrollTime = now;
    });

    // Monitor keyboard patterns
    document.addEventListener('keydown', (e) => {
      this.interactionEvents.push({ type: 'key', time: Date.now() });
      
      // Detect scraping shortcuts
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'c')) {
        this.suspicionLevel += 20;
        e.preventDefault();
        console.warn('Copy attempt blocked');
      }
    });
  }

  private protectDOM() {
    // Create MutationObserver to detect DOM manipulation
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        // Check if property data elements are being cloned or modified
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof Element && node.querySelector('[data-property]')) {
              this.suspicionLevel += 30;
              console.warn('DOM manipulation detected');
              // Remove cloned elements
              node.remove();
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true
    });

    // Protect against innerHTML reading
    const originalInnerHTML = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(Element.prototype, 'innerHTML', {
      get: function() {
        if (this.closest('[data-protected]')) {
          console.warn('innerHTML access blocked on protected element');
          return '<!-- Protected Content -->';
        }
        return originalInnerHTML?.get?.call(this);
      },
      set: originalInnerHTML?.set
    });
  }

  private disableDataExtraction() {
    // Disable right-click on property elements
    document.addEventListener('contextmenu', (e) => {
      if ((e.target as Element).closest('[data-property-card]')) {
        e.preventDefault();
        this.suspicionLevel += 5;
        return false;
      }
    });

    // Disable text selection on property data
    document.addEventListener('selectstart', (e) => {
      if ((e.target as Element).closest('[data-property-card]')) {
        e.preventDefault();
        this.suspicionLevel += 3;
        return false;
      }
    });

    // CSS-based protection
    const style = document.createElement('style');
    style.textContent = `
      [data-property-card] {
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      
      [data-property-card]::selection {
        background: transparent;
      }
      
      [data-property-card]::-moz-selection {
        background: transparent;
      }
    `;
    document.head.appendChild(style);
  }

  private detectConsoleUsage() {
    let devtools = { open: false, orientation: null };
    const threshold = 160;
    
    setInterval(() => {
      if (window.outerHeight - window.innerHeight > threshold || 
          window.outerWidth - window.innerWidth > threshold) {
        if (!devtools.open) {
          devtools.open = true;
          this.suspicionLevel += 50;
          console.warn('Developer tools detected - Protection activated');
          
          // Clear console to prevent data inspection
          if (typeof console.clear === 'function') {
            console.clear();
          }
        }
      } else {
        devtools.open = false;
      }
    }, 500);

    // Override console methods
    const noop = () => {};
    ['log', 'debug', 'info', 'warn', 'error', 'table', 'trace'].forEach(method => {
      const original = (console as any)[method];
      (console as any)[method] = function(...args: any[]) {
        // Check if trying to log property data
        const stringified = JSON.stringify(args);
        if (stringified.includes('ProjectName') || stringified.includes('BuilderName')) {
          console.warn('Property data logging blocked');
          return noop();
        }
        return original.apply(console, args);
      };
    });
  }

  private implementTimingProtection() {
    // Add random delays to API responses
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const url = args[0];
      if (typeof url === 'string' && url.includes('/api/')) {
        // Add random delay to prevent timing attacks
        await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
      }
      return originalFetch.apply(window, args);
    };
  }

  public getSuspicionLevel(): number {
    return this.suspicionLevel;
  }

  public getFingerprint(): string {
    return `${this.canvasFingerprint}-${this.webglFingerprint}-${this.audioFingerprint}`;
  }

  public isLikelyBot(): boolean {
    return this.suspicionLevel > 100;
  }
}

// Initialize protection
export const antiScrapingSystem = new AdvancedAntiScraping();

// Export monitoring function
export const checkSuspicionLevel = () => {
  const level = antiScrapingSystem.getSuspicionLevel();
  if (level > 100) {
    // Block access or show CAPTCHA
    document.body.innerHTML = `
      <div style="display: flex; justify-content: center; align-items: center; height: 100vh; font-family: Arial;">
        <div style="text-align: center;">
          <h1>Access Restricted</h1>
          <p>Unusual activity detected. Please refresh the page and try again.</p>
        </div>
      </div>
    `;
  }
  return level;
};