// Persistent chat storage with disk backup
// Automatically saves to disk and restores on startup

import fs from 'fs';
import path from 'path';

interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatConversation {
  id: string;
  sessionId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messages: ChatMessage[];
}

interface StorageData {
  conversations: Record<string, ChatConversation>;
  messagesByConversation: Record<string, ChatMessage[]>;
  lastSaved: string;
}

class SimpleChatStorage {
  private conversations: Map<string, ChatConversation> = new Map();
  private messagesByConversation: Map<string, ChatMessage[]> = new Map();
  
  // Cache file path
  private readonly CACHE_FILE_PATH = path.join(process.cwd(), 'chat-storage-cache.json');
  private readonly CACHE_EXPIRATION = 30 * 24 * 60 * 60 * 1000; // 30 days
  
  constructor() {
    this.loadFromDisk();
  }

  // Load cache from disk on startup
  private loadFromDisk(): void {
    try {
      if (fs.existsSync(this.CACHE_FILE_PATH)) {
        const rawData = fs.readFileSync(this.CACHE_FILE_PATH, 'utf-8');
        const data: StorageData = JSON.parse(rawData);
        
        let loadedConversations = 0;
        let expiredConversations = 0;
        const now = Date.now();
        
        // Load conversations
        for (const [id, conv] of Object.entries(data.conversations)) {
          const conversation: ChatConversation = {
            ...conv,
            createdAt: new Date(conv.createdAt),
            updatedAt: new Date(conv.updatedAt)
          };
          
          // Check if conversation has expired (30 days old)
          if (now - conversation.updatedAt.getTime() < this.CACHE_EXPIRATION) {
            this.conversations.set(id, conversation);
            loadedConversations++;
          } else {
            expiredConversations++;
          }
        }
        
        // Load messages for non-expired conversations
        for (const [convId, messages] of Object.entries(data.messagesByConversation)) {
          if (this.conversations.has(convId)) {
            const processedMessages = messages.map(msg => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            }));
            this.messagesByConversation.set(convId, processedMessages);
          }
        }
        
        console.log(`💬 Loaded ${loadedConversations} chat conversations from cache`);
        if (expiredConversations > 0) {
          console.log(`🗑️ Removed ${expiredConversations} expired conversations`);
          this.saveToDisk(); // Save cleaned cache
        }
      } else {
        console.log('💬 No chat cache file found, starting fresh');
      }
    } catch (error) {
      console.error('❌ Error loading chat cache from disk:', error);
    }
  }

  // Save cache to disk
  private saveToDisk(): void {
    try {
      const data: StorageData = {
        conversations: Object.fromEntries(this.conversations.entries()),
        messagesByConversation: Object.fromEntries(this.messagesByConversation.entries()),
        lastSaved: new Date().toISOString()
      };
      
      fs.writeFileSync(this.CACHE_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
      console.error('❌ Error saving chat cache to disk:', error);
    }
  }

  createConversation(data: { sessionId: string; title: string }): ChatConversation {
    const conversation: ChatConversation = {
      id: `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId: data.sessionId,
      title: data.title,
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: []
    };

    this.conversations.set(conversation.id, conversation);
    this.messagesByConversation.set(conversation.id, []);
    
    // Save to disk after creating conversation
    this.saveToDisk();
    
    return conversation;
  }

  getConversations(): ChatConversation[] {
    return Array.from(this.conversations.values()).sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  getConversation(id: string): ChatConversation | null {
    return this.conversations.get(id) || null;
  }

  addMessage(data: { conversationId: string; role: 'user' | 'assistant'; content: string }): ChatMessage {
    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      conversationId: data.conversationId,
      role: data.role,
      content: data.content,
      timestamp: new Date()
    };

    // Add to messages list
    if (!this.messagesByConversation.has(data.conversationId)) {
      this.messagesByConversation.set(data.conversationId, []);
    }
    this.messagesByConversation.get(data.conversationId)!.push(message);

    // Update conversation
    const conversation = this.conversations.get(data.conversationId);
    if (conversation) {
      conversation.updatedAt = new Date();
      conversation.messages.push(message);
    }

    // Save to disk after adding message
    this.saveToDisk();

    return message;
  }

  getMessages(conversationId: string): ChatMessage[] {
    return this.messagesByConversation.get(conversationId) || [];
  }

  deleteConversation(id: string): boolean {
    const deleted = this.conversations.delete(id);
    this.messagesByConversation.delete(id);
    
    // Save to disk after deleting conversation
    if (deleted) {
      this.saveToDisk();
    }
    
    return deleted;
  }

  updateConversationTitle(id: string, title: string): boolean {
    const conversation = this.conversations.get(id);
    if (conversation) {
      conversation.title = title;
      conversation.updatedAt = new Date();
      
      // Save to disk after updating title
      this.saveToDisk();
      
      return true;
    }
    return false;
  }
  
  // Method to manually trigger cache cleanup (for maintenance)
  cleanupExpiredConversations(): void {
    const now = Date.now();
    let removedCount = 0;
    
    for (const [id, conversation] of Array.from(this.conversations.entries())) {
      if (now - conversation.updatedAt.getTime() > this.CACHE_EXPIRATION) {
        this.conversations.delete(id);
        this.messagesByConversation.delete(id);
        removedCount++;
      }
    }
    
    if (removedCount > 0) {
      console.log(`🗑️ Cleaned up ${removedCount} expired conversations`);
      this.saveToDisk();
    }
  }
}

export const simpleChatStorage = new SimpleChatStorage();