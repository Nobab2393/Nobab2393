export interface CharacterPalette {
  skin: string; skinShadow: string; hair: string; hairShadow: string;
  jacket: string; jacketShadow: string; shirt: string; shirtShadow: string;
  pants: string; pantsShadow: string; eyeIris: string; outline: string; accent: string;
}
export interface CharacterProportions {
  hairStyle: "spiky_genius" | "sleek_bob" | "tousled" | "slick_back";
  hasGlasses: boolean; build: "slim" | "average" | "athletic";
  accessory: "none" | "watch" | "scarf" | "earpiece";
}
export interface SfxEvent {
  id: string; timeSec: number;
  type: "door_slam" | "alarm" | "acid_bubble" | "clock_tick" | "beep" | "gear_grind" | "floor_crack" | "heartbeat" | "violin_screech" | "mechanical_voice" | "chime";
  label: string; muteBgmDurationSec?: number;
}
export type FaceState = "normal" | "happy" | "angry" | "sad" | "shocked" | "thinking" | "fear";
export type EyeState = "normal" | "half" | "wide" | "narrow" | "tremble";
export type BrowState = "neutral" | "raised" | "furrowed" | "one_up" | "worried";
export type Eyeline = "camera" | "left" | "right" | "down_away" | "up_think";
export type GestureType =
  | "idle_breathe" | "explaining_palms" | "warning_finger" | "shock_freeze_drop"
  | "lying_neck_rub" | "anger_fist" | "sadness_heart" | "excitement_lean"
  | "thinking_chin" | "joking_thumbs" | "fear_defensive" | "reach_button" | "hanging_slip";
export interface StoryBeat {
  id: string; startSec: number; endSec: number;
  speaker: "VO" | "CHARACTER" | "MECHANICAL" | "SILENCE";
  characterName: string; emotion: FaceState; eyeState: EyeState; browState: BrowState;
  eyeline: Eyeline; gesture: GestureType; gesturePeakSec: number;
  subtitleText: string; highlightWords: string[]; spokenText: string;
  bodyAction: "idle" | "step_right" | "step_left" | "lean_in" | "recoil" | "hang_edge";
  extraBlinkAtSec?: number;
}
