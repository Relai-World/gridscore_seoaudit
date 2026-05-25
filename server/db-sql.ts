import dns from 'dns';
// Force IPv4 lookup first for compatibility with Render environment (IPv6 not supported outbound)
dns.setDefaultResultOrder('ipv4first');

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


