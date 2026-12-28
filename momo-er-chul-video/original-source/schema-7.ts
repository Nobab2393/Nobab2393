import { pgTable, serial, text, integer, real, jsonb, timestamp } from "drizzle-orm/pg-core";

export const episodes = pgTable("episodes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  language: text("language").notNull().default("bn"),
  durationSec: real("duration_sec").notNull(),
  width: integer("width").notNull().default(2160),
  height: integer("height").notNull().default(3840),
  fps: integer("fps").notNull().default(60),
  lines: jsonb("lines").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const renders = pgTable("renders", {
  id: serial("id").primaryKey(),
  episodeSlug: text("episode_slug").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  fps: integer("fps").notNull(),
  voice: text("voice").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
