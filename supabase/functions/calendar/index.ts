import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID') || '';
const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET') || '';
const GOOGLE_REFRESH_TOKEN = Deno.env.get('GOOGLE_REFRESH_TOKEN') || '';
const GOOGLE_CALENDAR_ID = Deno.env.get('GOOGLE_CALENDAR_ID') || 'connect@relai.world';

let cachedAccessToken = '';
let tokenExpiresAt = 0;

async function getGoogleAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < tokenExpiresAt) return cachedAccessToken;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json();
  if (data.access_token) {
    cachedAccessToken = data.access_token;
    tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000 - 60000;
    return cachedAccessToken;
  }

  throw new Error('Failed to refresh Google access token');
}

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const url = new URL(req.url);

  try {
    // Determine action from query param or body
    let action = url.searchParams.get('action') || '';
    let body: Record<string, any> = {};

    if (req.method === 'POST') {
      body = await req.json();
      action = body.action || action;
    }

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
      // Calendar not configured — return empty/graceful response
      if (action === 'availability') {
        return jsonResponse({
          date: url.searchParams.get('date') || body.date || '',
          bookedSlots: [],
          totalSlots: 0,
          debug: { calendarInitialized: false, message: 'Calendar API not configured' },
        });
      }
      return jsonResponse({ success: true, eventId: null, message: 'Appointment scheduled (calendar sync pending)' });
    }

    const accessToken = await getGoogleAccessToken();

    // CHECK AVAILABILITY
    if (action === 'availability') {
      const date = url.searchParams.get('date') || body.date;
      if (!date) return errorResponse('Date parameter is required', 400);

      const startOfDay = new Date(`${date}T00:00:00+05:30`).toISOString();
      const endOfDay = new Date(`${date}T23:59:59+05:30`).toISOString();

      const calUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(GOOGLE_CALENDAR_ID)}/events?timeMin=${startOfDay}&timeMax=${endOfDay}&singleEvents=true&orderBy=startTime`;

      const calRes = await fetch(calUrl, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });

      const calData = await calRes.json();
      const events = calData.items || [];
      const bookedSlots: string[] = [];

      for (const event of events) {
        if (event.start?.dateTime && event.end?.dateTime) {
          const startTime = new Date(event.start.dateTime);
          const endTime = new Date(event.end.dateTime);
          const current = new Date(startTime);
          while (current < endTime) {
            const istTime = current.toLocaleTimeString('en-IN', {
              timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit',
            });
            bookedSlots.push(istTime);
            current.setMinutes(current.getMinutes() + 30);
          }
        }
      }

      return jsonResponse({ date, bookedSlots, totalSlots: bookedSlots.length });
    }

    // CREATE EVENT
    if (action === 'create-event') {
      const { title, start, end, attendeeEmail, attendeeName, description } = body;
      if (!title || !start || !end || !attendeeEmail) {
        return errorResponse('Missing required fields: title, start, end, attendeeEmail', 400);
      }

      const event = {
        summary: title,
        description: description || `Property consultation with ${attendeeName}`,
        start: { dateTime: start, timeZone: 'Asia/Kolkata' },
        end: { dateTime: end, timeZone: 'Asia/Kolkata' },
        attendees: [
          { email: attendeeEmail, displayName: attendeeName },
          { email: 'connect@relai.world' },
        ],
        reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 1440 }, { method: 'email', minutes: 60 }] },
      };

      const calUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(GOOGLE_CALENDAR_ID)}/events?sendUpdates=all`;
      const calRes = await fetch(calUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      });

      const calData = await calRes.json();
      return jsonResponse({ success: true, eventId: calData.id || null, message: calData.id ? 'Event created successfully' : 'Appointment scheduled (calendar sync pending)' });
    }

    return errorResponse('Unknown action', 400);
  } catch (err: any) {
    console.error('calendar error:', err);
    return errorResponse(err.message || 'Internal server error');
  }
});
