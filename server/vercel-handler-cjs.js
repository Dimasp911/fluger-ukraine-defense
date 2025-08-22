const express = require("express");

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
app.use((err, _req, res, _next) => {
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
      
      // Set environment flags
      process.env.VERCEL_DEPLOYMENT = 'true';
      process.env.NODE_ENV = 'production';
      
      // Simple routes for basic functionality
      app.post('/api/v1/auth/login', (req, res) => {
        console.log('[VERCEL] Login attempt:', req.body?.username);
        const { username, password } = req.body;
        
        // Simple admin check
        if (username === 'admin' && password === 'FlUgErUkR@ine2024!Defense') {
          res.json({
            success: true,
            user: { id: '1', username: 'admin', roles: ['admin'] },
            token: 'vercel-token-placeholder'
          });
        } else {
          res.status(401).json({
            success: false,
            message: 'Invalid credentials'
          });
        }
      });
      
      app.get('/api/v1/auth/me', (req, res) => {
        res.json({
          user: { id: '1', username: 'admin', roles: ['admin'] }
        });
      });
      
      app.get('/api/v1/regions', (req, res) => {
        res.json([
          { id: '1', name: 'Київська область', threatLevel: 'medium' },
          { id: '2', name: 'Харківська область', threatLevel: 'high' }
        ]);
      });
      
      serverInitialized = true;
      console.log('[VERCEL] Server initialized successfully');
    } catch (error) {
      console.error('[VERCEL] Failed to initialize server:', error);
      throw error;
    }
  }
}

// Vercel handler function
async function handler(req, res) {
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

// CommonJS exports
module.exports = handler;
module.exports.handler = handler;
module.exports.default = handler;