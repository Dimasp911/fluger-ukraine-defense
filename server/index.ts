import express, { type Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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
    // FIRST: Register API routes (must come before static file serving and catch-all)
    const server = await registerRoutes(app);

    // SECOND: Set up static file serving
    try {
      console.log('🔧 Configuring static file serving...');
      
      // Custom static serving since serveStatic expects different path
      const distPath = path.resolve(import.meta.dirname, "..", "dist", "public");
      
      if (fs.existsSync(distPath)) {
        console.log(`✅ Found build directory: ${distPath}`);
        app.use(express.static(distPath));
        console.log('✅ Static files serving configured');
      } else {
        console.warn(`⚠️  Build directory not found: ${distPath}`);
        throw new Error('Build directory not found');
      }
    } catch (staticError) {
      const errorMessage = staticError instanceof Error ? staticError.message : String(staticError);
      console.warn('⚠️  Static serving failed:', errorMessage);
    }

    // THIRD: Add error handling middleware
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      console.error('Express error handler:', err);
      res.status(status).json({ message });
    });

    // LAST: Catch-all route for SPA (must be last!)
    app.get('*', (req, res) => {
      // Skip API routes - they should already be handled
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ message: 'API endpoint not found' });
      }
      
      const distPath = path.resolve(import.meta.dirname, "..", "dist", "public");
      const indexPath = path.resolve(distPath, "index.html");
      
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.send(`
          <html>
            <head><title>Fluger Ukraine Defense</title></head>
            <body>
              <h1>🇺🇦 Fluger Ukraine Defense System</h1>
              <p>Frontend temporarily unavailable. Server is running.</p>
              <p>API is available at: <a href="/api/health">/api/health</a></p>
            </body>
          </html>
        `);
      }
    });

    // ALWAYS serve the app on the port specified in the environment variable PORT
    // Other ports are firewalled. Default to 5000 if not specified.
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = parseInt(process.env.PORT || '5000', 10);
    const host = process.env.REPLIT_DEV_DOMAIN ? '0.0.0.0' : '0.0.0.0';
    
    const httpServer = server.listen(port, host, () => {
      log(`serving on port ${port}`);
      console.log(`🌐 Server URL: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
      console.log('🚀 Server is ready to accept connections');
      
      // Force the server to stay alive in Replit
      if (process.env.REPLIT_DEPLOYMENT) {
        console.log('🔗 Replit deployment mode detected');
      }
      
      // Initialize the alerts service AFTER server is running
      setTimeout(async () => {
        try {
          // Only start real alerts monitoring in development, not in Vercel
          if (!process.env.VERCEL_DEPLOYMENT) {
            const { realAlertsService } = await import('./services/real-alerts');
            realAlertsService.startMonitoring();
            log('🚨 Alert monitoring system initialized');
          } else {
            log('🚨 Alert monitoring system skipped (Vercel environment)');
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          log('⚠️  Alert monitoring failed to initialize:', errorMessage);
        }
      }, 2000);
    });

    // Keep server alive with heartbeat
    setInterval(() => {
      // Silent heartbeat to keep process alive
    }, 30000);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
})().catch(error => {
  console.error('Unhandled promise rejection during server startup:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});
