import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";

// Create Express app for serverless environment
const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

// Serverless-optimized logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      console.log(`[VERCEL] ${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

// Global error handler for Vercel
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  console.error('[VERCEL] Express error handler:', err);
  res.status(status).json({ 
    error: message,
    timestamp: new Date().toISOString(),
    environment: 'vercel'
  });
});

let serverInitialized = false;

async function initializeServer() {
  if (!serverInitialized) {
    try {
      console.log('[VERCEL] Initializing server...');
      
      // Set environment flag to prevent problematic services
      process.env.VERCEL_DEPLOYMENT = 'true';
      process.env.NODE_ENV = 'production';
      
      await registerRoutes(app);
      
      serverInitialized = true;
      console.log('[VERCEL] Server initialized successfully');
    } catch (error) {
      console.error('[VERCEL] Failed to initialize server:', error);
      throw error;
    }
  }
}

// Vercel handler function
export async function handler(req: any, res: any) {
  try {
    console.log(`[VERCEL] Handling ${req.method} ${req.url}`);
    
    await initializeServer();
    
    // Handle the request with Express
    app(req, res);
  } catch (error) {
    console.error('[VERCEL] Handler error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString()
    });
  }
}

// CommonJS compatibility for Vercel
module.exports = { handler };
module.exports.handler = handler;
module.exports.default = handler;

export default handler;