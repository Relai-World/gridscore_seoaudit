import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY') || '';

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const { message, conversationHistory, propertyContext } = await req.json();

    if (!message) {
      return errorResponse('Message is required', 400);
    }

    if (!OPENAI_API_KEY) {
      return errorResponse('AI service not configured', 500);
    }

    const systemPrompt = propertyContext
      ? `You are a helpful real estate assistant for Relai. You are discussing a specific property: ${propertyContext}. Help the user with questions about this property, pricing, location, amenities, and investment potential. Be concise and helpful.`
      : `You are a helpful real estate assistant for Relai, a real estate platform in Hyderabad, India. Help users with property queries, investment advice, and real estate information. Be concise and helpful.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(conversationHistory || []),
      { role: 'user', content: message },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI API error:', response.status, errorData);
      return errorResponse('AI service temporarily unavailable', 503);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'I apologize, but I was unable to generate a response. Please try again.';

    return jsonResponse({ success: true, response: reply });
  } catch (err: any) {
    console.error('property-chatbot error:', err);
    return errorResponse(err.message || 'Internal server error');
  }
});
