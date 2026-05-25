import dns from 'dns';
// Force IPv6 lookup first to resolve address resolution issue with db.ssjxbhukenmaujanimci.supabase.co
dns.setDefaultResultOrder('ipv6first');

import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

// Fix for __dirname in ES modules with fallback
let __dirname: string;
try {
  const __filename = fileURLToPath(import.meta.url);
  __dirname = path.dirname(__filename);
} catch (error) {
  __dirname = process.cwd();
}

// Try to load .env file with multiple fallback locations
const possibleEnvPaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../.env'),
  path.resolve(__dirname, '.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
  path.resolve(process.cwd(), '../../.env')
];

let envLoaded = false;
for (const envPath of possibleEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    console.log('✅ Loaded env:', envPath);
    envLoaded = true;
    break;
  }
}

if (!envLoaded) {
  dotenv.config();
}

import cors from 'cors';
import { exec } from 'child_process';
import { promisify } from 'util';
import type { CorsOptionsDelegate, CorsRequest } from 'cors';

import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import zohoRoutes from "./routes/zoho-routes";
import zohoTokenRoutes from "./routes/zoho-token-routes";
import seoRoutes from "./routes/seo-routes";

const execAsync = promisify(exec);
import {
  createRateLimit,
  validateUserAgent,
  analyzeRequestPattern,
  addRandomDelay,
  validateRequest,
  honeypot
} from "./antiScraping";

/**
 * Kill any processes using the specified port
 */
async function killProcessOnPort(port: number): Promise<boolean> {
  const maxKillAttempts = 3;
  
  for (let attempt = 1; attempt <= maxKillAttempts; attempt++) {
    try {
      // Use lsof to find processes on the port
      // Works on macOS and Linux
      const { stdout } = await execAsync(`lsof -ti:${port} 2>/dev/null || true`);
      const pids = stdout.trim().split('\n').filter(pid => pid.trim() !== '' && pid !== 'true');
      
      if (pids.length === 0) {
        // Double-check by waiting a bit and checking again
        await new Promise(resolve => setTimeout(resolve, 500));
        try {
          const { stdout: verifyStdout } = await execAsync(`lsof -ti:${port} 2>/dev/null || true`);
          const verifyPids = verifyStdout.trim().split('\n').filter(pid => pid.trim() !== '' && pid !== 'true');
          if (verifyPids.length === 0) {
            console.log(`✅ Port ${port} is now free`);
            return true;
          }
        } catch {
          console.log(`✅ Port ${port} is now free`);
          return true;
        }
      }
      
      // Filter out current process and parent process to avoid killing ourselves
      const currentPid = process.pid.toString();
      const parentPid = process.ppid?.toString();
      const filteredPids = pids.filter(pid => pid !== currentPid && pid !== parentPid);
      
      if (filteredPids.length === 0 && pids.length > 0) {
        console.warn(`⚠️ Only found current/parent process on port ${port}, trying alternative approach...`);
        // If only our own process is using the port, we need to close the server properly
        return false;
      }
      
      if (attempt === 1) {
        console.log(`🔪 Found processes on port ${port}: ${filteredPids.join(', ')}`);
        if (pids.length !== filteredPids.length) {
          console.log(`   (Skipping current/parent process: ${pids.filter(pid => pid === currentPid || pid === parentPid).join(', ')})`);
        }
      }
      
      // Kill each process more aggressively (only filtered PIDs)
      const killPromises = filteredPids.map(async (pid) => {
        try {
          // Try SIGTERM first (graceful)
          await execAsync(`kill -15 ${pid} 2>/dev/null || true`);
          await new Promise(resolve => setTimeout(resolve, 500));
          // Then SIGKILL (forceful)
          await execAsync(`kill -9 ${pid} 2>/dev/null || true`);
          console.log(`✅ Killed process ${pid}`);
        } catch (error: any) {
          // Process might have already terminated, that's okay
          if (!error.message.includes('No such process') && !error.message.includes('No such file')) {
            // Try one more time with kill -9
            try {
              await execAsync(`kill -9 ${pid} 2>/dev/null || true`);
            } catch {
              // Ignore final errors
            }
          }
        }
      });
      
      await Promise.all(killPromises);
      
      // Wait longer for processes to fully terminate
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Verify port is free
      try {
        const { stdout: checkStdout } = await execAsync(`lsof -ti:${port} 2>/dev/null || true`);
        const remainingPids = checkStdout.trim().split('\n').filter(pid => pid.trim() !== '' && pid !== 'true');
        if (remainingPids.length === 0) {
          console.log(`✅ Port ${port} is now free`);
          return true;
        } else {
          if (attempt < maxKillAttempts) {
            console.log(`⚠️ Port ${port} still in use, retrying kill (${attempt + 1}/${maxKillAttempts})...`);
          }
        }
      } catch {
        // If lsof fails, assume port is free
        console.log(`✅ Port ${port} appears to be free`);
        return true;
      }
    } catch (error: any) {
      // If lsof returns no results (exit code 1), port is free
      if (error.code === 1 || error.message.includes('No such process')) {
        return true;
      }
      // On Windows, lsof won't work, but that's okay
      if (attempt === 1) {
        console.warn(`⚠️ Could not check/kill processes on port ${port}: ${error.message}`);
      }
    }
  }
  
  console.warn(`⚠️ Port ${port} may still be in use after ${maxKillAttempts} kill attempts`);
  return false;
}

const app = express();

// CORS middleware to allow cross-origin requests for Replit and development
app.use(cors({
  origin: true, // Allow all origins for Replit environment
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Cache-Control'],
  optionsSuccessStatus: 200
}));

// Additional CORS headers for all responses
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Cache-Control');
  res.header('Access-Control-Allow-Credentials', 'true');

  // Security Headers (Migrated from vercel.json for Render deployment)
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.header('X-Frame-Options', 'SAMEORIGIN');
  res.header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com https://*.clarity.ms https://*.google-analytics.com https://*.connect.facebook.net https://connect.facebook.net https://*.google.com https://*.googleadservices.com https://*.doubleclick.net https://*.recaptcha.net https://*.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://*.supabase.co https://*.googleapis.com https://*.gstatic.com https://*.googleusercontent.com https://*.google.com https://*.google.co.in https://*.googleadservices.com https://*.doubleclick.net https://*.facebook.com https://*.google-analytics.com https://*.clarity.ms https://*.bing.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.googleapis.com https://*.gstatic.com https://*.n8n.cloud https://*.googletagmanager.com https://*.clarity.ms https://*.visualstudio.com https://*.google-analytics.com https://*.analytics.google.com https://*.zoho.in https://*.zoho.com https://*.google.com https://*.googleadservices.com https://*.doubleclick.net https://*.facebook.com https://*.run.app https://*.amazonaws.com https://*.on.aws https://*.recaptcha.net; frame-src 'self' https://*.googletagmanager.com https://*.youtube.com https://*.google.com https://*.doubleclick.net https://*.recaptcha.net; object-src 'none'; base-uri 'self'; form-action 'self' https://*.zoho.in https://*.zoho.com; upgrade-insecure-requests;");

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }

  next();
});

// Redirect www.relai.world to relai.world
app.use((req, res, next) => {
  const host = req.get('host');
  if (host && host.startsWith('www.')) {
    const newHost = host.slice(4); // Remove 'www.'
    const protocol = req.get('x-forwarded-proto') || req.protocol || 'https';
    const redirectUrl = `${protocol}://${newHost}${req.originalUrl}`;
    return res.redirect(301, redirectUrl);
  }
  next();
});

// Anti-scraping middleware (apply before other middleware) - gentle protection
// Temporarily disabled for Replit environment testing
// app.use(validateUserAgent); // Only blocks obvious scraping tools
app.use(createRateLimit(15 * 60 * 1000, 10000)); // 10000 requests per 15 minutes (very permissive for Replit)

// Increase body size limits for blog content with images
app.use(express.json({
  limit: '100mb',
  verify: (req: any, res, buf) => {
    // Log request size for debugging
    const size = buf.length;
    if (size > 10 * 1024 * 1024) { // Log if > 10MB
      console.log(`📊 Large request received: ${(size / (1024 * 1024)).toFixed(2)}MB to ${req.url}`);
    }
  }
}));
app.use(express.urlencoded({
  extended: false,
  limit: '100mb',
  verify: (req: any, res, buf) => {
    // Log request size for debugging
    const size = buf.length;
    if (size > 10 * 1024 * 1024) { // Log if > 10MB
      console.log(`📊 Large URL-encoded request received: ${(size / (1024 * 1024)).toFixed(2)}MB to ${req.url}`);
    }
  }
}));

// Handle body size limit errors
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err.type === 'entity.too.large') {
    console.error('❌ Request entity too large:', {
      url: req.url,
      method: req.method,
      contentLength: req.headers['content-length'],
      limit: err.limit
    });

    return res.status(413).json({
      message: 'Request entity too large',
      maxSize: '100MB',
      receivedSize: req.headers['content-length'],
      details: 'The content you\'re trying to upload exceeds the server limit. Consider reducing image sizes or content length.'
    });
  }
  next(err);
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // MongoDB initialization removed - using Supabase instead
    // console.log('🔄 Initializing MongoDB connection...');
    // await initializeDatabase();
    // console.log('✅ MongoDB connected successfully!');
    console.log('✅ Using Supabase database (unified_data_DataType_Raghu table)');

    // Add SEO routes BEFORE other routes to ensure they're not caught by Vite
    app.use('/', seoRoutes);

    const server = await registerRoutes(app);

    // Add Zoho routes
    app.use('/api/zoho', zohoRoutes);
    app.use('/api/zoho-tokens', zohoTokenRoutes);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ message });
      throw err;
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes

    // Force development mode for ALL Replit environments to ensure proper routing
    // UNLESS explicitly set to production with FORCE_PRODUCTION flag
    const isReplit = process.env.REPLIT_DB_URL || process.env.REPL_ID || process.env.REPL_SLUG ||
      process.env.REPLIT_ENVIRONMENT || process.env.REPL_OWNER;
    const forceProduction = process.env.FORCE_PRODUCTION === 'true';
    const forceDevMode = isReplit && !forceProduction; // Force dev mode for Replit unless production is forced
    const isDevelopment = process.env.NODE_ENV === "development" || (forceDevMode && !forceProduction);

    if (isDevelopment) {
      console.log("🚀 Running in Vite development mode");
      await setupVite(app, server);
    } else {
      console.log("🚀 Running in production mode with static files");
      serveStatic(app);
    }

    // Use port from environment or default to 5000
    // Listen on both ports for external routing compatibility
    const port = parseInt(process.env.PORT || '5000', 10);
    
    // Handle port conflicts by trying multiple times
    let retryCount = 0;
    const maxRetries = 3;
    let isStarting = false;
    
    const startServer = async () => {
      // Prevent concurrent start attempts
      if (isStarting || server.listening) {
        if (server.listening) {
          console.log(`✅ Server is already running on port ${port}`);
        }
        return;
      }
      
      // Close server if it's already listening (from previous failed attempt)
      if (server.listening) {
        try {
          await new Promise<void>((resolve, reject) => {
            server.close((err) => {
              if (err) reject(err);
              else resolve();
            });
          });
          // Wait a bit for the port to be fully released
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
          // Ignore errors when closing
        }
      }
      
      isStarting = true;
      
      try {
        await new Promise<void>((resolve, reject) => {
          let resolved = false;
          
          const listenCallback = () => {
            if (resolved) return;
            resolved = true;
            isStarting = false;
            console.log(`🚀 Server is running on port ${port}`);
            console.log("📊 Database: Supabase PostgreSQL (unified_data_DataType_Raghu)");
            console.log("🌐 Environment:", app.get("env"));
            console.log("🔗 External URL: Available for deployment");
            console.log("🛠️  Deployment mode:", forceDevMode ? "Replit (forced development)" : "Standard");
            console.log("🔧 Environment detected:", process.env.REPLIT_ENVIRONMENT || "development");
            console.log("🔧 Port routing fix applied for external deployment");
            resolve();
          };
          
          const errorHandler = async (err: any) => {
            if (resolved) return;
            
            // Remove listeners to prevent multiple calls
            server.removeListener('listening', listenCallback);
            server.removeListener('error', errorHandler);
            
            isStarting = false;
            
            if (err.code === 'EADDRINUSE' && retryCount < maxRetries) {
              console.log(`⚠️ Port ${port} is busy, retrying in 2 seconds... (${retryCount + 1}/${maxRetries})`);
              retryCount++;
              
              // Close the server before retrying
              try {
                if (server.listening) {
                  await new Promise<void>((resolve) => {
                    server.close(() => resolve());
                  });
                }
              } catch (closeError) {
                // Ignore close errors
              }
              
              setTimeout(() => {
                startServer();
              }, 2000);
            } else if (err.code === 'EADDRINUSE') {
              console.error(`❌ Port ${port} is already in use after ${maxRetries} attempts`);
              console.log(`🔪 Attempting to kill processes on port ${port}...`);
              
              // Close server first
              try {
                if (server.listening) {
                  await new Promise<void>((resolve) => {
                    server.close(() => resolve());
                  });
                }
              } catch (closeError) {
                // Ignore close errors
              }
              
              // Wait a bit before killing processes
              await new Promise(resolve => setTimeout(resolve, 500));
              
              // Try to kill processes on the port
              const killed = await killProcessOnPort(port);
              
              if (killed) {
                console.log(`✅ Port ${port} freed, retrying server start...`);
                retryCount = 0; // Reset retry count
                
                // Wait a bit longer to ensure port is fully free
                setTimeout(() => {
                  startServer();
                }, 2000);
              } else {
                console.error(`❌ Could not free port ${port}. Please manually kill the process using it.`);
                console.error(`   You can run: lsof -ti:${port} | xargs kill -9`);
                reject(new Error(`Port ${port} is in use and could not be freed`));
              }
            } else {
              console.error('❌ Server error:', err);
              reject(err);
            }
          };
          
          server.once('listening', listenCallback);
          server.once('error', errorHandler);
          
          try {
            server.listen(port, "0.0.0.0");
          } catch (listenError: any) {
            isStarting = false;
            if (listenError.code === 'EADDRINUSE') {
              // Handle synchronously if listen throws immediately
              errorHandler(listenError);
            } else {
              reject(listenError);
            }
          }
        });
      } catch (error) {
        isStarting = false;
        console.error('❌ Failed to start server:', error);
        process.exit(1);
      }
    };

    startServer();

    // Graceful shutdown (MongoDB connection removed - Supabase handles its own connections)
    process.on('SIGINT', async () => {
      console.log('\n🔄 Shutting down server gracefully...');
      // await closeDatabase(); // MongoDB - no longer needed
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\n🔄 Shutting down server gracefully...');
      // await closeDatabase(); // MongoDB - no longer needed
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
})();

