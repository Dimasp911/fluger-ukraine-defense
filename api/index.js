// Vercel serverless function entry point
const path = require('path');
const fs = require('fs');

module.exports = async function(req, res) {
  try {
    // Add CORS headers for all requests
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 
      'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization');
    
    // Handle preflight OPTIONS request
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    // Check if vercel-handler exists
    const handlerPath = path.join(process.cwd(), 'dist', 'vercel-handler.js');
    if (!fs.existsSync(handlerPath)) {
      console.error('❌ vercel-handler.js not found at:', handlerPath);
      res.status(500).json({ 
        error: 'Server handler not found',
        message: 'The application handler is missing. Build may have failed.'
      });
      return;
    }

    // Load the handler
    const vercelHandler = require('../dist/vercel-handler.js');
    const handler = vercelHandler.handler || vercelHandler.default || vercelHandler;
    
    if (typeof handler === 'function') {
      console.log('✅ Calling vercel handler for:', req.method, req.url);
      return await handler(req, res);
    } else {
      console.error('❌ Invalid handler type:', typeof handler);
      res.status(500).json({ 
        error: 'Invalid handler',
        message: 'The server handler is not a valid function.'
      });
    }
  } catch (error) {
    console.error('❌ API Handler Error:', error);
    console.error('Stack trace:', error.stack);
    
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Internal Server Error',
        message: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }
};