import dns from 'dns';
// Force IPv6 lookup first to resolve address resolution issue with db.ssjxbhukenmaujanimci.supabase.co
dns.setDefaultResultOrder('ipv6first');

import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config();

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  throw new Error('DATABASE_URL is missing in environment variables');
}

export const sql = postgres(dbUrl, {
  ssl: { rejectUnauthorized: false },
  // Max connections in the pool
  max: 10,
  // Idle timeout in seconds
  idle_timeout: 20,
  // Connect timeout in seconds
  connect_timeout: 10,
});


