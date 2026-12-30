import { jsonb, pgTable, real, serial, text, timestamp } from "drizzle-orm/pg-core";

/** A produced episode: script cues (subtitles, lip-sync text, timing) */
export const episodes = pgTable("episodes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  language: text("language").notNull().default("bn"),
  durationSec: real("duration_sec").notNull(),
  format: text("format").notNull().default("2160x3840 · 9:16 · 60fps"),
  script: jsonb("script").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Cached TTS voice clips (base64 mp3) so each Bangla line is synthesised once */
export const ttsCache = pgTable("tts_cache", {
  key: text("key").primaryKey(),
  mime: text("mime").notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
