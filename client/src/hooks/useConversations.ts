import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getConversations,
  getConversation as getConversationFromSupabase,
  saveConversation,
  deleteConversationById,
} from '@/lib/supabaseChat';

export interface ChatMessage {
  _id?: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Conversation {
  _id: string;
  sessionId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationWithMessages {
  conversation: Conversation;
  messages: ChatMessage[];
}

// Generate a unique session ID for the browser
const getSessionId = (): string => {
  let sessionId = localStorage.getItem('relai-session-id');
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('relai-session-id', sessionId);
  }
  return sessionId;
};

export const useConversations = () => {
  const queryClient = useQueryClient();
  const sessionId = getSessionId();

  // Get all conversations for the current session
  const {
    data: conversations = [],
    isLoading: isLoadingConversations,
    error: conversationsError
  } = useQuery({
    queryKey: ['supabase-conversations', sessionId],
    queryFn: async () => {
      const result = await getConversations(sessionId);
      return result.conversations;
    },
  });

  // Get specific conversation with messages
  const getConversation = async (conversationId: string) => {
    return getConversationFromSupabase(conversationId, sessionId);
  };

  // Create new conversation
  const createConversationMutation = useMutation({
    mutationFn: async (title: string) => {
      return saveConversation({ title, messages: [], userSessionId: sessionId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-conversations', sessionId] });
    }
  });

  // Add message to conversation
  const addMessageMutation = useMutation({
    mutationFn: async ({ conversationId, role, content }: {
      conversationId: string;
      role: 'user' | 'assistant';
      content: string;
    }) => {
      // For adding a single message we save the full conversation
      // This is a simplified approach — the server version also replaced all messages
      return saveConversation({
        conversationId,
        title: '',
        messages: [{ text: content, sender: role === 'assistant' ? 'bot' : 'user' }],
        userSessionId: sessionId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-conversations', sessionId] });
    }
  });

  // Update conversation title
  const updateConversationTitleMutation = useMutation({
    mutationFn: async ({ conversationId, title }: {
      conversationId: string;
      title: string;
    }) => {
      return saveConversation({ conversationId, title, messages: [], userSessionId: sessionId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-conversations', sessionId] });
    }
  });

  // Delete conversation
  const deleteConversationMutation = useMutation({
    mutationFn: async (conversationId: string) => {
      return deleteConversationById(conversationId, sessionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-conversations', sessionId] });
    }
  });

  return {
    conversations,
    isLoadingConversations,
    conversationsError,
    getConversation,
    createConversation: createConversationMutation.mutate,
    addMessage: addMessageMutation.mutate,
    updateConversationTitle: updateConversationTitleMutation.mutate,
    deleteConversation: deleteConversationMutation.mutate,
    isCreatingConversation: createConversationMutation.isPending,
    isAddingMessage: addMessageMutation.isPending,
    isUpdatingTitle: updateConversationTitleMutation.isPending,
    isDeletingConversation: deleteConversationMutation.isPending,
    sessionId
  };
};
