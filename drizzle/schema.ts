import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const receiptBatches = mysqlTable("receiptBatches", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sheetName: varchar("sheetName", { length: 255 }).notNull(),
  selectedColumn: varchar("selectedColumn", { length: 10 }).notNull(),
  totalImages: int("totalImages").notNull(),
  totalMappings: int("totalMappings").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ReceiptBatch = typeof receiptBatches.$inferSelect;
export type InsertReceiptBatch = typeof receiptBatches.$inferInsert;

export const receiptMappings = mysqlTable("receiptMappings", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  originalName: varchar("originalName", { length: 255 }).notNull(),
  newName: varchar("newName", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["success", "warning"]).default("success").notNull(),
  message: text("message"),
});

export type ReceiptMapping = typeof receiptMappings.$inferSelect;
export type InsertReceiptMapping = typeof receiptMappings.$inferInsert;
