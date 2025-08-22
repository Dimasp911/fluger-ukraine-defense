# Fluger Ukraine Defense System

## Overview

Fluger is a comprehensive real-time monitoring and analysis system designed for Ukraine's airspace defense. The application combines AI-powered threat analysis, geolocation services, real-time WebSocket communications, and Telegram integration to provide situational awareness and threat assessment capabilities. The system features an interactive dashboard with mapping capabilities, user authentication, and multi-source data aggregation for defense monitoring purposes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite for development and build tooling
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theming supporting Ukraine flag colors (blue and yellow)
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for client-side routing with protected routes
- **Authentication**: JWT-based authentication with refresh tokens stored in localStorage

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ESM modules
- **Authentication**: JWT tokens with bcrypt password hashing and session management
- **Rate Limiting**: Built-in authentication rate limiting with IP-based blocking
- **Storage**: In-memory storage implementation with interface for future database integration
- **Caching**: In-memory cache service with automatic cleanup

### Real-Time Communication
- **WebSocket**: Native WebSocket implementation for real-time threat updates and system notifications
- **Connection Management**: Automatic reconnection logic with token-based authentication

### AI Services
- **Analysis Types**: Threat detection, sentiment analysis, region analysis, text classification, and summarization
- **Implementation**: Custom AI service with keyword-based analysis and confidence scoring
- **Processing**: Support for multiple analysis types with performance metrics tracking

### Geolocation Services
- **Regional Data**: Ukraine region mapping with threat level tracking
- **Threat Simulation**: Real-time drone and missile threat simulation with predictive path analysis
- **City Integration**: Major Ukrainian cities with population and administrative data

### Deployment Architecture
- **Development**: Local development with Vite dev server and Express backend
- **Production**: Vercel deployment with serverless functions
- **Build System**: Custom Vercel build script with separate frontend/backend compilation

## External Dependencies

### Database
- **ORM**: Drizzle ORM configured for PostgreSQL with Neon Database serverless integration
- **Migrations**: Drizzle Kit for schema management and migrations
- **Connection**: Connection pooling with WebSocket constructor for serverless environments

### Authentication & Security
- **Password Hashing**: bcrypt for secure password storage
- **JWT**: JSON Web Tokens for stateless authentication with configurable expiration
- **Security Headers**: CORS configuration and trusted host middleware

### AI & Analysis
- **Anthropic SDK**: Integration ready for advanced AI analysis capabilities
- **Memoization**: Caching for expensive AI operations

### External APIs
- **Telegram Integration**: Bot API integration for channel monitoring and alerts
- **Alert Services**: Integration points for Ukrainian alert systems (alerts.in.ua, ukrainealarm.com)
- **Emergency Channels**: Official Telegram channels for emergency notifications

### Development Tools
- **Build Tools**: Vite, esbuild, and custom build scripts for different deployment targets
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Development Experience**: Hot module replacement, error overlays, and development logging

### Infrastructure
- **Deployment**: Vercel with serverless functions and static hosting
- **Environment**: Environment-specific configurations for development and production
- **Monitoring**: Structured logging and error handling with request tracking