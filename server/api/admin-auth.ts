import { Router } from "express";
import { supabase } from "../supabase";
import bcrypt from "bcrypt";
import crypto from "crypto";

export const adminAuthRouter = Router();

// Helper to sign tokens
const SECRET_KEY = process.env.SESSION_SECRET || 'relai-admin-secret-key-change-in-prod';

export function signToken(payload: any): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(data)
    .digest('base64');
  return `${data}.${signature}`;
}

export function verifyToken(token: string): any {
  try {
    const [data, signature] = token.split('.');
    if (!data || !signature) return null;

    const expectedSignature = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(data)
      .digest('base64');

    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(Buffer.from(data, 'base64').toString());

    // Check expiry
    if (new Date(payload.expiresAt) < new Date()) return null;

    return payload;
  } catch (err) {
    return null;
  }
}

// Admin login
adminAuthRouter.post('/login', async (req, res) => {
  try {
    console.log('Admin login request received:', { body: req.body });
    const { username, password } = req.body;

    console.log('Extracted credentials:', { username, password: password ? '***' : 'undefined' });

    if (!username || !password) {
      console.log('Missing username or password');
      return res.status(401).json({ message: 'Username and password are required' });
    }

    // Find admin user in Supabase
    console.log('Looking for admin user:', username);
    const { data: admin, error } = await supabase
      .from('blogadmins')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !admin) {
      console.log('Admin user not found in Supabase or error occurred:', error);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    console.log('Found admin user:', { id: admin.id, username: admin.username });

    // Check password
    console.log('Comparing password with hash');
    const isValid = await bcrypt.compare(password, admin.password);
    console.log('Password comparison result:', isValid);

    if (!isValid) {
      console.log('Password validation failed');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create session (stateless)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const payload = {
      userId: admin.id,
      username: admin.username,
      expiresAt
    };

    const token = signToken(payload);

    console.log('Login successful for user:', admin.username);
    // Return token. User object expects id and username.
    res.json({ token, user: { id: admin.id, username: admin.username } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Middleware to check admin authentication
export const requireAuth = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.substring(7);

    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    req.userId = payload.userId;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ message: 'Authentication failed' });
  }
};

// Admin logout
adminAuthRouter.post('/logout', requireAuth, async (req, res) => {
  // Stateless logout is client-side only (discard token)
  res.json({ message: 'Logged out successfully' });
});