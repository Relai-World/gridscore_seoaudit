import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Loader2, Send, Bot, User, ArrowUp, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConversationSidebar from '@/components/chat/ConversationSidebar';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  predefinedOptions?: string[];
}

export default function WebBotPageFixed() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const sessionId = 'web-bot-session';
  
  // Generate unique user session ID - use useState to prevent re-generation
  const [userSessionId] = useState(() => {
    // Check if we already have a session ID in sessionStorage
    let existingId = '';
    try {
      existingId = sessionStorage.getItem('userSessionId') || '';
    } catch (e) {
      // Ignore storage errors
    }
    
    if (existingId && existingId.length > 0) {
      return existingId;
    }
    
    // Generate new unique session ID with crypto if available
    let newId;
    try {
      newId = crypto.randomUUID();
    } catch (e) {
      // Fallback to timestamp-based ID
      newId = `user-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    }
    
    try {
      sessionStorage.setItem('userSessionId', newId);
    } catch (e) {
      // Ignore storage errors
    }
    
    console.log('Generated new user session ID:', newId);
    return newId;
  });

  // Enhanced webhook response extraction
  const extractTextFromResponse = (responseData: string): string => {
    console.log('Raw webhook response:', responseData);
    
    // If it's already a clean string, return it
    if (typeof responseData === 'string' && !responseData.startsWith('{') && !responseData.startsWith('[')) {
      const cleaned = responseData.trim();
      if (cleaned.length > 10) { // Minimum meaningful response length
        console.log('Using direct string response:', cleaned);
        return cleaned;
      }
    }
    
    try {
      const jsonData = JSON.parse(responseData);
      console.log('Parsed JSON response:', jsonData);
      
      let extractedText = '';
      
      // Try common N8N response fields
      const responseFields = [
        'output', 'message', 'response', 'text', 'result', 'data', 
        'answer', 'reply', 'content', 'body', 'value', 'chatResponse'
      ];
      
      for (const field of responseFields) {
        if (jsonData[field] && typeof jsonData[field] === 'string') {
          extractedText = jsonData[field];
          console.log(`Found response in field '${field}':`, extractedText);
          break;
        }
      }
      
      // If no field found, look for nested objects
      if (!extractedText) {
        const values = Object.values(jsonData);
        for (const value of values) {
          if (typeof value === 'string' && value.trim().length > 10) {
            extractedText = value;
            console.log('Found response in nested value:', extractedText);
            break;
          }
          // Check if it's a nested object with response fields
          if (typeof value === 'object' && value !== null) {
            for (const field of responseFields) {
              if (value[field] && typeof value[field] === 'string') {
                extractedText = value[field];
                console.log(`Found response in nested field '${field}':`, extractedText);
                break;
              }
            }
            if (extractedText) break;
          }
        }
      }
      
      // Last resort - stringify the whole object
      if (!extractedText) {
        extractedText = JSON.stringify(jsonData, null, 2);
        console.log('Using stringified response as fallback');
      }
      
      return extractedText
        .replace(/\\n/g, '\n')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .replace(/\\t/g, '\t')
        .trim();
    } catch (error) {
      console.log('Failed to parse JSON, using raw response:', error);
      return responseData?.toString()?.trim() || '';
    }
  };

  const formatResponseText = (text: string): string => {
    return text
      .replace(/^\*\*(.*?)\*\*$/gm, '$1')
      .replace(/\*\*(.*?)\*\*/g, '**$1**')
      .replace(/^\* /gm, '• ')
      .replace(/^- /gm, '• ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/([.!?])\s*\n\s*([A-Z])/g, '$1\n\n$2')
      .trim();
  };

  const extractHelpOptions = (text: string) => {
    const optionPatterns = [
      /(?:Here are some options?|You can|Would you like to|Try asking):?\s*\n((?:\s*[-•*]\s*[^\n]+\n?)+)/i,
      /(?:Some suggestions?|Options?|Choose from):?\s*\n((?:\s*[-•*]\s*[^\n]+\n?)+)/i,
    ];

    for (const pattern of optionPatterns) {
      const match = text.match(pattern);
      if (match) {
        const optionsText = match[1];
        const options = optionsText
          .split('\n')
          .map(line => line.replace(/^\s*[-•*]\s*/, '').trim())
          .filter(line => line.length > 0 && line.length < 100);
        
        if (options.length > 0) {
          const cleanText = text.replace(match[0], '').trim();
          return { cleanText, options };
        }
      }
    }

    return { cleanText: text, options: [] };
  };

  const generateFallbackResponse = (userMessage: string): string => {
    const message = userMessage.toLowerCase();
    
    if (message.includes('2bhk') || message.includes('apartment')) {
      return `I can help you find 2BHK apartments in Hyderabad. Based on our database of 2000+ properties, here are some popular areas:

**Prime Locations for 2BHK Apartments:**
• **Kondapur** - IT corridor proximity, excellent connectivity
• **Kukatpally** - Established area with good amenities  
• **Miyapur** - Metro connectivity, emerging locality
• **Madhapur** - HITEC City vicinity, premium properties

Would you like to see specific properties in any of these areas?`;
    }
    
    if (message.includes('gachibowli') || message.includes('hitech')) {
      return `Gachibowli is one of Hyderabad's premier IT hubs and real estate hotspots:

**Why Gachibowli is Popular:**
• Major IT companies (Microsoft, Google, Amazon)
• Excellent metro and bus connectivity
• Modern infrastructure and amenities
• High rental yield and appreciation potential

**Property Types Available:**
• Luxury apartments and penthouses
• Gated communities with modern amenities
• Ready-to-move and under-construction options

What's your budget range for Gachibowli properties?`;
    }
    
    return `I understand you're looking for "${userMessage}". Based on our database of 2000+ verified properties in Hyderabad, I can help you find exactly what you need.

**I can assist you with:**
• Property search based on your preferences
• Area analysis and connectivity information
• Pricing guidance and market insights
• Legal documentation support

Could you share more details about your requirements?`;
  };

  // Generate conversation title from first user message
  const generateConversationTitle = (userMessage: string): string => {
    let title = userMessage.slice(0, 50);
    title = title.trim();
    
    if (title.length < 5) {
      return 'New Conversation';
    }
    
    if (userMessage.length > 50) {
      title += '...';
    }
    
    return title.charAt(0).toUpperCase() + title.slice(1);
  };

  // Save conversation to MongoDB
  const saveConversation = async (conversationId: string | null, messages: Message[]) => {
    try {
      if (messages.length === 0) return;

      // Filter out messages with empty text content
      const validMessages = messages.filter(msg => 
        msg.text && 
        msg.text.trim().length > 0 && 
        msg.text.trim() !== 'Typing...'
      );

      if (validMessages.length === 0) return;

      const firstUserMessage = validMessages.find(msg => msg.sender === 'user');
      const title = firstUserMessage ? generateConversationTitle(firstUserMessage.text) : 'New Conversation';

      const payload = {
        conversationId,
        title,
        messages: validMessages.map(msg => ({
          text: msg.text.trim(),
          sender: msg.sender,
          timestamp: msg.timestamp,
          predefinedOptions: msg.predefinedOptions,
        })),
      };

      console.log('Saving conversation payload:', payload);

      const { saveConversation: saveConv } = await import('@/lib/supabaseChat');
      const data = await saveConv({
        conversationId: payload.conversationId,
        title: payload.title,
        messages: payload.messages,
        userSessionId: userSessionId || '',
      });

      if (data.success) {
        console.log('Save response:', data);
        if (!currentConversationId && data.conversationId) {
          setCurrentConversationId(data.conversationId);
          console.log('Set conversation ID to:', data.conversationId);
        }
      } else {
        console.error('Save failed:', response.status, await response.text());
      }
    } catch (error) {
      console.error('Error saving conversation:', error);
    }
  };

  // Load conversation from Supabase
  const loadConversation = async (conversationId: string) => {
    try {
      const { getConversation } = await import('@/lib/supabaseChat');
      const data = await getConversation(conversationId, userSessionId || '');
      if (data) {
        setMessages(data.messages.map((msg: any) => ({
          id: msg.id,
          text: msg.text,
          sender: msg.sender,
          timestamp: new Date(msg.timestamp),
          predefinedOptions: msg.predefinedOptions,
        })));
        setCurrentConversationId(conversationId);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  // Start new conversation
  const startNewConversation = () => {
    console.log('Starting new conversation - clearing conversation ID and all state');
    // Force clear conversation ID and reset all state
    setCurrentConversationId(null);
    setMessages([]);
    setInput('');
    setIsLoading(false);
    
    // Clear any browser session storage that might persist conversation data
    try {
      sessionStorage.removeItem('currentConversationId');
      sessionStorage.removeItem('chatMessages');
    } catch (e) {
      // Ignore storage errors
    }
    
    // Add welcome message
    const welcomeMessage: Message = {
      id: 'welcome',
      text: `Hello! I'm your Relai AI assistant, here to help you navigate Hyderabad's real estate market.

I have access to 2000+ residential properties and can help you with:

🏠 **Property Search** - Find homes that match your preferences
📍 **Location Insights** - Area analysis and connectivity information  
💰 **Pricing Guidance** - Market rates and investment advice
📋 **Legal Support** - Documentation and compliance assistance
🏗️ **Builder Information** - Verified developer details

What would you like to explore today?`,
      sender: 'bot',
      timestamp: new Date(),
      predefinedOptions: [
        'Show me 2BHK apartments under 80 lakhs',
        'Tell me about Gachibowli area',
        'I need a property near IT corridor',
        'What are the best investment areas?'
      ]
    };
    setMessages([welcomeMessage]);
  };

  // Initialize with welcome message (only once)
  useEffect(() => {
    // Clear any persisted conversation data on page load
    console.log('Page loaded - initializing fresh conversation');
    setCurrentConversationId(null);
    startNewConversation();
  }, []); // Empty dependency array - only run once on mount

  // Auto-save conversation when messages change (debounced and controlled)
  useEffect(() => {
    // Only save if there are user messages (not just welcome message)
    const hasUserMessages = messages.some(msg => msg.sender === 'user');
    if (hasUserMessages && messages.length > 1) { // Ensure we have more than just welcome message
      const timer = setTimeout(() => {
        console.log('Auto-saving conversation with', messages.length, 'messages');
        saveConversation(currentConversationId, messages);
      }, 3000); // Increased delay to reduce frequent saves

      return () => clearTimeout(timer);
    }
  }, [messages, currentConversationId]);

  // Auto-scroll to bottom when messages change (debounced to prevent excessive scrolling)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (messagesEndRef.current && chatContainerRef.current) {
        messagesEndRef.current.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'end',
          inline: 'nearest' 
        });
      }
    }, 200); // Debounced scroll

    return () => clearTimeout(timeoutId);
  }, [messages]);

  // Simplified scroll for loading state
  useEffect(() => {
    if (isLoading) {
      const timeoutId = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'end' 
        });
      }, 300);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isLoading]);

  const formatMessageContent = (text: string) => {
    return text.split('\n').map((line, index) => (
      <div key={index}>
        {line}
        {index < text.split('\n').length - 1 && <br />}
      </div>
    ));
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    // Add user message
    const newUserMessage: Message = {
      id: `user_${Date.now()}`,
      text: userMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, newUserMessage]);

    // Add typing indicator
    const typingMessage: Message = {
      id: 'typing',
      text: 'Typing...',
      sender: 'bot',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, typingMessage]);

    try {
      let responseText = '';
      let webhookWorked = false;

      // Try N8N webhook with different parameter formats
      const currentSessionId = currentConversationId || sessionId;
      
      // Prepare conversation history for context (last 5 messages excluding current user message)
      const recentMessages = messages
        .filter(msg => msg.id !== 'typing' && msg.text.trim() !== 'Typing...')
        .slice(-5)
        .map(msg => `${msg.sender}: ${msg.text}`)
        .join('\n');
      
      const parameterFormats = [
        () => {
          const url = new URL('https://navaneeth03.app.n8n.cloud/webhook/my-webhook');
          url.searchParams.append('message', userMessage);
          url.searchParams.append('sessionId', currentSessionId);
          url.searchParams.append('conversationId', currentConversationId || 'new');
          url.searchParams.append('context', 'property_search');
          url.searchParams.append('agent', 'Web Bot User');
          if (recentMessages) {
            url.searchParams.append('conversation_history', recentMessages);
          }
          return url.toString();
        },
        () => {
          const url = new URL('https://navaneeth03.app.n8n.cloud/webhook/my-webhook');
          url.searchParams.append('query', userMessage);
          url.searchParams.append('sessionId', currentSessionId);
          url.searchParams.append('conversationId', currentConversationId || 'new');
          if (recentMessages) {
            url.searchParams.append('history', recentMessages);
          }
          return url.toString();
        }
      ];

      for (const formatFunc of parameterFormats) {
        try {
          console.log('Sending N8N request with conversation ID:', currentConversationId);
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
          
          const response = await fetch(formatFunc(), {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
          });
          
          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.text();
            console.log('N8N webhook response received:', data);
            responseText = extractTextFromResponse(data);
            responseText = formatResponseText(responseText);
            
            // Validate that we got a meaningful response
            if (responseText && responseText.length > 10 && !responseText.includes('undefined')) {
              console.log('Valid webhook response extracted:', responseText.substring(0, 100) + '...');
              webhookWorked = true;
              break;
            } else {
              console.log('Webhook response too short or invalid, trying next format...');
            }
          } else {
            console.log('Webhook response not OK:', response.status, response.statusText);
          }
        } catch (error) {
          console.log('N8N format failed, trying next...', error);
          continue;
        }
      }

      // Fallback response if webhook fails
      if (!webhookWorked) {
        responseText = generateFallbackResponse(userMessage);
        responseText = formatResponseText(responseText);
      }

      const { cleanText, options } = extractHelpOptions(responseText);
      
      // Remove typing indicator and add bot response
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => msg.id !== 'typing');
        const botMessage: Message = {
          id: `bot_${Date.now()}`,
          text: cleanText,
          sender: 'bot',
          timestamp: new Date(),
          predefinedOptions: options.length > 0 ? options : undefined,
        };
        return [...withoutTyping, botMessage];
      });

    } catch (error) {
      console.error('Error sending message:', error);
      
      // Remove typing indicator and add fallback response
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => msg.id !== 'typing');
        const fallbackText = generateFallbackResponse(userMessage);
        const { cleanText, options } = extractHelpOptions(fallbackText);
        
        const errorMessage: Message = {
          id: `fallback_${Date.now()}`,
          text: cleanText,
          sender: 'bot',
          timestamp: new Date(),
          predefinedOptions: options.length > 0 ? options : undefined,
        };
        return [...withoutTyping, errorMessage];
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Conversation Sidebar */}
      <ConversationSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSelectConversation={loadConversation}
        onNewConversation={startNewConversation}
        currentConversationId={currentConversationId}
        userSessionId={userSessionId}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(true)}
              className="h-8 w-8 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(true)}
              className="hidden md:flex h-8 w-8"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="w-10 h-10 bg-[#3350a3] rounded-full flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                Relai AI Assistant
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Real Estate Expert for Hyderabad
              </p>
            </div>
          </div>
          <div className="text-xs text-gray-400 dark:text-gray-500">
            {messages.length > 1 ? `${Math.floor((messages.length - 1) / 2)} exchanges` : 'New conversation'}
          </div>
        </div>

        {/* Chat Messages */}
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}
              >
                <div className={`flex max-w-[85%] ${message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start space-x-2`}>
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarFallback className={`${message.sender === 'user' ? 'bg-[#3350a3]' : 'bg-gray-600'} text-white`}>
                      {message.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className={`rounded-2xl px-4 py-2 ${
                    message.sender === 'user' 
                      ? 'bg-[#3350a3] text-white ml-2' 
                      : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm mr-2'
                  }`}>
                    <div className="text-sm leading-relaxed">
                      {message.id === 'typing' ? (
                        <div className="flex items-center space-x-1">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Typing...</span>
                        </div>
                      ) : (
                        formatMessageContent(message.text)
                      )}
                    </div>
                    
                    {message.predefinedOptions && message.predefinedOptions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.predefinedOptions.map((option, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setInput(option);
                              setTimeout(() => handleSendMessage(), 100);
                            }}
                            className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                          >
                            {option}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center space-x-2">
            <div className="flex-1 relative">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                className="pr-12 resize-none border-gray-300 dark:border-gray-600 focus:border-[#3350a3] dark:focus:border-[#3350a3]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isLoading}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 bg-[#3350a3] hover:bg-blue-700 disabled:bg-gray-300 dark:disabled:bg-gray-600"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}