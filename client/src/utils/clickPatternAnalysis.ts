// Advanced click pattern analysis to detect automated clicking
export class ClickPatternAnalysis {
  private static clickHistory: {
    timestamp: number;
    x: number;
    y: number;
    target: string;
    type: 'click' | 'hover' | 'focus';
  }[] = [];
  
  private static patterns = {
    sequential: 0,
    rapid: 0,
    identical: 0,
    noHover: 0,
    perfectTiming: 0
  };
  
  // Analyze click patterns
  static analyzeClick(event: MouseEvent) {
    const now = Date.now();
    const target = (event.target as HTMLElement).className || 'unknown';
    
    this.clickHistory.push({
      timestamp: now,
      x: event.clientX,
      y: event.clientY,
      target,
      type: 'click'
    });
    
    // Keep only last 20 interactions
    if (this.clickHistory.length > 20) {
      this.clickHistory.shift();
    }
    
    this.detectPatterns();
  }
  
  // Track hover events (bots rarely hover)
  static trackHover(event: MouseEvent) {
    const target = (event.target as HTMLElement).className || 'unknown';
    
    this.clickHistory.push({
      timestamp: Date.now(),
      x: event.clientX,
      y: event.clientY,
      target,
      type: 'hover'
    });
  }
  
  // Detect suspicious patterns
  private static detectPatterns() {
    const clicks = this.clickHistory.filter(h => h.type === 'click');
    
    if (clicks.length < 3) return;
    
    // 1. Check for sequential clicking (e.g., page 1, 2, 3, 4...)
    const recentClicks = clicks.slice(-5);
    let sequentialCount = 0;
    
    for (let i = 1; i < recentClicks.length; i++) {
      const timeDiff = recentClicks[i].timestamp - recentClicks[i-1].timestamp;
      if (timeDiff < 2000 && timeDiff > 100) { // Between 0.1s and 2s
        sequentialCount++;
      }
    }
    
    if (sequentialCount >= 3) {
      this.patterns.sequential++;
      // Sequential pattern detected (silent)
    }
    
    // 2. Check for rapid clicking
    const timeDiffs = [];
    for (let i = 1; i < recentClicks.length; i++) {
      timeDiffs.push(recentClicks[i].timestamp - recentClicks[i-1].timestamp);
    }
    
    const avgTimeDiff = timeDiffs.reduce((a, b) => a + b, 0) / timeDiffs.length;
    if (avgTimeDiff < 500) { // Less than 0.5s average
      this.patterns.rapid++;
      // Rapid clicking detected (silent)
    }
    
    // 3. Check for identical click positions (bot clicking same spot)
    const positions = recentClicks.map(c => `${c.x},${c.y}`);
    const uniquePositions = new Set(positions);
    
    if (uniquePositions.size < positions.length / 2) {
      this.patterns.identical++;
      // Identical positions detected (silent)
    }
    
    // 4. Check for no hover events (bots don't hover)
    const hovers = this.clickHistory.filter(h => h.type === 'hover');
    if (clicks.length > 5 && hovers.length === 0) {
      this.patterns.noHover++;
      // No hover events detected (silent)
    }
    
    // 5. Check for perfect timing intervals (automated)
    if (timeDiffs.length >= 3) {
      const variance = this.calculateVariance(timeDiffs);
      if (variance < 100) { // Very consistent timing
        this.patterns.perfectTiming++;
        // Perfect timing detected (silent)
      }
    }
  }
  
  // Calculate variance in timing
  private static calculateVariance(numbers: number[]): number {
    const mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
    const squaredDiffs = numbers.map(n => Math.pow(n - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / numbers.length;
  }
  
  // Get suspicion score
  static getSuspicionScore(): number {
    return (
      this.patterns.sequential * 20 +
      this.patterns.rapid * 15 +
      this.patterns.identical * 25 +
      this.patterns.noHover * 30 +
      this.patterns.perfectTiming * 35
    );
  }
  
  // Check if behavior is bot-like
  static isBotBehavior(): boolean {
    return this.getSuspicionScore() > 150; // Increased threshold to reduce false positives
  }
  
  // Reset patterns (on legitimate user action)
  static reset() {
    this.patterns = {
      sequential: 0,
      rapid: 0,
      identical: 0,
      noHover: 0,
      perfectTiming: 0
    };
  }
}