// Calendar service for availability checking and booking management
// Now uses Supabase Edge Function instead of Express backend
import { format } from 'date-fns';
import { callEdgeFunction, callEdgeFunctionGet } from '@/lib/edgeFunctionClient';

export interface TimeSlot {
  value: string;
  label: string;
  available: boolean;
}

export interface CalendarEvent {
  id?: string;
  title: string;
  start: Date;
  end: Date;
  attendeeEmail: string;
  attendeeName: string;
  description?: string;
}

class CalendarService {
  /**
   * Check availability for a specific date
   */
  async getAvailableTimeSlots(date: Date): Promise<TimeSlot[]> {
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const data = await callEdgeFunctionGet<{ bookedSlots: string[] }>('calendar', {
        action: 'availability',
        date: dateStr,
      });
      return this.generateTimeSlotsWithAvailability(data.bookedSlots || []);
    } catch (error) {
      console.error('Error fetching calendar availability:', error);
      return this.generateTimeSlotsWithAvailability([]);
    }
  }

  /**
   * Create a calendar event for the appointment
   */
  async createAppointment(event: CalendarEvent): Promise<{success: boolean, eventId?: string, error?: string}> {
    try {
      const data = await callEdgeFunction<{ success: boolean; eventId?: string }>('calendar', {
        action: 'create-event',
        title: event.title,
        start: event.start.toISOString(),
        end: event.end.toISOString(),
        attendeeEmail: event.attendeeEmail,
        attendeeName: event.attendeeName,
        description: event.description || 'Property consultation appointment scheduled via Relai platform',
      });
      return { success: true, eventId: data.eventId };
    } catch (error) {
      console.error('Error creating calendar event:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Generate time slots with availability information
   */
  private generateTimeSlotsWithAvailability(bookedSlots: string[]): TimeSlot[] {
    const slots: TimeSlot[] = [];
    
    for (let hour = 9; hour <= 20; hour++) {
      const hourFormatted = hour % 12 === 0 ? 12 : hour % 12;
      const amPm = hour < 12 ? "AM" : "PM";
      const timeValue = `${hour.toString().padStart(2, '0')}:00`;
      
      slots.push({
        value: timeValue,
        label: `${hourFormatted}:00 ${amPm}`,
        available: !bookedSlots.includes(timeValue)
      });

      if (hour < 20) {
        const halfHourValue = `${hour.toString().padStart(2, '0')}:30`;
        slots.push({
          value: halfHourValue,
          label: `${hourFormatted}:30 ${amPm}`,
          available: !bookedSlots.includes(halfHourValue)
        });
      }
    }
    
    return slots;
  }

  /**
   * Parse time slot to create start and end times for calendar event
   */
  parseTimeSlotToDateTime(date: Date, timeSlot: string): {start: Date, end: Date} {
    const [hours, minutes] = timeSlot.split(':').map(Number);
    
    const start = new Date(date);
    start.setHours(hours, minutes, 0, 0);
    
    const end = new Date(start);
    end.setHours(start.getHours() + 1);
    
    return { start, end };
  }
}

export const calendarService = new CalendarService();
