// types only — DB/ড্রিজল অংশ বাদ (রেন্ডারারের জন্য দরকার নেই)
export interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  hairShadow: string;
  coat: string;
  coatShadow: string;
  shirt: string;
  shirtShadow: string;
  pants: string;
  outline: string;
  accent: string;
}

export type ExpressionState =
  | "normal"
  | "happy"
  | "angry"
  | "sad"
  | "shocked"
  | "thinking";

export type GestureType =
  | "idle"
  | "explaining"
  | "warning"
  | "shocking_reveal"
  | "lying_hiding"
  | "anger"
  | "sadness"
  | "greed_excitement"
  | "thinking"
  | "joking"
  | "fear"
  | "throwing_heart"
  | "choked";

export type EyelineTarget =
  | "mirror"
  | "hearts"
  | "brazier"
  | "camera"
  | "away"
  | "down";

export type VisemeCode = "REST" | "AA" | "OO" | "EE" | "SMALL" | "CLOSED";

export interface StoryBeat {
  id: string;
  startSec: number;
  endSec: number;
  expression: ExpressionState;
  gesture: GestureType;
  eyeline: EyelineTarget;
  bodyAction: "idle" | "step_to_brazier" | "lean_in" | "recoil" | "bound_chair" | "clutch_throat";
  mirrorAction?: "still" | "head_turn_180" | "creepy_grin" | "green_glow_hands";
  cameraAction?: "still" | "slow_push_in" | "gentle_pan" | "jitter_cut";
  spokenText?: string;
  isWhisper?: boolean;
  sfxCue?: string;
  audioMuteSec?: number;
}

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  genre: text("genre").notNull().default("Horror Thriller / Puzzle"),
  language: text("language").notNull().default("Bangla"),
  aspectRatio: text("aspect_ratio").notNull().default("9:16"),
  fps: integer("fps").notNull().default(24),
  durationSec: integer("duration_sec").notNull().default(45),
  scriptRaw: text("script_raw").notNull(),
  workflowStep: integer("workflow_step").notNull().default(1),
  sheetApproved: boolean("sheet_approved").notNull().default(false),
  testApproved: boolean("test_approved").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role").notNull(),
  colorPalette: jsonb("color_palette").$type<CharacterPalette>().notNull(),
  designNotes: text("design_notes").notNull(),
  isLocked: boolean("is_locked").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scenes = pgTable("scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull(),
  title: text("title").notNull(),
  startSec: real("start_sec").notNull(),
  endSec: real("end_sec").notNull(),
  backgroundType: text("background_type").notNull(),
  lightingMood: text("lighting_mood").notNull(),
  sfxLabel: text("sfx_label").notNull(),
  voText: text("vo_text").notNull(),
  subtitleKeywords: jsonb("subtitle_keywords").$type<string[]>().notNull(),
  screenText: text("screen_text"),
  beats: jsonb("beats").$type<StoryBeat[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const episodeVotes = pgTable("episode_votes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  choice: text("choice").notNull(), // "BLACK" | "RED"
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
