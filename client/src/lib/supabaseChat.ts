/**
 * Chat queries — Migrated to Backend-For-Frontend (BFF) pattern.
 * Securely calls the internal Express API instead of exposing Supabase directly.
 */

export interface ConversationSummary {
  _id: string;
  id: string;
  title: string;
  lastMessage: string;
  updatedAt: string;
  messageCount: number;
}

export interface ChatMessageRow {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: string;
}

/** Fetch all conversations for a user session. */
export async function getConversations(userSessionId: string): Promise<{ conversations: ConversationSummary[] }> {
  if (!userSessionId) return { conversations: [] };

  try {
    const response = await fetch('/api/chat-conversations', {
      headers: {
        'x-user-session-id': userSessionId
      }
    });

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('[ChatFetch] Error fetching conversations:', error);
    return { conversations: [] };
  }
}

/** Fetch a single conversation with messages. */
export async function getConversation(
  conversationId: string,
  userSessionId: string,
): Promise<{ conversation: any; messages: ChatMessageRow[] } | null> {
  if (!conversationId || !userSessionId) return null;

  try {
    const response = await fetch(`/api/chat-conversations/${conversationId}`, {
      headers: {
        'x-user-session-id': userSessionId
      }
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('[ChatFetch] Error fetching conversation:', error);
    return null;
  }
}

/** Create or update a conversation and save messages. */
export async function saveConversation(params: {
  conversationId?: string;
  title: string;
  messages: { text: string; sender: string; timestamp?: string | Date }[];
  userSessionId: string;
}): Promise<{ success: boolean; conversationId?: string }> {
  const { conversationId, title, messages, userSessionId } = params;
  
  if (!userSessionId) return { success: false };

  try {
    const response = await fetch('/api/chat-conversations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-session-id': userSessionId
      },
      body: JSON.stringify({
        conversationId,
        title,
        messages
      })
    });

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('[ChatFetch] Error saving conversation:', error);
    return { success: false };
  }
}

/** Delete a conversation and its messages. */
export async function deleteConversationById(
  conversationId: string,
  userSessionId: string,
): Promise<{ success: boolean }> {
  if (!conversationId || !userSessionId) return { success: false };

  try {
    const response = await fetch(`/api/chat-conversations/${conversationId}`, {
      method: 'DELETE',
      headers: {
        'x-user-session-id': userSessionId
      }
    });

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('[ChatFetch] Error deleting conversation:', error);
    return { success: false };
  }
}
