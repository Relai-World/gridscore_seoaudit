import { Request, Response } from 'express';
import { simpleChatStorage } from './simple-chat-storage';
import crypto from 'crypto';

// Generate a unique user ID based on IP address and user agent
function generateUserId(ip: string, userAgent: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(`${ip}-${userAgent}`);
  return hash.digest('hex').substring(0, 16);
}

// Generate browser fingerprint (simplified)
function generateFingerprint(req: Request): string {
  const hash = crypto.createHash('md5');
  hash.update(`${req.ip}-${req.get('User-Agent')}-${req.get('Accept-Language') || ''}`);
  return hash.digest('hex');
}

// Get or create user session
export async function getOrCreateUserSession(req: Request, res: Response) {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || 'unknown';
    const fingerprint = generateFingerprint(req);
    const userId = generateUserId(ipAddress, userAgent);

    // For now, we'll create a simple user session object
    // In a full implementation, you might want to store these in MongoDB
    const userSession = {
      id: `session_${userId}`,
      userId,
      ipAddress,
      userAgent,
      fingerprint,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    res.json({
      success: true,
      userSession
    });

  } catch (error) {
    console.error('Error getting or creating user session:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get or create user session'
    });
  }
}

// Create new conversation
export async function createNewConversation(req: Request, res: Response) {
  try {
    const { userSessionId, title = 'New Conversation' } = req.body;

    if (!userSessionId) {
      return res.status(400).json({
        success: false,
        error: 'User session ID is required'
      });
    }

    // Generate unique session ID for this conversation
    const sessionId = `session_${Date.now()}_${crypto.randomUUID().substring(0, 8)}`;

    // Create conversation object (using MongoDB storage pattern)
    const newConversation = {
      id: crypto.randomUUID(),
      userSessionId,
      sessionId,
      title,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Save to simple chat storage
    const savedConversation = simpleChatStorage.createConversation({
      sessionId,
      title
    });

    res.json({
      success: true,
      conversation: newConversation
    });

  } catch (error) {
    console.error('Error creating new conversation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create new conversation'
    });
  }
}

// Get conversations for a user session
export async function getConversationsForUser(req: Request, res: Response) {
  try {
    const { userSessionId } = req.params;

    if (!userSessionId) {
      return res.status(400).json({
        success: false,
        error: 'User session ID is required'
      });
    }

    // Get conversations from simple chat storage
    const conversations = simpleChatStorage.getConversations();

    res.json({
      success: true,
      conversations: conversations || []
    });

  } catch (error) {
    console.error('Error getting conversations for user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get conversations'
    });
  }
}

// Get messages for a conversation
export async function getMessagesForConversation(req: Request, res: Response) {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        error: 'Conversation ID is required'
      });
    }

    // Get messages from simple chat storage
    const messages = simpleChatStorage.getMessages(conversationId);

    res.json({
      success: true,
      messages: messages || []
    });

  } catch (error) {
    console.error('Error getting messages for conversation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get messages'
    });
  }
}

// Save message to conversation
export async function saveMessageToConversation(req: Request, res: Response) {
  try {
    const { conversationId, sessionId, role, content } = req.body;

    if (!conversationId || !sessionId || !role || !content) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: conversationId, sessionId, role, content'
      });
    }

    // Save message using simple chat storage
    const newMessage = simpleChatStorage.addMessage({
      conversationId,
      role,
      content
    });

    res.json({
      success: true,
      message: newMessage
    });

  } catch (error) {
    console.error('Error saving message to conversation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save message'
    });
  }
}

// Update conversation title
export async function updateConversationTitle(req: Request, res: Response) {
  try {
    const { conversationId } = req.params;
    const { title } = req.body;

    if (!conversationId || !title) {
      return res.status(400).json({
        success: false,
        error: 'Conversation ID and title are required'
      });
    }

    // Update title using simple chat storage
    const updated = simpleChatStorage.updateConversationTitle(conversationId, title);
    
    if (updated) {
      res.json({
        success: true,
        message: 'Title updated successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

  } catch (error) {
    console.error('Error updating conversation title:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update conversation title'
    });
  }
}

// Delete conversation
export async function deleteConversation(req: Request, res: Response) {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        error: 'Conversation ID is required'
      });
    }

    // Delete conversation using simple chat storage
    simpleChatStorage.deleteConversation(conversationId);

    res.json({
      success: true,
      message: 'Conversation deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete conversation'
    });
  }
}