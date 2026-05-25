import { useState, useEffect, useRef } from 'react';
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Send, Bot, User, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  predefinedOptions?: string[];
}

export default function WebBotPageNew() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [sessionId, setSessionId] = useState<string>('');

  // Generate unique session ID once and persist it with enhanced cache management
  useEffect(() => {
    // Try to restore session and messages from localStorage for persistent cache
    let storedSessionId = localStorage.getItem('chatSessionId');
    let storedMessages: Message[] = [];
    
    try {
      const storedMessagesStr = localStorage.getItem('chatMessages');
      if (storedMessagesStr) {
        const parsed = JSON.parse(storedMessagesStr);
        storedMessages = parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (error) {
      console.error('Error parsing stored messages:', error);
      localStorage.removeItem('chatMessages');
    }
    
    if (!storedSessionId) {
      storedSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem('chatSessionId', storedSessionId);
    }
    
    setSessionId(storedSessionId);
    console.log('🆔 Session ID:', storedSessionId);
    
    // Restore messages if available, otherwise show welcome message
    if (storedMessages.length > 0) {
      setMessages(storedMessages);
      console.log(`💬 Restored ${storedMessages.length} messages from cache`);
    } else {
      const welcomeMessage: Message = {
        id: 'welcome',
        text: 'Hello! Welcome to Relai - your unbiased real estate advisory company in Hyderabad.\n\nAre you looking for a property? I can help you find the best suitable property/home in Hyderabad from our database of 2000+ residential properties.\n\nRelai is an unbiased advisory company that helps you make informed decisions about real estate investments.\n\nHow can I assist you in finding your perfect home today?',
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  }, []); // Empty dependency array - only run once
  
  // Save messages to localStorage whenever messages change for persistent cache
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem('chatMessages', JSON.stringify(messages));
      } catch (error) {
        console.error('Error saving messages to cache:', error);
      }
    }
  }, [messages]);

  // Auto scroll to bottom when new messages are added - use RAF to prevent conflicts
  useEffect(() => {
    if (messagesEndRef.current) {
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [messages.length]); // Only depend on length to prevent unnecessary scrolls

  // Start new conversation
  const startNewConversation = () => {
    // Generate new session ID - same format as your previous implementation
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem('chatSessionId', newSessionId);
    setSessionId(newSessionId);
    console.log('🆔 New Session ID:', newSessionId);
    
    // Clear cached messages from localStorage
    localStorage.removeItem('chatMessages');
    
    // Clear messages and add welcome message
    const welcomeMessage: Message = {
      id: 'welcome_new',
      text: 'Hello! Welcome to Relai - your unbiased real estate advisory company in Hyderabad.\n\nAre you looking for a property? I can help you find the best suitable property/home in Hyderabad from our database of 2000+ residential properties.\n\nRelai is an unbiased advisory company that helps you make informed decisions about real estate investments.\n\nHow can I assist you in finding your perfect home today?',
      sender: 'bot',
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  // Extract text from webhook response (handles JSON parsing) - based on your previous implementation
  const extractTextFromResponse = (responseData: string): string => {
    // First try to parse as JSON
    try {
      const jsonData = JSON.parse(responseData);
      
      // Check for common JSON response keys
      let extractedText = '';
      if (jsonData.output) {
        extractedText = jsonData.output;
      } else if (jsonData.message) {
        extractedText = jsonData.message;
      } else if (jsonData.response) {
        extractedText = jsonData.response;
      } else if (jsonData.text) {
        extractedText = jsonData.text;
      } else if (jsonData.result) {
        extractedText = jsonData.result;
      } else if (jsonData.data) {
        extractedText = jsonData.data;
      } else if (typeof jsonData === 'string') {
        extractedText = jsonData;
      } else {
        // If it's an object but no recognized key, look for any string value
        const values = Object.values(jsonData);
        for (const value of values) {
          if (typeof value === 'string' && value.trim().length > 0) {
            extractedText = value;
            break;
          }
        }
        // Last resort: return stringified JSON
        if (!extractedText) {
          extractedText = JSON.stringify(jsonData);
        }
      }
      
      // Clean up common escape sequences and formatting
      extractedText = extractedText
        .replace(/\\n/g, '\n')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .replace(/\\t/g, '\t')
        .replace(/\\r/g, '\r');
      
      return extractedText;
      
    } catch (parseError) {
      // If it contains JSON-like structure but isn't valid JSON, try to extract manually
      const jsonMatch = responseData.match(/\{"[^"]*":\s*"([^"]*(?:\\.[^"]*)*)"\}/);
      if (jsonMatch) {
        return jsonMatch[1]
          .replace(/\\"/g, '"')
          .replace(/\\n/g, '\n')
          .replace(/\\\\/g, '\\')
          .replace(/\\t/g, '\t')
          .replace(/\\r/g, '\r');
      }
      
      // Try to extract output field specifically with better regex
      const outputMatch = responseData.match(/"output":\s*"([^"]*(?:\\.[^"]*)*)"/s);
      if (outputMatch) {
        return outputMatch[1]
          .replace(/\\"/g, '"')
          .replace(/\\n/g, '\n')
          .replace(/\\\\/g, '\\')
          .replace(/\\t/g, '\t')
          .replace(/\\r/g, '\r');
      }
      
      // If all else fails, return as plain text
      return responseData;
    }
  };

  // Format text with better structure and proper line breaks - based on your previous implementation
  const formatResponseText = (text: string): string => {
    if (!text) return '';
    
    let formattedText = text;

    // Add proper spacing around separators
    formattedText = formattedText.replace(/---/g, '\n\n---\n\n');
    
    // Handle emoji numbered lists (1️⃣, 2️⃣, 3️⃣, etc.) more effectively
    // Split text into lines and process each line
    const lines = formattedText.split('\n');
    const processedLines: string[] = [];
    
    lines.forEach(line => {
      // Check if line contains multiple emoji numbers
      const emojiPattern = /(\d+️⃣[^️]+?)(?=\d+️⃣|$)/g;
      const matches = line.match(emojiPattern);
      
      if (matches && matches.length > 1) {
        // Split into separate lines for each emoji number
        matches.forEach(match => {
          processedLines.push(match.trim());
        });
      } else {
        processedLines.push(line);
      }
    });
    
    formattedText = processedLines.join('\n');
    
    // Add line breaks before regular numbered lists (1., 2., 3., etc.)
    formattedText = formattedText.replace(/(\s)(\d+\.\s)/g, '\n\n$2');
    
    // Add line breaks before lettered lists (a., b., c., etc.)
    formattedText = formattedText.replace(/(\s)([a-z]\.\s)/g, '\n\n$2');
    
    // Add line breaks before emoji indicators for property details
    formattedText = formattedText
      .replace(/📍/g, '\n📍')       // Add line break before location
      .replace(/🏠/g, '\n🏠')       // Add line break before type
      .replace(/🔑/g, '\n🔑')       // Add line break before configuration
      .replace(/🟦/g, '\n🟦')       // Add line break before size
      .replace(/📆/g, '\n📆')       // Add line break before possession
      .replace(/💰/g, '\n💰')       // Add line break before price
      .replace(/📑/g, '\n📑')       // Add line break before RERA
      .replace(/🏢/g, '\n🏢');      // Add line break before building name

    // Add line breaks before common question starters
    formattedText = formattedText
      .replace(/(\s)(Would you like)/g, '\n\n$2')
      .replace(/(\s)(Could you)/g, '\n\n$2')
      .replace(/(\s)(Are you)/g, '\n\n$2')
      .replace(/(\s)(Do you)/g, '\n\n$2')
      .replace(/(\s)(May I)/g, '\n\n$2')
      .replace(/(\s)(Let me know)/g, '\n\n$2')
      .replace(/(\s)(Please)/g, '\n\n$2')
      .replace(/(\s)(Next,)/g, '\n\n$2')
      .replace(/(\s)(Options:)/g, '\n\n$2');

    // Add line breaks before common continuation phrases
    formattedText = formattedText
      .replace(/(\s)(This helps)/g, '\n\n$2')
      .replace(/(\s)(For example)/g, '\n\n$2')
      .replace(/(\s)(In other words)/g, '\n\n$2')
      .replace(/(\s)(Let's personalise)/g, '\n\n$2')
      .replace(/(\s)(To get you)/g, '\n\n$2');

    // Clean up excessive spacing but preserve structure
    formattedText = formattedText
      .replace(/\n\s*\n\s*\n/g, '\n\n')  // Clean up excessive line breaks
      .replace(/\n /g, '\n')             // Remove spaces after line breaks
      .replace(/^\n+/g, '')              // Remove leading line breaks
      .trim();
    
    return formattedText;
  };

  // Function to detect and extract help-related options from text - based on your previous implementation
  const extractHelpOptions = (text: string): { cleanText: string; options: string[] } => {
    const options: string[] = [];
    let cleanText = text;

    // Pattern 1: "If you need help" patterns
    const helpPatterns = [
      /If you need help ([^.!?]+[.!?])/gi,
      /if you need help ([^.!?]+[.!?])/gi,
      /If you want help ([^.!?]+[.!?])/gi,
      /if you want help ([^.!?]+[.!?])/gi,
      /let me know if you need help ([^.!?]+[.!?])/gi,
      /Let me know if you need help ([^.!?]+[.!?])/gi,
      /just let me know if you need help/gi,
      /just let me know!/gi
    ];

    helpPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          // Remove the match from clean text
          cleanText = cleanText.replace(match, '').replace(/\s+/g, ' ').trim();
          // Add "I need help" button
          if (!options.includes('I need help')) {
            options.push('I need help');
          }
        });
      }
    });

    // Pattern 2: Specific help phrases
    const specificHelpPhrases = [
      'choosing an area',
      'choosing the flat size',
      'figuring out your budget',
      'deciding on the timeline',
      'help deciding',
      'help figuring'
    ];

    specificHelpPhrases.forEach(phrase => {
      if (text.toLowerCase().includes(phrase)) {
        if (!options.includes('I need help')) {
          options.push('I need help');
        }
      }
    });

    // Pattern 3: Question mark with help context
    if (text.includes('?') && text.toLowerCase().includes('help')) {
      if (!options.includes('I need help')) {
        options.push('I need help');
      }
    }

    // Clean up the text by removing redundant phrases
    cleanText = cleanText
      .replace(/\s*,\s*just let me know!/gi, '')
      .replace(/\s*Let me know if you need help!/gi, '')
      .replace(/\s*If you need help[^.!?]*[.!?]/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    return { cleanText, options };
  };

  // Function to parse markdown links and convert Maps Link to Google Maps URLs
  const parseMarkdownLinks = (text: string) => {
    // First handle standard markdown links
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts: (string | JSX.Element)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      // Add text before the link
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }
      
      // Add the link element
      const linkText = match[1];
      const linkUrl = match[2];
      parts.push(
        <a
          key={match.index}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline break-all"
        >
          {linkText}
        </a>
      );
      
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text after the last link
    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }
    
    // If no markdown links were found, process the original text for Maps Link
    if (parts.length === 0) {
      return parseTextWithMapsLinks(text);
    }
    
    // Process each text part for Maps Link
    const processedParts: (string | JSX.Element)[] = [];
    parts.forEach((part, index) => {
      if (typeof part === 'string') {
        const mapsLinkParts = parseTextWithMapsLinks(part);
        if (Array.isArray(mapsLinkParts)) {
          processedParts.push(...mapsLinkParts);
        } else {
          processedParts.push(mapsLinkParts);
        }
      } else {
        processedParts.push(part);
      }
    });
    
    return processedParts.length > 0 ? processedParts : [text];
  };

  // Function to handle Maps Link text - no hyperlinks, just return plain text
  const parseTextWithMapsLinks = (text: string) => {
    // Just return the text as-is, no hyperlinks
    return [text];
  };

  // Function to format message content with proper structure - based on your previous implementation
  const formatMessageContent = (text: string) => {
    // Split text into paragraphs
    const paragraphs = text.split('\n\n');
    
    return paragraphs.map((paragraph, index) => {
      // Check if paragraph contains bullet points (including various formats)
      if (paragraph.includes('• ') || paragraph.includes('- ') || /^\d+[\.\)]\s/.test(paragraph) || /^[a-zA-Z][\.\)]\s/.test(paragraph)) {
        const lines = paragraph.split('\n');
        const title = lines[0].includes('• ') || lines[0].includes('- ') || /^\d+[\.\)]\s/.test(lines[0]) || /^[a-zA-Z][\.\)]\s/.test(lines[0]) ? null : lines[0];
        const bullets = lines.filter(line => line.includes('• ') || line.includes('- ') || /^\d+[\.\)]\s/.test(line) || /^[a-zA-Z][\.\)]\s/.test(line));
        const otherLines = lines.filter(line => !line.includes('• ') && !line.includes('- ') && !/^\d+[\.\)]\s/.test(line) && !/^[a-zA-Z][\.\)]\s/.test(line) && line !== title);
        
        return (
          <div key={index} className={index > 0 ? 'mt-4' : ''}>
            {title && <p className="mb-2 font-medium">{parseMarkdownLinks(title)}</p>}
            {bullets.length > 0 && (
              <ul className="list-none space-y-1 mb-2">
                {bullets.map((bullet, bulletIndex) => (
                  <li key={bulletIndex} className="flex items-start">
                    <span className="text-[#3350a3] mr-2 mt-0.5 flex-shrink-0">•</span>
                    <span>{parseMarkdownLinks(bullet.replace(/^[•-]\s*/, '').replace(/^\d+[\.\)]\s*/, '').replace(/^[a-zA-Z][\.\)]\s*/, ''))}</span>
                  </li>
                ))}
              </ul>
            )}
            {otherLines.map((line, lineIndex) => (
              <p key={lineIndex} className="mb-1">{parseMarkdownLinks(line)}</p>
            ))}
          </div>
        );
      }
      
      // Check if paragraph contains numbered lists
      if (/^\d+\./.test(paragraph.trim())) {
        const lines = paragraph.split('\n');
        const numberedItems = lines.filter(line => /^\d+\./.test(line.trim()));
        const otherLines = lines.filter(line => !/^\d+\./.test(line.trim()));
        
        return (
          <div key={index} className={index > 0 ? 'mt-4' : ''}>
            {otherLines.map((line, lineIndex) => (
              <p key={lineIndex} className="mb-2">{parseMarkdownLinks(line)}</p>
            ))}
            {numberedItems.length > 0 && (
              <ol className="list-decimal list-inside space-y-1 ml-4">
                {numberedItems.map((item, itemIndex) => (
                  <li key={itemIndex}>{parseMarkdownLinks(item.replace(/^\d+\.\s*/, ''))}</li>
                ))}
              </ol>
            )}
          </div>
        );
      }
      
      // Regular paragraph - split by single line breaks for better readability
      const lines = paragraph.split('\n').filter(line => line.trim());
      
      return (
        <div key={index} className={index > 0 ? 'mt-4' : ''}>
          {lines.map((line, lineIndex) => (
            <p key={lineIndex} className={lineIndex > 0 ? 'mt-2' : ''}>
              {parseMarkdownLinks(line)}
            </p>
          ))}
        </div>
      );
    });
  };

  // Generate fallback response
  const generateFallbackResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('property') || lowerMessage.includes('house') || lowerMessage.includes('apartment')) {
      return "I can help you find properties in Hyderabad! Could you share more details about what you're looking for? For example, preferred location, budget range, or property type (2BHK, 3BHK, etc.)?";
    }
    
    if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('budget')) {
      return "For property pricing information, I'd be happy to help! Could you specify the location and type of property you're interested in? This will help me provide accurate pricing details.";
    }
    
    if (lowerMessage.includes('location') || lowerMessage.includes('area')) {
      return "Hyderabad has many great areas! Some popular locations include Kondapur, Gachibowli, Hitec City, Kukatpally, and Shamshabad. What specific area interests you or what amenities are you looking for nearby?";
    }
    
    return "I'm here to help with your real estate needs in Hyderabad. You can ask me about properties, pricing, locations, market trends, or anything else related to real estate. What would you like to know?";
  };

  // Send message to N8N webhook
  const sendMessage = async (userMessage: string) => {
    if (!userMessage.trim()) return;

    const newUserMessage: Message = {
      id: `user_${Date.now()}`,
      text: userMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    setIsLoading(true);

    const typingMessage: Message = {
      id: `typing_${Date.now()}`,
      text: 'Thinking, Might take 30 secs for response',
      sender: 'bot',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, typingMessage]);

    let progressInterval: NodeJS.Timeout | null = null;
    
    try {
      let responseText = '';
      let webhookWorked = false;

      // Add progress updates during long webhook wait
      progressInterval = setInterval(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === typingMessage.id 
            ? { ...msg, text: 'Still thinking... Please wait.' }
            : msg
        ));
      }, 30000); // Update every 30 seconds

      try {
        const webhookUrl = new URL('https://navaneeth03.app.n8n.cloud/webhook/my-webhook');
        webhookUrl.searchParams.append('message', userMessage);
        webhookUrl.searchParams.append('sessionId', sessionId);
        webhookUrl.searchParams.append('context', 'property_search');
        webhookUrl.searchParams.append('agent', 'Web Bot User');
        
        console.log('🚀 Sending to N8N webhook:', webhookUrl.toString());
        console.log('📤 Message:', userMessage);
        console.log('🔑 Session ID:', sessionId);
        
        const response = await fetch(webhookUrl.toString(), {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(180000), // 3 minutes timeout
        });

        console.log('📥 N8N Response received!');
        console.log('✅ Status:', response.status);

        if (progressInterval) clearInterval(progressInterval);

        const data = await response.text();
        console.log('📄 Raw response:', data);
        
        if (data && data.trim()) {
          responseText = extractTextFromResponse(data);
          console.log('🔍 Extracted text:', responseText);
          
          if (responseText && responseText.trim()) {
            responseText = formatResponseText(responseText);
            webhookWorked = true;
            console.log('✅ N8N webhook succeeded!');
          }
        }
      } catch (error) {
        console.log('💥 N8N webhook failed:', error);
      }

      if (progressInterval) clearInterval(progressInterval);

      // Use fallback if webhook failed
      if (!webhookWorked) {
        console.log('🔄 Using fallback response');
        responseText = generateFallbackResponse(userMessage);
        responseText = formatResponseText(responseText);
      }

      // Remove typing message and add bot response
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => msg.id !== typingMessage.id);
        const botResponse: Message = {
          id: `bot_${Date.now()}`,
          text: responseText,
          sender: 'bot',
          timestamp: new Date(),
        };
        return [...withoutTyping, botResponse];
      });

    } catch (error) {
      console.error('Error in chat:', error);
      if (progressInterval) clearInterval(progressInterval);
      
      // Remove typing message and add error response
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => msg.id !== typingMessage.id);
        const errorResponse: Message = {
          id: `error_${Date.now()}`,
          text: "I apologize, but I'm having trouble processing your request right now. Please try again in a moment, or contact our support team if the issue persists.",
          sender: 'bot',
          timestamp: new Date(),
        };
        return [...withoutTyping, errorResponse];
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = () => {
    if (input.trim() && !isLoading) {
      sendMessage(input);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const predefinedOptions = [
    "Show me 2BHK apartments under ₹80 lakhs",
    "Tell me about Gachibowli area",
    "I need a property near IT corridor",
    "What are the best investment areas?"
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Fixed Header */}
      <div className="bg-white shadow-sm border-b flex-shrink-0 z-10">
        <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-4">
          {/* Mobile Header Layout */}
          <div className="flex flex-col space-y-2 sm:hidden">
            <div className="flex items-center justify-between">
              <Link href="/">
                <Button variant="ghost" size="sm" className="p-2">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  <span className="text-sm">Back</span>
                </Button>
              </Link>
              <Button onClick={startNewConversation} variant="outline" size="sm" className="text-xs">
                New Chat
              </Button>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <Bot className="h-5 w-5 text-blue-600" />
              <h1 className="text-lg font-semibold text-gray-900">Relai AI Assistant</h1>
            </div>
            {/* Session id hidden from UI to avoid confusion */}
            {/* <div className="text-center">
              <span className="text-xs text-gray-500">Session: {sessionId.slice(-8)}</span>
            </div> */}
          </div>
          
          {/* Desktop Header Layout */}
          <div className="hidden sm:flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Bot className="h-6 w-6 text-blue-600" />
                <h1 className="text-xl font-semibold text-gray-900">Relai AI Assistant</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Session id hidden from UI to avoid confusion */}
              {/* <span className="text-sm text-gray-500">Session: {sessionId.slice(-8)}</span> */}
              <Button onClick={startNewConversation} variant="outline" size="sm">
                New Conversation
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Content Area */}
      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full min-h-0">
        {/* Scrollable Messages Area */}
        <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-4 sm:py-6">
          <div className="space-y-3 sm:space-y-4">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[85%] sm:max-w-[80%] ${message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start space-x-2`}>
                    <div className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center ${
                      message.sender === 'user' 
                        ? 'bg-blue-600 text-white ml-2' 
                        : 'bg-gray-200 text-gray-600 mr-2'
                    }`}>
                      {message.sender === 'user' ? <User className="h-3 w-3 sm:h-4 sm:w-4" /> : <Bot className="h-3 w-3 sm:h-4 sm:w-4" />}
                    </div>
                    <Card className={`p-3 sm:p-4 ${
                      message.sender === 'user' 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-white border-gray-200'
                    }`}>
                      <div className="break-words">
                        {message.sender === 'bot' ? formatMessageContent(message.text) : (
                          <div className="whitespace-pre-wrap">{message.text}</div>
                        )}
                      </div>
                      

                      
                      <div className={`text-xs mt-2 ${
                        message.sender === 'user' ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </Card>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Fixed Bottom Section */}
        <div className="flex-shrink-0 bg-white border-t z-10">
          <div className="px-2 sm:px-4 py-3 sm:py-4">
            {/* Predefined Options */}
            {messages.length <= 1 && (
              <div className="mb-3 sm:mb-4">
                <p className="text-xs sm:text-sm text-gray-600 mb-2">Quick suggestions:</p>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {predefinedOptions.map((option, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => sendMessage(option)}
                      disabled={isLoading}
                      className="text-xs sm:text-sm text-left px-2 py-1 sm:px-3 sm:py-2 h-auto"
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="flex space-x-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1 text-sm sm:text-base"
              />
              <Button
                onClick={handleSendMessage}
                disabled={isLoading || !input.trim()}
                size="sm"
                className="px-3 sm:px-4"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}