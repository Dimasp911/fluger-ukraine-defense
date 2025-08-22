import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, json, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export enum ThreatLevel {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high',
  CRITICAL = 'critical'
}

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  roles: json("roles").$type<string[]>().notNull().default([]),
  permissions: json("permissions").$type<string[]>().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  token: text("token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const securityLogs = pgTable("security_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  details: text("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  success: boolean("success").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const regions = pgTable("regions", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").notNull(),
  threatLevel: text("threat_level").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  alerts: integer("alerts").notNull().default(0),
  lastUpdate: timestamp("last_update").notNull().defaultNow(),
});

export const aiAnalyses = pgTable("ai_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(),
  content: text("content").notNull(),
  result: text("result").notNull(),
  confidence: real("confidence").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  regionId: varchar("region_id").references(() => regions.id),
});

export const telegramChannels = pgTable("telegram_channels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  url: text("url").notNull(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastSync: timestamp("last_sync").notNull().defaultNow(),
  messageCount: integer("message_count").notNull().default(0),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  lastLogin: true,
}).extend({
  password: z.string()
    .min(12, "Пароль повинен містити мінімум 12 символів")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      "Пароль повинен містити мінімум одну малу літеру, одну велику, одну цифру та один спеціальний символ"),
  username: z.string()
    .min(4, "Ім'я користувача повинно містити мінімум 4 символи")
    .max(32, "Ім'я користувача не може перевищувати 32 символи")
    .regex(/^[a-zA-Z0-9_-]+$/, "Ім'я користувача може містити тільки літери, цифри, дефіс і підкреслення"),
  email: z.string().email("Невірний формат електронної пошти"),
});

export const loginSchema = z.object({
  username: z.string()
    .min(1, "Ім'я користувача обов'язкове")
    .max(32, "Ім'я користувача занадто довге"),
  password: z.string()
    .min(1, "Пароль обов'язковий")
    .max(128, "Пароль занадто довгий"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type Session = typeof sessions.$inferSelect;
export type SecurityLog = typeof securityLogs.$inferSelect;
export type RegionData = typeof regions.$inferSelect;
export type AIAnalysis = typeof aiAnalyses.$inferSelect;
export type TelegramChannel = typeof telegramChannels.$inferSelect;

// User info for JWT
export type UserInfo = {
  user_id: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
};

// API Response types
export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user_info: UserInfo;
};
