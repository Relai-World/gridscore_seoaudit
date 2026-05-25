import { Request, Response } from 'express';
// MongoDB - DEPRECATED, using Supabase instead
// import { mongoose } from '../mongodb';
// import { ChatConversation, ChatMessage } from '../mongodb-schemas';
import { supabase } from '../supabase';

// Get all conversations for a user (session-based approach for privacy)
export const getConversationsHandler = async (req: Request, res: Response) => {
  try {
    const userSessionId = req.headers['x-user-session-id'] as string;
    
    if (!userSessionId) {
      return res.status(400).json({ error: 'User session ID required' });
    }

    // For session-based chat, we'll use userSessionId as a text field
    // First, try to find or create a user record for this session
    let userId: string | null = null;
    
    // Check if we have a user with this session ID, or create a temporary one
    // Since chat is session-based, we'll store userSessionId in a text field
    // For now, we'll query conversations by a custom field or use a different approach
    
    // Fetch conversations - using userSessionId as a filter on a text field
    // Note: We need to add user_session_id column to chat_conversations if not exists
    const { data: conversations, error: convError } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('user_session_id', userSessionId)
      .order('updated_at', { ascending: false })
      .limit(50);

    if (convError) {
      console.error('Error fetching conversations from Supabase:', convError);
      return res.status(500).json({ error: 'Failed to fetch conversations' });
    }

    // Get message counts and last messages for each conversation
    const formattedConversations = await Promise.all(
      (conversations || []).map(async (conv) => {
        // Get message count
        const { count } = await supabase
          .from('chat_messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id);

        // Get last message
        const { data: lastMessages } = await supabase
          .from('chat_messages')
          .select('content')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        return {
          _id: conv.id,
          id: conv.id,
          title: conv.title || 'Untitled Conversation',
          lastMessage: lastMessages?.content || 'No messages yet',
          updatedAt: conv.updated_at,
          messageCount: count || 0,
        };
      })
    );

    res.json({ conversations: formattedConversations });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
};

// Get a specific conversation with messages
export const getConversationHandler = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const userSessionId = req.headers['x-user-session-id'] as string;
    
    if (!userSessionId) {
      return res.status(400).json({ error: 'User session ID required' });
    }

    // Get conversation details - only if it belongs to this user session
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('id', conversationId)
      .eq('user_session_id', userSessionId)
      .single();

    if (convError || !conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Get messages for this conversation
    const { data: messages, error: msgError } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (msgError) {
      console.error('Error fetching messages:', msgError);
      return res.status(500).json({ error: 'Failed to fetch messages' });
    }

    // Format messages for frontend
    const formattedMessages = (messages || []).map(msg => ({
      id: msg.id,
      text: msg.content,
      sender: msg.role === 'assistant' ? 'bot' : 'user',
      timestamp: msg.created_at,
      predefinedOptions: undefined, // Not stored in current schema
    }));

    res.json({
      conversation: {
        _id: conversation.id,
        id: conversation.id,
        title: conversation.title || 'Untitled Conversation',
        updatedAt: conversation.updated_at,
      },
      messages: formattedMessages,
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    res.status(500).json({ error: 'Failed to fetch conversation' });
  }
};

// Create or update a conversation
export const saveConversationHandler = async (req: Request, res: Response) => {
  try {
    const { conversationId, title, messages } = req.body;
    const userSessionId = req.headers['x-user-session-id'] as string;
    
    if (!userSessionId) {
      return res.status(400).json({ error: 'User session ID required for creating conversation' });
    }
    
    console.log('Received conversation request:', {
      conversationId,
      title,
      messageCount: messages?.length,
    });
    
    let finalConversationId: string;

    if (conversationId) {
      // Update existing conversation
      console.log('Updating existing conversation:', conversationId);
      
      const { error: updateError } = await supabase
        .from('chat_conversations')
        .update({
          title: title || 'Untitled Conversation',
          updated_at: new Date().toISOString(),
        })
        .eq('id', conversationId)
        .eq('user_session_id', userSessionId);

      if (updateError) {
        console.error('Error updating conversation:', updateError);
        return res.status(500).json({ error: 'Failed to update conversation' });
      }

      finalConversationId = conversationId;
    } else {
      // Create new conversation
      console.log('Creating new conversation with title:', title, 'for user session:', userSessionId);
      
      const { data: newConversation, error: createError } = await supabase
        .from('chat_conversations')
        .insert({
          title: title || 'Untitled Conversation',
          user_session_id: userSessionId,
          user_id: null, // Session-based, no authenticated user
        })
        .select()
        .single();

      if (createError || !newConversation) {
        console.error('Error creating conversation:', createError);
        return res.status(500).json({ error: 'Failed to create conversation' });
      }

      finalConversationId = newConversation.id;
      console.log('Created new conversation with ID:', finalConversationId);
    }

    // Save messages (replace all messages for this conversation)
    if (messages && messages.length > 0) {
      // Delete existing messages for this conversation
      await supabase
        .from('chat_messages')
        .delete()
        .eq('conversation_id', finalConversationId);

      // Insert new messages - filter out empty messages
      const messagesToInsert = messages
        .filter((msg: any) => msg.text && msg.text.trim().length > 0)
        .map((msg: any) => ({
          conversation_id: finalConversationId,
          content: msg.text.trim(),
          role: msg.sender === 'bot' ? 'assistant' : 'user',
          created_at: msg.timestamp ? new Date(msg.timestamp).toISOString() : new Date().toISOString(),
        }));

      console.log('Filtered messages to insert:', messagesToInsert.length, 'out of', messages.length);
      
      if (messagesToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('chat_messages')
          .insert(messagesToInsert);

        if (insertError) {
          console.error('Error inserting messages:', insertError);
          return res.status(500).json({ error: 'Failed to save messages' });
        }
      }
    }

    res.json({ 
      success: true, 
      conversationId: finalConversationId 
    });
  } catch (error) {
    console.error('Error saving conversation:', error);
    res.status(500).json({ error: 'Failed to save conversation' });
  }
};

// Delete a conversation (user-specific)
export const deleteConversationHandler = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const userSessionId = req.headers['x-user-session-id'] as string;
    
    if (!userSessionId) {
      return res.status(400).json({ error: 'User session ID required' });
    }

    // Verify conversation belongs to this user session
    const { data: conversation, error: checkError } = await supabase
      .from('chat_conversations')
      .select('id')
      .eq('id', conversationId)
      .eq('user_session_id', userSessionId)
      .single();

    if (checkError || !conversation) {
      return res.status(404).json({ error: 'Conversation not found or unauthorized' });
    }

    // Delete all messages for this conversation (CASCADE should handle this, but explicit is better)
    await supabase
      .from('chat_messages')
      .delete()
      .eq('conversation_id', conversationId);

    // Delete the conversation
    const { error: deleteError } = await supabase
      .from('chat_conversations')
      .delete()
      .eq('id', conversationId)
      .eq('user_session_id', userSessionId);

    if (deleteError) {
      console.error('Error deleting conversation:', deleteError);
      return res.status(500).json({ error: 'Failed to delete conversation' });
    }

    res.json({ 
      success: true, 
      message: 'Conversation and messages deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
};