export type FaceEmotion =
  | "normal"
  | "happy"
  | "angry"
  | "sad"
  | "shocked"
  | "thinking";

export type EyeState =
  | "open"
  | "half_closed"
  | "wide"
  | "narrow"
  | "closed"
  | "corpse_snap_open";

export type EyelineDirection =
  | "camera"
  | "left"
  | "right"
  | "up"
  | "down"
  | "away_nervous";

export type GestureType =
  | "idle_breathe"
  | "press_alarm"
  | "pry_door"
  | "explain_open_palms"
  | "warning_finger"
  | "shock_freeze_drop"
  | "lying_neck_rub"
  | "anger_fist_jab"
  | "sad_hand_heart"
  | "greed_rub_hands"
  | "thinking_chin"
  | "joking_thumbs_up"
  | "fear_defensive"
  | "hold_flashlight_up"
  | "frozen_terror";

export type MouthMode =
  | "silent_rest"
  | "silent_pressed"
  | "silent_lip_bite"
  | "silent_gasp"
  | "talk_serious"
  | "talk_scared_tremble"
  | "talk_shout"
  | "talk_smile";

export type CameraMove =
  | "still"
  | "slow_push_in"
  | "gentle_pan"
  | "extreme_closeup"
  | "smash_loop";

export type SceneMood =
  | "cold_morgue"
  | "red_alarm"
  | "blackout_flashlight"
  | "terror_closeup"
  | "void_shadow";

export type SfxCue =
  | "cable_screech_beep"
  | "alarm_groan"
  | "heartbeat_breath"
  | "power_cut_hum"
  | "blood_drip_drone"
  | "silence_pin_drop"
  | "binaural_whisper"
  | "smash_loop_sting"
  | "none";

export interface CelCharacterDesignSpec {
  skin: string;
  skinShadow: string;
  hair: string;
  hairShadow: string;
  coat: string;
  coatShadow: string;
  shirt: string;
  shirtShadow: string;
  trousers: string;
  trousersShadow: string;
  outline: string;
  eyeIris: string;
  badgeAccent: string;
  hairStyle: "messy_doctor" | "sleek_parted" | "bob_cut";
  hasStethoscope: boolean;
  hasIdBadge: boolean;
  hasGlasses: boolean;
  bodyBuild: "lean" | "broad";
}

export interface FaceStateSpec {
  emotion: FaceEmotion;
  label: string;
  labelBn: string;
  eyeState: EyeState;
  browAngle: number; // degrees (-18 angry to +18 worried/sad)
  browHeight: number; // -6 to +10
  mouthShape: "neutral" | "smile" | "frown" | "grit" | "wide_o" | "pursed";
  pupilScale: number;
  sweatDrop?: boolean;
  shadowIntensity: number; // 1 = standard hard cel shadow
}

export interface StoryBeat {
  id: string;
  startTime: number;
  endTime: number;
  emotion: FaceEmotion;
  eyeState: EyeState;
  eyeline: EyelineDirection;
  extraBlinkAt?: number; // seconds relative to project
  gesture: GestureType;
  gesturePeakTime: number; // when gesture lands on key word
  bodyPose: "center" | "step_left_panel" | "step_door" | "recoil_back" | "turn_back";
  mouthMode: MouthMode;
  voSpeaker: "Narrator" | "Sayan" | "Whisper" | "None";
  voText: string;
  subtitle: string;
  subtitleKeywords: string[]; // highlighted in yellow
  onScreenText?: string;
  onScreenStyle?: "hook_red_yellow" | "clue_white_red" | "headphone_cyan" | "end_card";
  sfxCue: SfxCue;
  isSilence?: boolean;
  isWhisperBinaural?: boolean;
  visualNotes: string;
}

export interface SceneBackgroundConfig {
  elevatorLightsOn: boolean;
  redEmergencyFlash: boolean;
  flashlightCone: boolean;
  timerDisplay: string;
  weightDisplayKg: number;
  personCount: number;
  bloodFloorSpots: boolean;
  mirrorHandprint: boolean;
  mirrorWriting?: string;
  bloodDropForehead: boolean;
  hatchOpen: boolean;
  danglingIdCard: boolean;
  corpseVisibleInHatch: boolean;
  corpseEyesOpen: boolean;
  shadowBehindCharacter: boolean;
  endCardOverlay: boolean;
}

export interface SceneRecord {
  id?: number;
  orderIndex: number;
  code: string;
  title: string;
  startTime: number;
  endTime: number;
  mood: SceneMood;
  cameraMove: CameraMove;
  backgroundConfig: SceneBackgroundConfig;
  beats: StoryBeat[];
}

export interface CharacterRecord {
  id?: number;
  name: string;
  role: string;
  description: string;
  designSpec: CelCharacterDesignSpec;
  faceStates: Record<FaceEmotion, FaceStateSpec>;
  locked: boolean;
}

export interface ProjectBundle {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  language: string;
  aspectRatio: string;
  fps: number;
  durationSec: number;
  rawScript: string;
  workflowStep: number;
  actingTestApproved: boolean;
  actingTestApprovedAt: string | null;
  createdAt: string;
  characters: CharacterRecord[];
  scenes: SceneRecord[];
}
