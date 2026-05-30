import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { localPostgrestHandler } from './supabase-local-proxy';
import { sql } from './db-sql';

// Load environment variables
dotenv.config();

// Use environment variables for Supabase connection with fallback to hardcoded values
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://ihraowxbduhlichzszgk.supabase.co';

// Prefer SUPABASE_SERVICE_ROLE_KEY for backend access (bypasses RLS)
// Fallback to SUPABASE_KEY if service role key not provided
// Final fallback to hardcoded key (legacy)
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzaGxnbmR0ZmdjZXRzZXJqZm93Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzkwOTkzNiwiZXhwIjoyMDYzNDg1OTM2fQ.JgQPgcUhWcIP5NQfXDBGAJbiiJ4ulbhkNhQ5b6t-lG8';

// Check if we're using anon key (which would be blocked by RLS)
if (process.env.SUPABASE_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  try {
    const keyParts = process.env.SUPABASE_KEY.split('.');
    if (keyParts.length >= 2) {
      const payload = JSON.parse(Buffer.from(keyParts[1], 'base64').toString());
      if (payload.role === 'anon') {
        console.warn('⚠️  WARNING: Using ANON key instead of SERVICE_ROLE key!');
        console.warn('   ANON keys are subject to RLS policies and may return 0 rows.');
        console.warn('   For backend API access, use SUPABASE_SERVICE_ROLE_KEY instead.');
        console.warn('   Get it from: Supabase Dashboard → Settings → API → service_role key');
      }
    }
  } catch (e) {
    // Ignore parsing errors
  }
}

// Validate Supabase credentials
if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials. Please check your environment variables.');
  console.error('Expected: SUPABASE_URL and SUPABASE_KEY');
}

// Create and export Supabase client with consistent configuration
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  },
  // global: { fetch: localPostgrestHandler as any } // Disabled to use direct Supabase API

});

// Test connection function
export async function testSupabaseConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    await sql`SELECT 1`;
    console.log('✅ Supabase PostgreSQL connection successful via Local Proxy');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.message || 'Unknown connection error';
    console.error('❌ Supabase PostgreSQL connection failed:', errorMessage);
    
    return { 
      success: false, 
      error: `Connection failed: ${errorMessage}` 
    };
  }
}

// Helper function to handle database errors consistently
export function handleDatabaseError(error: any): { status: number; error: string; details: string; suggestion?: string } {
  console.error('Database error:', error);
  
  if (error.code === 'ENOTFOUND' || error.message?.includes('getaddrinfo ENOTFOUND')) {
    return {
      status: 503,
      error: 'Database connection failed',
      details: 'Unable to resolve database hostname. Please check your Supabase URL.',
      suggestion: 'Verify your SUPABASE_URL environment variable is correct and the Supabase project is active.'
    };
  }
  
  if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
    return {
      status: 401,
      error: 'Authentication failed',
      details: 'Invalid or expired Supabase credentials.',
      suggestion: 'Check your SUPABASE_KEY environment variable.'
    };
  }
  
  if (error.message?.includes('404') || error.message?.includes('Not Found')) {
    return {
      status: 404,
      error: 'Resource not found',
      details: error.message
    };
  }
  
  return {
    status: 500,
    error: 'Database operation failed',
    details: error.message || 'Unknown database error'
  };
}

// Export configuration for debugging
export const supabaseConfig = {
  url: supabaseUrl,
  key: supabaseKey ? `${supabaseKey.substring(0, 20)}...` : 'NOT_SET',
  hasCredentials: !!(supabaseUrl && supabaseKey)
}; 