// Chat cache management utilities for preventing memory issues and managing storage
import { simpleChatStorage } from './simple-chat-storage';
import fs from 'fs';
import path from 'path';

class ChatCacheManager {
  private readonly CACHE_FILE_PATH = path.join(process.cwd(), 'chat-storage-cache.json');
  private readonly MAX_CACHE_SIZE_MB = 50; // Maximum cache file size in MB
  private readonly MAX_CONVERSATIONS_PER_SESSION = 100; // Maximum conversations per session
  private readonly CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  
  constructor() {
    // Start periodic cleanup
    this.startPeriodicCleanup();
  }

  // Check cache file size
  getCacheFileSizeMB(): number {
    try {
      if (fs.existsSync(this.CACHE_FILE_PATH)) {
        const stats = fs.statSync(this.CACHE_FILE_PATH);
        return stats.size / (1024 * 1024); // Convert bytes to MB
      }
      return 0;
    } catch (error) {
      console.error('Error checking cache file size:', error);
      return 0;
    }
  }

  // Clean up old conversations based on various criteria
  performMaintenance(): void {
    console.log('🧹 Starting chat cache maintenance...');
    
    const beforeSize = this.getCacheFileSizeMB();
    
    // Remove expired conversations (handled by SimpleChatStorage)
    simpleChatStorage.cleanupExpiredConversations();
    
    const afterSize = this.getCacheFileSizeMB();
    
    if (beforeSize > 0) {
      console.log(`📊 Cache size: ${beforeSize.toFixed(2)}MB → ${afterSize.toFixed(2)}MB`);
    }
    
    // If cache is still too large, implement more aggressive cleanup
    if (afterSize > this.MAX_CACHE_SIZE_MB) {
      console.log(`⚠️ Cache size exceeds ${this.MAX_CACHE_SIZE_MB}MB limit, performing aggressive cleanup...`);
      this.performAggressiveCleanup();
    }
  }

  // More aggressive cleanup when cache gets too large
  private performAggressiveCleanup(): void {
    try {
      const conversations = simpleChatStorage.getConversations();
      
      // Sort by last update time (oldest first)
      const sortedConversations = conversations.sort((a, b) => 
        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
      );
      
      // Calculate how many to remove (remove oldest 25% of conversations)
      const removeCount = Math.floor(sortedConversations.length * 0.25);
      
      if (removeCount > 0) {
        console.log(`🗑️ Removing ${removeCount} oldest conversations to free up space`);
        
        for (let i = 0; i < removeCount; i++) {
          simpleChatStorage.deleteConversation(sortedConversations[i].id);
        }
      }
    } catch (error) {
      console.error('Error during aggressive cleanup:', error);
    }
  }

  // Start periodic cleanup timer
  private startPeriodicCleanup(): void {
    // Run cleanup every 24 hours
    setInterval(() => {
      this.performMaintenance();
    }, this.CLEANUP_INTERVAL);
    
    // Run initial cleanup after 30 seconds to allow server to fully start
    setTimeout(() => {
      this.performMaintenance();
    }, 30000);
    
    console.log('🔄 Chat cache cleanup scheduled every 24 hours');
  }

  // Get cache statistics
  getCacheStats(): {
    fileSizeMB: number;
    totalConversations: number;
    totalMessages: number;
    oldestConversation: Date | null;
    newestConversation: Date | null;
  } {
    const conversations = simpleChatStorage.getConversations();
    
    let totalMessages = 0;
    let oldestDate: Date | null = null;
    let newestDate: Date | null = null;
    
    conversations.forEach(conv => {
      totalMessages += conv.messages?.length || 0;
      
      const convDate = new Date(conv.updatedAt);
      if (!oldestDate || convDate < oldestDate) {
        oldestDate = convDate;
      }
      if (!newestDate || convDate > newestDate) {
        newestDate = convDate;
      }
    });
    
    return {
      fileSizeMB: this.getCacheFileSizeMB(),
      totalConversations: conversations.length,
      totalMessages,
      oldestConversation: oldestDate,
      newestConversation: newestDate
    };
  }

  // Manual cleanup trigger (can be called via API endpoint)
  manualCleanup(): { before: number; after: number; removed: number } {
    const beforeSize = this.getCacheFileSizeMB();
    const beforeCount = simpleChatStorage.getConversations().length;
    
    this.performMaintenance();
    
    const afterSize = this.getCacheFileSizeMB();
    const afterCount = simpleChatStorage.getConversations().length;
    
    return {
      before: beforeSize,
      after: afterSize,
      removed: beforeCount - afterCount
    };
  }
}

// Export singleton instance
export const chatCacheManager = new ChatCacheManager();

// API endpoint handlers
import { Request, Response } from 'express';

export const getCacheStatsHandler = (req: Request, res: Response) => {
  try {
    const stats = chatCacheManager.getCacheStats();
    res.json({
      success: true,
      stats: {
        ...stats,
        fileSizeMB: Number(stats.fileSizeMB.toFixed(2))
      }
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get cache statistics'
    });
  }
};

export const manualCleanupHandler = (req: Request, res: Response) => {
  try {
    const result = chatCacheManager.manualCleanup();
    res.json({
      success: true,
      message: 'Cache cleanup completed',
      result: {
        sizeBefore: Number(result.before.toFixed(2)) + 'MB',
        sizeAfter: Number(result.after.toFixed(2)) + 'MB',
        conversationsRemoved: result.removed,
        spaceSaved: Number((result.before - result.after).toFixed(2)) + 'MB'
      }
    });
  } catch (error) {
    console.error('Error during manual cleanup:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform cache cleanup'
    });
  }
};