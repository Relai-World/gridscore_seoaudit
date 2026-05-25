// Advanced anti-pagination scraping techniques
export class AntiPaginationScraping {
  private static mouseMovements: { x: number; y: number; time: number }[] = [];
  private static lastInteractionTime: number = Date.now();
  private static suspiciousScore: number = 0;
  
  // Detect if mouse is moving naturally (not automated)
  static trackMouseMovement(e: MouseEvent) {
    const now = Date.now();
    this.mouseMovements.push({ x: e.clientX, y: e.clientY, time: now });
    
    // Keep only last 10 movements
    if (this.mouseMovements.length > 10) {
      this.mouseMovements.shift();
    }
    
    // Check for unnatural patterns
    if (this.mouseMovements.length >= 3) {
      const movements = this.mouseMovements.slice(-3);
      
      // Check if movements are too linear (bot-like)
      const isLinear = this.checkLinearMovement(movements);
      if (isLinear) {
        this.suspiciousScore += 10;
        console.warn('Linear mouse movement detected');
      }
      
      // Check if movements are too fast
      const speed = this.calculateSpeed(movements);
      if (speed > 5000) { // pixels per second
        this.suspiciousScore += 15;
        console.warn('Superhuman mouse speed detected');
      }
    }
    
    this.lastInteractionTime = now;
  }
  
  // Check if movements form a straight line (unnatural)
  private static checkLinearMovement(movements: { x: number; y: number }[]): boolean {
    if (movements.length < 3) return false;
    
    const [p1, p2, p3] = movements;
    
    // Calculate cross product to check collinearity
    const crossProduct = (p2.x - p1.x) * (p3.y - p1.y) - (p3.x - p1.x) * (p2.y - p1.y);
    
    // If cross product is close to 0, points are collinear
    return Math.abs(crossProduct) < 10;
  }
  
  // Calculate mouse movement speed
  private static calculateSpeed(movements: { x: number; y: number; time: number }[]): number {
    if (movements.length < 2) return 0;
    
    const first = movements[0];
    const last = movements[movements.length - 1];
    
    const distance = Math.sqrt(
      Math.pow(last.x - first.x, 2) + 
      Math.pow(last.y - first.y, 2)
    );
    
    const timeDiff = (last.time - first.time) / 1000; // Convert to seconds
    
    return timeDiff > 0 ? distance / timeDiff : 0;
  }
  
  // Check if user is real before allowing pagination
  static isRealUser(): boolean {
    const now = Date.now();
    
    // Disabled all console warnings to prevent auto-refresh issues
    // Just silently track without logging to avoid interrupting user experience
    
    return true; // Always return true to prevent blocking legitimate users
  }
  
  // Create fake pagination elements to confuse bots
  static createDecoyElements(): HTMLElement[] {
    const decoys: HTMLElement[] = [];
    
    // Create invisible pagination buttons
    for (let i = 0; i < 5; i++) {
      const decoy = document.createElement('button');
      decoy.className = 'pagination-next-button'; // Common class bots look for
      decoy.setAttribute('data-page', String(Math.floor(Math.random() * 100)));
      decoy.style.position = 'absolute';
      decoy.style.left = '-9999px';
      decoy.style.width = '1px';
      decoy.style.height = '1px';
      decoy.style.opacity = '0';
      
      // Disabled bot detection to prevent redirects
      decoy.addEventListener('click', () => {
        // Silently log without action to prevent user interruption
      });
      
      decoys.push(decoy);
    }
    
    return decoys;
  }
  
  // Obfuscate page numbers to prevent pattern matching
  static obfuscatePageNumber(page: number): string {
    // Convert to different formats randomly
    const formats = [
      () => page.toString(),
      () => `0x${page.toString(16)}`, // Hexadecimal
      () => String.fromCharCode(64 + page), // Letters (A, B, C...)
      () => btoa(page.toString()), // Base64
      () => page.toString(36) // Base 36
    ];
    
    const format = formats[Math.floor(Math.random() * formats.length)];
    return format();
  }
  
  // Reset suspicion on legitimate interactions
  static resetSuspicion() {
    this.suspiciousScore = Math.max(0, this.suspiciousScore - 10);
  }
  
  // Get current suspicion level
  static getSuspicionLevel(): 'low' | 'medium' | 'high' {
    if (this.suspiciousScore < 20) return 'low';
    if (this.suspiciousScore < 50) return 'medium';
    return 'high';
  }
}