import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  real,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  hairShadow: string;
  jacket: string;
  jacketShadow: string;
  shirt: string;
  shirtShadow: string;
  pants: string;
  pantsShadow: string;
  eyeIris: string;
  outline: string;
  accent: string;
}

export interface CharacterProportions {
  hairStyle: "spiky_genius" | "sleek_bob" | "tousled" | "slick_back";
  hasGlasses: boolean;
  build: "slim" | "average" | "athletic";
  accessory: "none" | "watch" | "scarf" | "earpiece";
}

export interface SfxEvent {
  id: string;
  timeSec: number; // absolute time in episode seconds
  type:
    | "door_slam"
    | "alarm"
    | "acid_bubble"
    | "clock_tick"
    | "beep"
    | "gear_grind"
    | "floor_crack"
    | "heartbeat"
    | "violin_screech"
    | "mechanical_voice"
    | "chime";
  label: string;
  muteBgmDurationSec?: number;
}

export type FaceState =
  | "normal"
  | "happy"
  | "angry"
  | "sad"
  | "shocked"
  | "thinking"
  | "fear";

export type EyeState = "normal" | "half" | "wide" | "narrow" | "tremble";
export type BrowState = "neutral" | "raised" | "furrowed" | "one_up" | "worried";
export type Eyeline = "camera" | "left" | "right" | "down_away" | "up_think";

export type GestureType =
  | "idle_breathe"
  | "explaining_palms"
  | "warning_finger"
  | "shock_freeze_drop"
  | "lying_neck_rub"
  | "anger_fist"
  | "sadness_heart"
  | "excitement_lean"
  | "thinking_chin"
  | "joking_thumbs"
  | "fear_defensive"
  | "reach_button"
  | "hanging_slip";

export interface StoryBeat {
  id: string;
  startSec: number;
  endSec: number;
  speaker: "VO" | "CHARACTER" | "MECHANICAL" | "SILENCE";
  characterName: string;
  emotion: FaceState;
  eyeState: EyeState;
  browState: BrowState;
  eyeline: Eyeline;
  gesture: GestureType;
  gesturePeakSec: number; // exact timestamp when gesture hits its story word
  subtitleText: string;
  highlightWords: string[]; // highlighted in yellow in bold bottom subtitles
  spokenText: string;
  bodyAction: "idle" | "step_right" | "step_left" | "lean_in" | "recoil" | "hang_edge";
  extraBlinkAtSec?: number;
}

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  category: text("category").notNull().default("Thriller / Complex Puzzle"),
  language: text("language").notNull().default("Bangla"),
  durationSec: integer("duration_sec").notNull().default(45),
  fps: integer("fps").notNull().default(24),
  aspectRatio: text("aspect_ratio").notNull().default("9:16"),
  rawScript: text("raw_script").notNull(),
  viralHookText: text("viral_hook_text")
    .notNull()
    .default("৯৯% মানুষ প্রথমবারেই মারা যাবে!"),
  endScreenText: text("end_screen_text")
    .notNull()
    .default("WHAT IS THE REAL ANSWER? [SMILE] OR [BLOOD]? (PART 2 COMING!)"),
  step1Approved: boolean("step1_approved").notNull().default(false),
  step2Approved: boolean("step2_approved").notNull().default(false),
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
  description: text("description").notNull(),
  paletteJson: jsonb("palette_json").$type<CharacterPalette>().notNull(),
  proportionsJson: jsonb("proportions_json")
    .$type<CharacterProportions>()
    .notNull(),
  approved: boolean("approved").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scenes = pgTable("scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  sceneIndex: integer("scene_index").notNull(),
  title: text("title").notNull(),
  startSec: real("start_sec").notNull(),
  endSec: real("end_sec").notNull(),
  settingKey: text("setting_key").notNull(),
  moodColor: text("mood_color").notNull(),
  cameraMode: text("camera_mode").notNull().default("still"),
  visualPrompt: text("visual_prompt").notNull(),
  sfxEventsJson: jsonb("sfx_events_json").$type<SfxEvent[]>().notNull(),
  beatsJson: jsonb("beats_json").$type<StoryBeat[]>().notNull(),
});

export const audienceVotes = pgTable("audience_votes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  choice: text("choice").notNull(),
  commenterName: text("commenter_name").notNull(),
  commentText: text("comment_text").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
