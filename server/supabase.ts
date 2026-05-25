import dns from 'dns';
// Force IPv6 lookup first to resolve address resolution issue with db.ssjxbhukenmaujanimci.supabase.co
dns.setDefaultResultOrder('ipv6first');

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { localPostgrestHandler } from './supabase-local-proxy';
import { sql } from './db-sql';

// Load environment variables
dotenv.config();

// Get Supabase credentials from environment variables (check multiple possible names)
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase Configuration Error:');
  console.error('   Missing SUPABASE_URL or SUPABASE_ANON_KEY');
  console.error('   Please check your .env file.');
  throw new Error('Missing Supabase credentials.');
}

// Create and export Supabase client with custom fetch interceptor
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true
  },
  global: {
    fetch: localPostgrestHandler as any
  }
});

// Test the connection directly against the SQL database
sql`SELECT 1`
  .then(() => {
    console.log('✅ Successfully connected to Supabase PostgreSQL database via Local Proxy');
  })
  .catch((error) => {
    console.error('❌ Failed to connect to Supabase PostgreSQL database:', error.message);
  });