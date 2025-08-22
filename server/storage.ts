import { type User, type InsertUser, type Session, type SecurityLog, type UserInfo, type RegionData, type AIAnalysis, type TelegramChannel } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserLastLogin(id: string): Promise<void>;
  
  // Sessions
  createSession(userId: string, token: string, refreshToken: string, expiresAt: Date, ipAddress?: string, userAgent?: string): Promise<Session>;
  getSessionByToken(token: string): Promise<Session | undefined>;
  getActiveSessionsByUserId(userId: string): Promise<Session[]>;
  deactivateSession(sessionId: string): Promise<void>;
  deactivateAllUserSessions(userId: string): Promise<void>;
  
  // Security Logs
  createSecurityLog(userId: string | null, action: string, details: string, ipAddress: string, userAgent: string, success: boolean): Promise<SecurityLog>;
  getSecurityLogs(limit?: number): Promise<SecurityLog[]>;
  
  // Auth helpers
  verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;
  
  // Regions
  getRegions(): Promise<RegionData[]>;
  updateRegionStatus(regionId: string, status: string, threatLevel: string): Promise<void>;
  
  // AI Analysis
  getAnalyses(): Promise<AIAnalysis[]>;
  createAnalysis(data: Partial<AIAnalysis>): Promise<AIAnalysis>;
  
  // Telegram Channels
  getChannels(): Promise<TelegramChannel[]>;
  addChannel(url: string, name: string): Promise<TelegramChannel>;
  removeChannel(channelId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private sessions: Map<string, Session> = new Map();
  private securityLogs: SecurityLog[] = [];
  private regions: RegionData[] = [];
  private analyses: AIAnalysis[] = [];
  private channels: TelegramChannel[] = [];

  constructor() {
    // Create default admin user
    this.initializeDefaultUser();
    // Initialize demo data
    this.initializeDemoData();
  }

  private async initializeDefaultUser() {
    // SECURITY: Use a strong default password that meets new requirements
    const strongPassword = "FlUgErUkR@ine2024!Defense";
    const hashedPassword = await this.hashPassword(strongPassword);
    const adminUser: User = {
      id: randomUUID(),
      username: "admin",
      email: "admin@fluger.ua",
      password: hashedPassword,
      roles: ["admin", "operator"],
      permissions: ["read_dashboard", "write_dashboard", "manage_channels", "manage_threats", "view_analytics", "manage_users"],
      isActive: true,
      lastLogin: null,
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);
    
    console.log('🔐 SECURITY NOTICE: Default admin user created with strong password');
    console.log(`📧 Username: admin`);
    console.log(`🔑 Password: ${strongPassword}`);
    console.log('⚠️  IMPORTANT: Change the default password immediately after first login!');
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await this.hashPassword(insertUser.password);
    
    const user: User = {
      ...insertUser,
      id,
      password: hashedPassword,
      roles: Array.isArray(insertUser.roles) ? insertUser.roles as string[] : [],
      permissions: Array.isArray(insertUser.permissions) ? insertUser.permissions as string[] : [],
      isActive: insertUser.isActive ?? true,
      lastLogin: null,
      createdAt: new Date(),
    };
    
    this.users.set(id, user);
    return user;
  }

  async updateUserLastLogin(id: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.lastLogin = new Date();
      this.users.set(id, user);
    }
  }

  async createSession(userId: string, token: string, refreshToken: string, expiresAt: Date, ipAddress?: string, userAgent?: string): Promise<Session> {
    const session: Session = {
      id: randomUUID(),
      userId,
      token,
      refreshToken,
      expiresAt,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      isActive: true,
      createdAt: new Date(),
    };
    
    this.sessions.set(session.id, session);
    return session;
  }

  async getSessionByToken(token: string): Promise<Session | undefined> {
    return Array.from(this.sessions.values()).find(session => 
      session.token === token && session.isActive && session.expiresAt > new Date()
    );
  }

  async getActiveSessionsByUserId(userId: string): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(session => 
      session.userId === userId && session.isActive && session.expiresAt > new Date()
    );
  }

  async deactivateSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.isActive = false;
      this.sessions.set(sessionId, session);
    }
  }

  async deactivateAllUserSessions(userId: string): Promise<void> {
    for (const [id, session] of Array.from(this.sessions.entries())) {
      if (session.userId === userId && session.isActive) {
        session.isActive = false;
        this.sessions.set(id, session);
      }
    }
  }

  async createSecurityLog(userId: string | null, action: string, details: string, ipAddress: string, userAgent: string, success: boolean): Promise<SecurityLog> {
    const log: SecurityLog = {
      id: randomUUID(),
      userId,
      action,
      details,
      ipAddress,
      userAgent,
      success,
      timestamp: new Date(),
    };
    
    this.securityLogs.unshift(log); // Add to beginning
    
    // Keep only last 1000 logs
    if (this.securityLogs.length > 1000) {
      this.securityLogs = this.securityLogs.slice(0, 1000);
    }
    
    return log;
  }

  async getSecurityLogs(limit: number = 50): Promise<SecurityLog[]> {
    return this.securityLogs.slice(0, limit);
  }

  async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  async hashPassword(password: string): Promise<string> {
    // SECURITY: Use higher cost factor for better security
    return bcrypt.hash(password, 12);
  }

  private initializeDemoData() {
    // Initialize Ukrainian regions with current status
    this.regions = [
      { id: "kyiv", name: "Київська область", status: "active", threatLevel: "medium", lat: 50.4501, lng: 30.5234, alerts: 12, lastUpdate: new Date() },
      { id: "kharkiv", name: "Харківська область", status: "alert", threatLevel: "high", lat: 49.9935, lng: 36.2304, alerts: 45, lastUpdate: new Date() },
      { id: "dnipro", name: "Дніпропетровська область", status: "active", threatLevel: "medium", lat: 48.4647, lng: 35.0462, alerts: 8, lastUpdate: new Date() },
      { id: "odesa", name: "Одеська область", status: "active", threatLevel: "low", lat: 46.4825, lng: 30.7233, alerts: 3, lastUpdate: new Date() },
      { id: "lviv", name: "Львівська область", status: "safe", threatLevel: "low", lat: 49.8397, lng: 24.0297, alerts: 1, lastUpdate: new Date() },
      { id: "zaporizhzhia", name: "Запорізька область", status: "alert", threatLevel: "high", lat: 47.8388, lng: 35.1396, alerts: 32, lastUpdate: new Date() },
      { id: "donetsk", name: "Донецька область", status: "critical", threatLevel: "critical", lat: 48.0159, lng: 37.8028, alerts: 89, lastUpdate: new Date() },
      { id: "chernihiv", name: "Чернігівська область", status: "active", threatLevel: "medium", lat: 51.4982, lng: 31.2893, alerts: 15, lastUpdate: new Date() }
    ];

    // Initialize sample channels
    this.channels = [
      { id: randomUUID(), url: "https://t.me/ukraina24tv", name: "Україна 24", isActive: true, lastSync: new Date(), messageCount: 1234 },
      { id: randomUUID(), url: "https://t.me/pravda_gerashchenko", name: "Правда Герасько", isActive: true, lastSync: new Date(), messageCount: 567 },
      { id: randomUUID(), url: "https://t.me/suspilnekharkiv", name: "Суспільне Харків", isActive: true, lastSync: new Date(), messageCount: 890 }
    ];

    // Initialize sample analyses  
    this.analyses = [
      {
        id: randomUUID(),
        type: "threat_assessment",
        content: "Аналіз активності у Харківській області показує підвищену загрозу",
        result: "Рекомендується підвищити рівень готовності",
        confidence: 0.87,
        createdAt: new Date(),
        regionId: "kharkiv"
      },
      {
        id: randomUUID(),
        type: "pattern_analysis", 
        content: "Виявлено нові патерни атак у східних регіонах",
        result: "Потрібно посилити моніторинг Донецької та Запорізької областей",
        confidence: 0.92,
        createdAt: new Date(),
        regionId: "donetsk"
      }
    ];
  }

  async getRegions(): Promise<RegionData[]> {
    return this.regions;
  }

  async updateRegionStatus(regionId: string, status: string, threatLevel: string): Promise<void> {
    const region = this.regions.find(r => r.id === regionId);
    if (region) {
      region.status = status;
      region.threatLevel = threatLevel;
      region.lastUpdate = new Date();
    }
  }

  async getAnalyses(): Promise<AIAnalysis[]> {
    return this.analyses.slice().reverse(); // Most recent first
  }

  async createAnalysis(data: Partial<AIAnalysis>): Promise<AIAnalysis> {
    const analysis: AIAnalysis = {
      id: randomUUID(),
      type: data.type || "general",
      content: data.content || "",
      result: data.result || "",
      confidence: data.confidence || 0,
      createdAt: new Date(),
      regionId: data.regionId || null
    };
    this.analyses.push(analysis);
    return analysis;
  }

  async getChannels(): Promise<TelegramChannel[]> {
    return this.channels;
  }

  async addChannel(url: string, name: string): Promise<TelegramChannel> {
    const channel: TelegramChannel = {
      id: randomUUID(),
      url,
      name,
      isActive: true,
      lastSync: new Date(),
      messageCount: 0
    };
    this.channels.push(channel);
    return channel;
  }

  async removeChannel(channelId: string): Promise<void> {
    this.channels = this.channels.filter(c => c.id !== channelId);
  }
}

export const storage = new MemStorage();
