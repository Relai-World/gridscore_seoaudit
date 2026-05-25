import { Router } from 'express';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

const router = Router();

//hello testing///
// Initialize Google Calendar API client
let calendar: any = null;

const initializeCalendar = async () => {
  try {
    // Check for required environment variables
    const requiredEnvVars = {
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
      GOOGLE_REFRESH_TOKEN: process.env.GOOGLE_REFRESH_TOKEN,
      GOOGLE_CALENDAR_ID: process.env.GOOGLE_CALENDAR_ID
    };

    const missingVars = Object.entries(requiredEnvVars)
      .filter(([key, value]) => !value)
      .map(([key]) => key);

    if (missingVars.length > 0) {
      console.error('❌ Missing Google Calendar environment variables:', missingVars);
      console.error('Calendar functionality will be disabled. Please set these variables in production:');
      missingVars.forEach(varName => console.error(`  - ${varName}`));
      return;
    }

    // Use service account or OAuth2 credentials
    const auth = new OAuth2Client({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      redirectUri: process.env.GOOGLE_REDIRECT_URI
    });

    // Set refresh token if available
    if (process.env.GOOGLE_REFRESH_TOKEN) {
      auth.setCredentials({
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN
      });
    }

    calendar = google.calendar({ version: 'v3', auth });
    console.log('✅ Google Calendar API initialized');
    console.log(`📅 Using calendar ID: ${process.env.GOOGLE_CALENDAR_ID || 'connect@relai.world'}`);
  } catch (error) {
    console.error('❌ Failed to initialize Google Calendar API:', error);
  }
};

// Initialize calendar on module load
initializeCalendar();

/**
 * GET /api/calendar/availability?date=YYYY-MM-DD
 * Check availability for a specific date
 */
router.get('/availability', async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'Date parameter is required' });
    }

    let bookedSlots: string[] = [];

    if (calendar) {
      try {
        // Set time range for the selected date in IST timezone
        const startOfDay = new Date(`${date}T00:00:00+05:30`);
        const endOfDay = new Date(`${date}T23:59:59+05:30`);

        // Fetch events from connect@relai.world calendar
        const response = await calendar.events.list({
          calendarId: process.env.GOOGLE_CALENDAR_ID || 'connect@relai.world',
          timeMin: startOfDay.toISOString(),
          timeMax: endOfDay.toISOString(),
          singleEvents: true,
          orderBy: 'startTime',
        });

        const events = response.data.items || [];
        
        // Extract booked time slots considering full event duration
        events.forEach((event: any) => {
          if (event.start?.dateTime && event.end?.dateTime) {
            const startTime = new Date(event.start.dateTime);
            const endTime = new Date(event.end.dateTime);
            
            // Generate all 30-minute slots within the event duration
            const currentSlot = new Date(startTime);
            
            while (currentSlot < endTime) {
              const istTime = currentSlot.toLocaleTimeString('en-IN', { 
                timeZone: 'Asia/Kolkata', 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit' 
              });
              bookedSlots.push(istTime);
              
              // Move to next 30-minute slot
              currentSlot.setMinutes(currentSlot.getMinutes() + 30);
            }
          }
        });

        console.log(`📅 Found ${events.length} existing appointments for ${date}`);
      } catch (calendarError) {
        console.error('Error fetching calendar events:', calendarError);
        // Continue with empty booked slots if calendar API fails
      }
    } else {
      console.warn('⚠️ Calendar API not initialized, returning empty booked slots');
      // Return empty array when calendar API is not available
      bookedSlots = [];
    }

    const response: any = {
      date,
      bookedSlots,
      totalSlots: bookedSlots.length
    };

    // Add debug info when calendar is not initialized
    if (!calendar) {
      response.debug = {
        calendarInitialized: false,
        message: 'Calendar API not initialized - check environment variables'
      };
    }

    res.json(response);
  } catch (error) {
    console.error('Error checking calendar availability:', error);
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

/**
 * POST /api/calendar/create-event
 * Create a new calendar event
 */
router.post('/create-event', async (req, res) => {
  try {
    const { title, start, end, attendeeEmail, attendeeName, description } = req.body;

    if (!title || !start || !end || !attendeeEmail) {
      return res.status(400).json({ 
        error: 'Missing required fields: title, start, end, attendeeEmail' 
      });
    }

    let eventId = null;

    if (calendar) {
      try {
        const event = {
          summary: title,
          description: description || `Property consultation with ${attendeeName}`,
          start: {
            dateTime: start,
            timeZone: 'Asia/Kolkata',
          },
          end: {
            dateTime: end,
            timeZone: 'Asia/Kolkata',
          },
          attendees: [
            { email: attendeeEmail, displayName: attendeeName },
            { email: 'connect@relai.world' }
          ],
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'email', minutes: 24 * 60 }, // 24 hours before
              { method: 'email', minutes: 60 },      // 1 hour before
            ],
          },
        };

        const response = await calendar.events.insert({
          calendarId: process.env.GOOGLE_CALENDAR_ID || 'connect@relai.world',
          resource: event,
          sendUpdates: 'all', // Send email notifications
        });

        eventId = response.data.id;
        console.log(`✅ Calendar event created: ${eventId}`);
      } catch (calendarError) {
        console.error('Error creating calendar event:', calendarError);
        // Continue without calendar sync if API fails
      }
    }

    // Return success even if calendar API fails (appointment data is still captured)
    res.json({ 
      success: true, 
      eventId,
      message: eventId ? 'Event created successfully' : 'Appointment scheduled (calendar sync pending)'
    });
  } catch (error) {
    console.error('Error creating calendar event:', error);
    res.status(500).json({ error: 'Failed to create calendar event' });
  }
});

export default router;
