import { useState, useEffect } from 'react';
import { X, Plus, MessageCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';

interface Conversation {
  _id: string;
  title: string;
  lastMessage: string;
  updatedAt: string;
  messageCount: number;
}

interface ConversationSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  currentConversationId: string | null;
  userSessionId: string;
}

export default function ConversationSidebar({
  isOpen,
  onClose,
  onSelectConversation,
  onNewConversation,
  currentConversationId,
  userSessionId,
}: ConversationSidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load conversations from MongoDB (user-specific)
  const loadConversations = async () => {
    setIsLoading(true);
    try {
      // Validate userSessionId before making request
      if (!userSessionId || userSessionId.trim().length === 0) {
        console.error('Invalid user session ID:', userSessionId);
        setConversations([]);
        return;
      }
      
      console.log('Loading conversations for user session:', userSessionId);
      const { getConversations } = await import('@/lib/supabaseChat');
      const data = await getConversations(userSessionId.trim());
      setConversations(data.conversations || []);
      console.log('Loaded', data.conversations?.length || 0, 'conversations');
    } catch (error) {
      console.error('Error loading conversations:', error);
      setConversations([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete conversation (user-specific)
  const deleteConversation = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { deleteConversationById } = await import('@/lib/supabaseChat');
      const result = await deleteConversationById(conversationId, userSessionId);
      if (result.success) {
        setConversations(prev => prev.filter(conv => conv._id !== conversationId));
        if (currentConversationId === conversationId) {
          onNewConversation();
        }
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
    }
  };

  // Load conversations on mount and when sidebar opens
  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 md:hidden" 
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="relative flex h-full w-80 flex-col bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="text-lg font-semibold text-gray-900">Chat History</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* New Conversation Button */}
        <div className="p-4 border-b">
          <Button
            onClick={() => {
              onNewConversation();
              onClose();
            }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Conversation
          </Button>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1 p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-500">
              <MessageCircle className="h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm text-center">No conversations yet</p>
              <p className="text-xs text-center mt-1">Start chatting to see your history</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.map((conversation) => (
                <div
                  key={conversation._id}
                  onClick={() => {
                    onSelectConversation(conversation._id);
                    onClose();
                  }}
                  className={`group relative cursor-pointer rounded-lg p-3 transition-colors hover:bg-gray-50 ${
                    currentConversationId === conversation._id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'border border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {conversation.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {conversation.lastMessage}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">
                          {format(new Date(conversation.updatedAt), 'MMM d, h:mm a')}
                        </span>
                        <span className="text-xs text-gray-400">
                          {conversation.messageCount} messages
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => deleteConversation(conversation._id, e)}
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                    >
                      <Trash2 className="h-3 w-3 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t p-4">
          <p className="text-xs text-gray-500 text-center">
            Conversations are saved automatically
          </p>
        </div>
      </div>
    </div>
  );
}