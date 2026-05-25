import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import { nanoid } from "nanoid";
import { resolvePath } from './utils/path-utils';
import { injectMetaTags } from './utils/seo-injector';

const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export async function setupVite(app: Express, server: Server) {
  // Only setup Vite in development mode
  if (process.env.NODE_ENV === "production") {
    console.log("🚀 Production mode: Skipping Vite dev server setup");
    return;
  }

  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  // Handle case where viteConfig is a function or promise (as typically returned by defineConfig)
  const resolvedConfig = typeof viteConfig === 'function'
    ? await viteConfig({ command: 'serve', mode: 'development' })
    : viteConfig;

  const vite = await createViteServer({
    ...resolvedConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);

  // Add static file serving for property images in development
  const publicPath = resolvePath(import.meta.url, "..", "public");
  app.use(express.static(publicPath));

  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = resolvePath(
        import.meta.url,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      // No cache-busting needed in dev — Vite handles HMR

      const page = await vite.transformIndexHtml(url, template);
      const { html: injectedPage, status } = await injectMetaTags(page, url);
      res.status(status).set({ "Content-Type": "text/html" }).end(injectedPage);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath = resolvePath(import.meta.url, "..", "dist", "public");

  if (!fs.existsSync(distPath)) {
    console.warn(`⚠️ Build directory not found: ${distPath}`);
    console.warn("⚠️ This is expected if you're deploying frontend separately");
    console.warn("⚠️ Make sure to build the client first or deploy frontend separately");

    // In production, if no build exists, serve a simple message
    app.use("*", (_req, res) => {
      res.status(404).json({
        message: "Frontend not built. Please build the client first or deploy frontend separately.",
        error: "BUILD_NOT_FOUND"
      });
    });
    return;
  }

  console.log(`✅ Serving static files from: ${distPath}`);
  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", async (req, res, next) => {
    if (req.method !== 'GET') return next();
    
    // If it looks like a request for a static file (has an extension), return 404
    // instead of returning index.html (which causes MIME type errors)
    if (req.originalUrl.split('?')[0].match(/\.[a-zA-Z0-9]+$/)) {
      return res.status(404).send('Not found');
    }

    try {
      const template = await fs.promises.readFile(path.resolve(distPath, "index.html"), "utf-8");
      const { html: injectedPage, status } = await injectMetaTags(template, req.originalUrl);
      res.status(status).set({ "Content-Type": "text/html" }).end(injectedPage);
    } catch (e) {
      console.error('Error serving static index.html:', e);
      res.sendFile(path.resolve(distPath, "index.html"));
    }
  });
}
