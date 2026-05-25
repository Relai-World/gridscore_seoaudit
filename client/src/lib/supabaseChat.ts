/**
 * Direct Supabase chat queries — replaces Express /api/chat-conversations/* endpoints.
 */
import { supabaseClient } from './supabaseClient';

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

  const { data: conversations, error } = await supabaseClient
    .from('chat_conversations')
    .select('*')
    .eq('user_session_id', userSessionId)
    .order('updated_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('[supabaseChat] Error fetching conversations:', error);
    return { conversations: [] };
  }

  const formatted = await Promise.all(
    (conversations || []).map(async (conv) => {
      const { count } = await supabaseClient
        .from('chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conv.id);

      const { data: lastMsg } = await supabaseClient
        .from('chat_messages')
        .select('content')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return {
        _id: conv.id,
        id: conv.id,
        title: conv.title || 'Untitled Conversation',
        lastMessage: lastMsg?.content || 'No messages yet',
        updatedAt: conv.updated_at,
        messageCount: count || 0,
      };
    })
  );

  return { conversations: formatted };
}

/** Fetch a single conversation with messages. */
export async function getConversation(
  conversationId: string,
  userSessionId: string,
): Promise<{ conversation: any; messages: ChatMessageRow[] } | null> {
  const { data: conversation, error: convError } = await supabaseClient
    .from('chat_conversations')
    .select('*')
    .eq('id', conversationId)
    .eq('user_session_id', userSessionId)
    .single();

  if (convError || !conversation) return null;

  const { data: messages, error: msgError } = await supabaseClient
    .from('chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (msgError) {
    console.error('[supabaseChat] Error fetching messages:', msgError);
    return null;
  }

  return {
    conversation: {
      _id: conversation.id,
      id: conversation.id,
      title: conversation.title || 'Untitled Conversation',
      updatedAt: conversation.updated_at,
    },
    messages: (messages || []).map((msg) => ({
      id: msg.id,
      text: msg.content,
      sender: msg.role === 'assistant' ? 'bot' as const : 'user' as const,
      timestamp: msg.created_at,
    })),
  };
}

/** Create or update a conversation and save messages. */
export async function saveConversation(params: {
  conversationId?: string;
  title: string;
  messages: { text: string; sender: string; timestamp?: string | Date }[];
  userSessionId: string;
}): Promise<{ success: boolean; conversationId?: string }> {
  const { conversationId, title, messages, userSessionId } = params;

  let finalId: string;

  if (conversationId) {
    // Update existing
    const { error } = await supabaseClient
      .from('chat_conversations')
      .update({ title: title || 'Untitled Conversation', updated_at: new Date().toISOString() })
      .eq('id', conversationId)
      .eq('user_session_id', userSessionId);

    if (error) {
      console.error('[supabaseChat] Error updating conversation:', error);
      return { success: false };
    }
    finalId = conversationId;
  } else {
    // Create new
    const { data: newConv, error } = await supabaseClient
      .from('chat_conversations')
      .insert({ title: title || 'Untitled Conversation', user_session_id: userSessionId, user_id: null })
      .select()
      .single();

    if (error || !newConv) {
      console.error('[supabaseChat] Error creating conversation:', error);
      return { success: false };
    }
    finalId = newConv.id;
  }

  // Save messages
  if (messages && messages.length > 0) {
    await supabaseClient.from('chat_messages').delete().eq('conversation_id', finalId);

    const rows = messages
      .filter((m) => m.text && m.text.trim().length > 0)
      .map((m) => ({
        conversation_id: finalId,
        content: m.text.trim(),
        role: m.sender === 'bot' ? 'assistant' : 'user',
        created_at: m.timestamp ? new Date(m.timestamp as any).toISOString() : new Date().toISOString(),
      }));

    if (rows.length > 0) {
      const { error: insertErr } = await supabaseClient.from('chat_messages').insert(rows);
      if (insertErr) {
        console.error('[supabaseChat] Error inserting messages:', insertErr);
        return { success: false };
      }
    }
  }

  return { success: true, conversationId: finalId };
}

/** Delete a conversation and its messages. */
export async function deleteConversationById(
  conversationId: string,
  userSessionId: string,
): Promise<{ success: boolean }> {
  // Verify ownership
  const { data: conv } = await supabaseClient
    .from('chat_conversations')
    .select('id')
    .eq('id', conversationId)
    .eq('user_session_id', userSessionId)
    .single();

  if (!conv) return { success: false };

  await supabaseClient.from('chat_messages').delete().eq('conversation_id', conversationId);
  const { error } = await supabaseClient
    .from('chat_conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_session_id', userSessionId);

  if (error) {
    console.error('[supabaseChat] Error deleting conversation:', error);
    return { success: false };
  }

  return { success: true };
}
