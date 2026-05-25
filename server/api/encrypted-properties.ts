import { Request, Response } from 'express';
import * as crypto from 'crypto';
import { mongodbStorage } from '../mongodb-storage';

// Generate a unique encryption key for each session
const generateSessionKey = (ip: string, userAgent: string): string => {
  const timestamp = Date.now();
  const data = `${ip}-${userAgent}-${timestamp}-${Math.random()}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 32);
};

// Encrypt property data
const encryptData = (data: any, key: string): string => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
  
  let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return iv.toString('hex') + ':' + encrypted;
};

// Generate obfuscated property data with encryption
export async function getEncryptedPropertiesHandler(req: Request, res: Response) {
  try {
    // Validate request legitimacy
    const userAgent = req.headers['user-agent'] || '';
    const referer = req.headers['referer'] || '';
    const ip = req.ip || 'unknown';
    
    // Check if request comes from our domain
    if (!referer.includes(req.get('host') || '')) {
      return res.status(403).json({ error: 'Invalid request origin' });
    }
    
    // Generate session-specific encryption key
    const sessionKey = generateSessionKey(ip, userAgent);
    
    // Store key temporarily in session
    (req as any).session = (req as any).session || {};
    (req as any).session.dataKey = sessionKey;
    
    // Get properties with filters
    const filters = req.query;
    const properties = await mongodbStorage.getAllProperties(filters);
    
    // Transform and fragment data
    const fragmentedData = properties.map((prop: any) => ({
      _id: prop._id,
      // Split critical data into fragments
      p1: encryptData({ name: prop.ProjectName?.substring(0, 5) }, sessionKey),
      p2: encryptData({ name: prop.ProjectName?.substring(5) }, sessionKey),
      b1: encryptData({ builder: prop.BuilderName?.substring(0, 5) }, sessionKey),
      b2: encryptData({ builder: prop.BuilderName?.substring(5) }, sessionKey),
      loc: encryptData({ area: prop.AreaName }, sessionKey),
      pr: encryptData({ price: prop.PriceSheet }, sessionKey),
      // Add noise data
      noise: crypto.randomBytes(32).toString('hex'),
      ts: Date.now()
    }));
    
    // Return encrypted, fragmented data
    res.json({
      data: fragmentedData,
      key: crypto.randomBytes(16).toString('hex'), // Fake key to confuse scrapers
      checksum: crypto.createHash('md5').update(JSON.stringify(fragmentedData)).digest('hex')
    });
    
  } catch (error) {
    console.error('Error in encrypted properties handler:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Decode endpoint - requires valid session
export async function decodePropertyDataHandler(req: Request, res: Response) {
  try {
    const { fragments, propertyId } = req.body;
    const sessionKey = (req as any).session?.dataKey;
    
    if (!sessionKey) {
      return res.status(403).json({ error: 'Invalid session' });
    }
    
    // Decrypt fragments
    const decryptData = (encrypted: string): any => {
      try {
        const [ivHex, encryptedData] = encrypted.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(sessionKey, 'hex'), iv);
        
        let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        return JSON.parse(decrypted);
      } catch {
        return null;
      }
    };
    
    // Reconstruct property data
    const reconstructed = {
      projectName: (decryptData(fragments.p1)?.name || '') + (decryptData(fragments.p2)?.name || ''),
      builderName: (decryptData(fragments.b1)?.builder || '') + (decryptData(fragments.b2)?.builder || ''),
      location: decryptData(fragments.loc)?.area || '',
      price: decryptData(fragments.pr)?.price || 0
    };
    
    res.json(reconstructed);
    
  } catch (error) {
    console.error('Error decoding property data:', error);
    res.status(500).json({ error: 'Decoding failed' });
  }
}