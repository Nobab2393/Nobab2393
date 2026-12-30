import type {
  CelCharacterDesignSpec,
  CharacterRecord,
  FaceEmotion,
  FaceStateSpec,
  SceneRecord,
} from "./types";

export const DEFAULT_FACE_STATES: Record<FaceEmotion, FaceStateSpec> = {
  normal: {
    emotion: "normal",
    label: "Normal",
    labelBn: "স্বাভাবিক",
    eyeState: "open",
    browAngle: 0,
    browHeight: 0,
    mouthShape: "neutral",
    pupilScale: 1,
    sweatDrop: false,
    shadowIntensity: 1,
  },
  happy: {
    emotion: "happy",
    label: "Happy",
    labelBn: "হাসিখুশি",
    eyeState: "open",
    browAngle: 6,
    browHeight: 3,
    mouthShape: "smile",
    pupilScale: 1.05,
    sweatDrop: false,
    shadowIntensity: 0.9,
  },
  angry: {
    emotion: "angry",
    label: "Angry",
    labelBn: "রাগান্বিত",
    eyeState: "narrow",
    browAngle: -16,
    browHeight: -4,
    mouthShape: "grit",
    pupilScale: 0.85,
    sweatDrop: false,
    shadowIntensity: 1.15,
  },
  sad: {
    emotion: "sad",
    label: "Sad",
    labelBn: "দুঃখিত",
    eyeState: "half_closed",
    browAngle: 14,
    browHeight: 2,
    mouthShape: "frown",
    pupilScale: 0.95,
    sweatDrop: false,
    shadowIntensity: 1.1,
  },
  shocked: {
    emotion: "shocked",
    label: "Shocked",
    labelBn: "আতঙ্কিত / চমকে ওঠা",
    eyeState: "wide",
    browAngle: 12,
    browHeight: 8,
    mouthShape: "wide_o",
    pupilScale: 0.58,
    sweatDrop: true,
    shadowIntensity: 1.25,
  },
  thinking: {
    emotion: "thinking",
    label: "Thinking",
    labelBn: "চিন্তাশীল",
    eyeState: "half_closed",
    browAngle: -5,
    browHeight: 4,
    mouthShape: "pursed",
    pupilScale: 0.95,
    sweatDrop: false,
    shadowIntensity: 1,
  },
};

export const DR_SAYAN_DESIGN: CelCharacterDesignSpec = {
  skin: "#F2C8A4",
  skinShadow: "#CC946E",
  hair: "#1B202C",
  hairShadow: "#0D1017",
  coat: "#EEF2F7",
  coatShadow: "#B6C2D1",
  shirt: "#1D6E7A",
  shirtShadow: "#124750",
  trousers: "#232B38",
  trousersShadow: "#141922",
  outline: "#0A0D12",
  eyeIris: "#1E293B",
  badgeAccent: "#DC2626",
  hairStyle: "messy_doctor",
  hasStethoscope: true,
  hasIdBadge: true,
  hasGlasses: false,
  bodyBuild: "lean",
};

export const MORGUE_ELEVATOR_SCRIPT = `🎬 ভিডিও স্ক্রিপ্ট: "মর্গের লিফটে ৩ নম্বর যাত্রী" (Part 1 of 3)
দৈর্ঘ্য: ঠিক ৪৫ সেকেন্ড | ফরম্যাট: Vertical 9:16 (1080x1920, 24 fps)

[00:00 - 00:03] 🔥 HOOK + BUILDUP STARTS
Visual: ঢাকা মেডিকেল মর্গের পুরোনো লোহার লিফট। লাল ডিজিটাল ডিসপ্লেতে রিভার্স টাইমার: 00:45... 00:44...। মেঝেতে ছোপ ছোপ তাজা রক্ত।
On-Screen Text: "লিফটে সায়ান একা... তাহলে ওয়েট সেন্সর '৩ জন' দেখাচ্ছে কেন?! 🩸"
SFX: লিফটের তার ছেঁড়ার তীক্ষ্ণ ধাতব আর্তনাদ + ডেথ-কাউন্টডাউন বিপ।
VO (Narrator): রাত ২টায় ঢাকা মেডিকেলের মর্গের লিফটে আটকা পড়ল ডক্টর সায়ান... আর স্ক্রিনে শুরু হলো ৪৫ সেকেন্ডের এক মরণ-কাউন্টডাউন!

[00:03 - 00:15] ⏳ B = BUILDUP (Tension Rises)
[00:05s] সায়ান পাগলের মতো লাল অ্যালার্ম বোতাম চাপতেই স্পিকার থেকে মানুষের গোঙানির আওয়াজ এলো।
[00:08s] ডিসপ্লেতে ওজন লাফিয়ে বাড়ছে: ৬০ কেজি → ১২০ কেজি → ১৮০ কেজি!
[00:12s] সায়ান দরজার খাঁজে আঙুল ঢুকিয়ে খোলার চেষ্টা করে নখ ফাটিয়ে ফেলল—দরজা একটুও নড়ল না!
VO (Narrator): দরজা বাইরে থেকে লক করা, ভেন্ট দিয়ে ঠান্ডা ধোঁয়া ঢুকছে। আর প্রতি পাঁচ সেকেন্ডে লিফটের ওজন ৬০ কেজি করে বাড়ছে—যেন অদৃশ্য কেউ একজন একজন করে ভেতরে উঠছে!

[00:15 - 00:30] 🌀 O = OPEN LOOP (Escalation & Clue)
[00:18s] আচমকা লোডশেডিং। ফোনের ফ্ল্যাশ জ্বালাতেই পেছনের কাঁচের আয়নায় কালো ধোঁয়াটে হাতের ছাপ স্পষ্ট হয়।
[00:20s] On-Screen Text: "কিন্তু আসল সত্যিটা এখনো বাকি..."
[00:24s] সিলিং থেকে টপ করে এক ফোঁটা বরফ-ঠান্ডা রক্ত সায়ানের কপালে পড়ল।
VO (Narrator): আয়নার ধোঁয়ায় কেউ আঙুল দিয়ে লিখে গেছে—"লাশ কখনো তিন তলায় যায় না।" ঠিক তখনই সিলিংয়ের ফাঁক গলে সায়ানের মুখে এসে পড়ল জমাট বাঁধা রক্ত!

[00:30 - 00:40] 🧩 R = SLOWLY REVEAL (The Twisted Truth)
[00:29s] সিলিংয়ের এমার্জেন্সি হ্যাচ একটু ফাঁক হয়ে নিচে ঝুলছে একটি রক্তমাখা আইডি কার্ড—ডক্টর সায়ানের নিজের হাসপাতাল ব্যাজ!
[00:33s] সায়ান কাঁপা হাতে ফোনের আলো ওপরে তুলল।
[00:34s] [ঠিক ১ সেকেন্ড পিনপতন নিস্তব্ধতা]
[00:35s] হ্যাচের ভেতর আটকে থাকা লাশটার চোখ হুট করে খুলে গেল! লাশটা আর কারও নয়—স্বয়ং সায়ানের নিজের গলাকাটা দেহ!
VO (Narrator): হ্যাচের ভেতর উপুড় হয়ে আটকে আছে স্বয়ং সায়ানেরই গলাকাটা নিথর দেহ!

[00:40 - 00:45] 🎧 E = BEST ENDING (Voice Ending Device)
On-Screen Text (41s): "headphone দিয়ে শেষটা শোনো 🎧"
Binaural Whisper (42s - 43s): "উপরে না... তোর পেছনে তাকা..."
VO (Narrator - 43s): লাশ যদি উপরে থাকে, তবে আয়নার পেছনের ছায়াটা কার? কমেন্টে তোমার থিওরি লেখো!
END CARD [43s - 45s]: "PART 2 TOMORROW — আগামীকাল রাত ৮টায় | Part 2 দেখতে এখনই Follow করে রাখো!"`;

export const MORGUE_CHARACTERS: CharacterRecord[] = [
  {
    name: "ডক্টর সায়ান (Dr. Sayan)",
    role: "Protagonist · Dhaka Medical Morgue Intern",
    description:
      "২৬ বছর বয়সী তরুণ ফরেনসিক ইন্টার্ন। সাদা অ্যাপ্রোন, টিল রঙের স্ক্রাব শার্ট, গলায় স্টেথোস্কোপ এবং বুকে রক্তমাখা হাসপাতাল আইডি ব্যাজ।",
    designSpec: DR_SAYAN_DESIGN,
    faceStates: DEFAULT_FACE_STATES,
    locked: true,
  },
];

export const MORGUE_SCENES: SceneRecord[] = [
  {
    orderIndex: 1,
    code: "HOOK",
    title: "🔥 Hook + Buildup Starts — মর্গের লিফটে আটকা",
    startTime: 0,
    endTime: 3,
    mood: "red_alarm",
    cameraMove: "still",
    backgroundConfig: {
      elevatorLightsOn: true,
      redEmergencyFlash: true,
      flashlightCone: false,
      timerDisplay: "00:45",
      weightDisplayKg: 60,
      personCount: 3,
      bloodFloorSpots: true,
      mirrorHandprint: false,
      bloodDropForehead: false,
      hatchOpen: false,
      danglingIdCard: false,
      corpseVisibleInHatch: false,
      corpseEyesOpen: false,
      shadowBehindCharacter: false,
      endCardOverlay: false,
    },
    beats: [
      {
        id: "beat-hook-1",
        startTime: 0,
        endTime: 3,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "right",
        extraBlinkAt: 1.6,
        gesture: "shock_freeze_drop",
        gesturePeakTime: 0.8,
        bodyPose: "center",
        mouthMode: "silent_gasp",
        voSpeaker: "Narrator",
        voText:
          "রাত ২টায় ঢাকা মেডিকেলের মর্গের লিফটে আটকা পড়ল ডক্টর সায়ান... আর স্ক্রিনে শুরু হলো ৪৫ সেকেন্ডের এক মরণ-কাউন্টডাউন!",
        subtitle:
          "রাত ২টায় ঢাকা মেডিকেলের মর্গের লিফটে আটকা পড়ল ডক্টর সায়ান... শুরু হলো ৪৫ সেকেন্ডের মরণ-কাউন্টডাউন!",
        subtitleKeywords: ["মর্গের লিফটে", "ডক্টর সায়ান", "মরণ-কাউন্টডাউন"],
        onScreenText:
          "লিফটে সায়ান একা... তাহলে ওয়েট সেন্সর '৩ জন' দেখাচ্ছে কেন?! 🩸",
        onScreenStyle: "hook_red_yellow",
        sfxCue: "cable_screech_beep",
        visualNotes:
          "Old iron morgue elevator, 00:45 reverse red timer, fresh blood spots, Sayan freezes seeing 3 PERSONS.",
      },
    ],
  },
  {
    orderIndex: 2,
    code: "BUILDUP",
    title: "⏳ Tension Rises — অ্যালার্ম, ওজন ৬০→১৮০ কেজি, বন্ধ দরজা",
    startTime: 3,
    endTime: 15,
    mood: "red_alarm",
    cameraMove: "gentle_pan",
    backgroundConfig: {
      elevatorLightsOn: true,
      redEmergencyFlash: true,
      flashlightCone: false,
      timerDisplay: "00:42",
      weightDisplayKg: 120,
      personCount: 3,
      bloodFloorSpots: true,
      mirrorHandprint: false,
      bloodDropForehead: false,
      hatchOpen: false,
      danglingIdCard: false,
      corpseVisibleInHatch: false,
      corpseEyesOpen: false,
      shadowBehindCharacter: false,
      endCardOverlay: false,
    },
    beats: [
      {
        id: "beat-buildup-1",
        startTime: 3,
        endTime: 7.5,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "left",
        extraBlinkAt: 5.1,
        gesture: "press_alarm",
        gesturePeakTime: 5.0,
        bodyPose: "step_left_panel",
        mouthMode: "talk_scared_tremble",
        voSpeaker: "Narrator",
        voText:
          "দরজা বাইরে থেকে লক করা, ভেন্ট দিয়ে ঠান্ডা ধোঁয়া ঢুকছে। সায়ান পাগলের মতো লাল অ্যালার্ম বোতাম চাপতেই স্পিকার থেকে এলো গোঙানির আওয়াজ!",
        subtitle:
          "দরজা বাইরে থেকে লক করা, স্পিকার থেকে এলো মানুষের গোঙানির আওয়াজ!",
        subtitleKeywords: ["লক করা", "গোঙানির আওয়াজ"],
        sfxCue: "alarm_groan",
        visualNotes:
          "Sayan takes 1 planted step left to slam red alarm button; speaker groans.",
      },
      {
        id: "beat-buildup-2",
        startTime: 7.5,
        endTime: 11.5,
        emotion: "thinking",
        eyeState: "wide",
        eyeline: "right",
        extraBlinkAt: 9.2,
        gesture: "fear_defensive",
        gesturePeakTime: 8.5,
        bodyPose: "center",
        mouthMode: "silent_pressed",
        voSpeaker: "Narrator",
        voText:
          "প্রতি পাঁচ সেকেন্ডে লিফটের ওজন ৬০ কেজি করে বাড়ছে—৬০ কেজি, ১২০ কেজি, ১৮০ কেজি! যেন অদৃশ্য কেউ একজন একজন করে ভেতরে উঠছে!",
        subtitle:
          "প্রতি ৫ সেকেন্ডে ওজন বাড়ছে: ৬০ → ১২০ → ১৮০ কেজি! অদৃশ্য কেউ ভেতরে উঠছে!",
        subtitleKeywords: ["৬০ → ১২০ → ১৮০ কেজি", "অদৃশ্য কেউ"],
        sfxCue: "heartbeat_breath",
        visualNotes:
          "Weight jumps 60 -> 120 -> 180 kg; Sayan shrinks slightly looking around at empty elevator corners.",
      },
      {
        id: "beat-buildup-3",
        startTime: 11.5,
        endTime: 15,
        emotion: "angry",
        eyeState: "narrow",
        eyeline: "camera",
        extraBlinkAt: 13.4,
        gesture: "pry_door",
        gesturePeakTime: 12.2,
        bodyPose: "step_door",
        mouthMode: "talk_shout",
        voSpeaker: "Sayan",
        voText: "কেউ আছেন?! দরজা খোলেন! দরজাটা একটুও নড়ছে না!",
        subtitle:
          "সায়ান দরজার খাঁজে আঙুল ঢুকিয়ে নখ ফাটিয়ে ফেলল—দরজা একটুও নড়ল না!",
        subtitleKeywords: ["নখ ফাটিয়ে", "দরজা একটুও নড়ল না"],
        sfxCue: "heartbeat_breath",
        visualNotes:
          "Hero fails: Sayan forces fingers into iron door seam, jaw gritted, heavy breathing.",
      },
    ],
  },
  {
    orderIndex: 3,
    code: "OPEN_LOOP",
    title: "🌀 Open Loop — লোডশেডিং, আয়নার লেখা ও রক্তের ফোঁটা",
    startTime: 15,
    endTime: 30,
    mood: "blackout_flashlight",
    cameraMove: "still",
    backgroundConfig: {
      elevatorLightsOn: false,
      redEmergencyFlash: false,
      flashlightCone: true,
      timerDisplay: "00:30",
      weightDisplayKg: 180,
      personCount: 3,
      bloodFloorSpots: true,
      mirrorHandprint: true,
      mirrorWriting: "লাশ কখনো তিন তলায় যায় না।",
      bloodDropForehead: true,
      hatchOpen: false,
      danglingIdCard: false,
      corpseVisibleInHatch: false,
      corpseEyesOpen: false,
      shadowBehindCharacter: false,
      endCardOverlay: false,
    },
    beats: [
      {
        id: "beat-open-1",
        startTime: 15,
        endTime: 22,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "away_nervous",
        extraBlinkAt: 18.0,
        gesture: "hold_flashlight_up",
        gesturePeakTime: 18.2,
        bodyPose: "center",
        mouthMode: "silent_lip_bite",
        voSpeaker: "Narrator",
        voText:
          "আচমকা লোডশেডিং। ফোনের ফ্ল্যাশ জ্বালাতেই পেছনের কাঁচের আয়নায় কালো ধোঁয়াটে হাতের ছাপ—কেউ লিখে গেছে: 'লাশ কখনো তিন তলায় যায় না।'",
        subtitle:
          "ফোনের ফ্ল্যাশে আয়নায় লেখা স্পষ্ট হলো—'লাশ কখনো তিন তলায় যায় না।'",
        subtitleKeywords: ["আয়নায় লেখা", "লাশ কখনো তিন তলায় যায় না"],
        onScreenText: "কিন্তু আসল সত্যিটা এখনো বাকি...",
        onScreenStyle: "clue_white_red",
        sfxCue: "power_cut_hum",
        visualNotes:
          "Sudden blackout at 15s; phone flashlight beam illuminates smoky handprint + mirror text.",
      },
      {
        id: "beat-open-2",
        startTime: 22,
        endTime: 30,
        emotion: "sad",
        eyeState: "half_closed",
        eyeline: "up",
        extraBlinkAt: 24.1,
        gesture: "fear_defensive",
        gesturePeakTime: 24.3,
        bodyPose: "recoil_back",
        mouthMode: "talk_scared_tremble",
        voSpeaker: "Narrator",
        voText:
          "ঠিক তখনই সিলিংয়ের ফাঁক গলে টপ করে এক ফোঁটা বরফ-ঠান্ডা জমাট বাঁধা রক্ত সায়ানের কপালে পড়ল!",
        subtitle:
          "সিলিং থেকে টপ করে এক ফোঁটা বরফ-ঠান্ডা রক্ত সায়ানের কপালে পড়ল!",
        subtitleKeywords: ["বরফ-ঠান্ডা রক্ত", "কপালে পড়ল"],
        sfxCue: "blood_drip_drone",
        visualNotes:
          "24s: Cold blood drop hits Sayan's forehead; Sayan blinks on impact and slowly looks upward.",
      },
    ],
  },
  {
    orderIndex: 4,
    code: "REVEAL",
    title: "🧩 Slowly Reveal — হ্যাচে সায়ানের নিজের গলাকাটা লাশ!",
    startTime: 30,
    endTime: 40,
    mood: "terror_closeup",
    cameraMove: "slow_push_in",
    backgroundConfig: {
      elevatorLightsOn: false,
      redEmergencyFlash: true,
      flashlightCone: true,
      timerDisplay: "00:15",
      weightDisplayKg: 180,
      personCount: 3,
      bloodFloorSpots: true,
      mirrorHandprint: true,
      mirrorWriting: "লাশ কখনো তিন তলায় যায় না।",
      bloodDropForehead: true,
      hatchOpen: true,
      danglingIdCard: true,
      corpseVisibleInHatch: true,
      corpseEyesOpen: true,
      shadowBehindCharacter: false,
      endCardOverlay: false,
    },
    beats: [
      {
        id: "beat-reveal-1",
        startTime: 30,
        endTime: 34,
        emotion: "thinking",
        eyeState: "wide",
        eyeline: "up",
        extraBlinkAt: 32.5,
        gesture: "hold_flashlight_up",
        gesturePeakTime: 33.0,
        bodyPose: "center",
        mouthMode: "silent_pressed",
        voSpeaker: "Narrator",
        voText:
          "সিলিংয়ের এমার্জেন্সি হ্যাচ ফাঁক হয়ে নিচে ঝুলছে রক্তমাখা আইডি কার্ড—ডক্টর সায়ানের নিজের ব্যাজ! কাঁপা হাতে আলো ওপরে তুলতেই...",
        subtitle:
          "হ্যাচ থেকে ঝুলছে সায়ানের নিজের রক্তমাখা ব্যাজ! কাঁপা হাতে আলো তুলল...",
        subtitleKeywords: ["রক্তমাখা ব্যাজ", "সায়ানের নিজের"],
        sfxCue: "blood_drip_drone",
        visualNotes:
          "Dangling bloodstained ID card; Sayan lifts trembling flashlight toward hatch.",
      },
      {
        id: "beat-reveal-silence",
        startTime: 34,
        endTime: 35,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "up",
        extraBlinkAt: 34.8,
        gesture: "shock_freeze_drop",
        gesturePeakTime: 34.2,
        bodyPose: "recoil_back",
        mouthMode: "silent_gasp",
        voSpeaker: "None",
        voText: "",
        subtitle: "[ পিনপতন নিস্তব্ধতা... ]",
        subtitleKeywords: ["পিনপতন নিস্তব্ধতা"],
        sfxCue: "silence_pin_drop",
        isSilence: true,
        visualNotes:
          "34s: Exactly 1 second complete silence before the corpse's eyes snap open.",
      },
      {
        id: "beat-reveal-2",
        startTime: 35,
        endTime: 40,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "up",
        extraBlinkAt: 36.2,
        gesture: "frozen_terror",
        gesturePeakTime: 35.4,
        bodyPose: "recoil_back",
        mouthMode: "silent_gasp",
        voSpeaker: "Narrator",
        voText:
          "হ্যাচের ভেতর আটকে থাকা লাশটার চোখ হুট করে খুলে গেল! হ্যাচের ভেতর উপুড় হয়ে আটকে আছে স্বয়ং সায়ানেরই গলাকাটা নিথর দেহ!",
        subtitle:
          "লাশটার চোখ খুলে গেল! ওটা আর কেউ নয়—স্বয়ং সায়ানেরই গলাকাটা নিথর দেহ!",
        subtitleKeywords: ["চোখ খুলে গেল", "সায়ানেরই গলাকাটা"],
        sfxCue: "cable_screech_beep",
        visualNotes:
          "35s: Corpse eyes snap open in ceiling hatch; extreme slow push-in on Sayan's horrified cel-shaded close-up.",
      },
    ],
  },
  {
    orderIndex: 5,
    code: "VOICE_ENDING",
    title: "🎧 Voice Ending — হেডফোন বাইনরাল ফিসফিসানি + লুপ",
    startTime: 40,
    endTime: 45,
    mood: "void_shadow",
    cameraMove: "smash_loop",
    backgroundConfig: {
      elevatorLightsOn: false,
      redEmergencyFlash: false,
      flashlightCone: false,
      timerDisplay: "00:01",
      weightDisplayKg: 180,
      personCount: 3,
      bloodFloorSpots: true,
      mirrorHandprint: true,
      mirrorWriting: "লাশ কখনো তিন তলায় যায় না।",
      bloodDropForehead: true,
      hatchOpen: true,
      danglingIdCard: true,
      corpseVisibleInHatch: true,
      corpseEyesOpen: true,
      shadowBehindCharacter: true,
      endCardOverlay: true,
    },
    beats: [
      {
        id: "beat-ending-1",
        startTime: 40,
        endTime: 41.8,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "camera",
        extraBlinkAt: 41.2,
        gesture: "frozen_terror",
        gesturePeakTime: 40.5,
        bodyPose: "center",
        mouthMode: "silent_gasp",
        voSpeaker: "None",
        voText: "",
        subtitle: "সায়ান আতঙ্কে পাথর... কোনো চিৎকার করতে পারল না।",
        subtitleKeywords: ["আতঙ্কে পাথর"],
        onScreenText: "headphone দিয়ে শেষটা শোনো 🎧",
        onScreenStyle: "headphone_cyan",
        sfxCue: "none",
        isSilence: true,
        visualNotes:
          "40-41.8s: Total audio mute, headphone prompt banner at bottom.",
      },
      {
        id: "beat-ending-whisper",
        startTime: 41.8,
        endTime: 43.3,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "away_nervous",
        extraBlinkAt: 42.1,
        gesture: "frozen_terror",
        gesturePeakTime: 42.2,
        bodyPose: "turn_back",
        mouthMode: "silent_gasp",
        voSpeaker: "Whisper",
        voText: "উপরে না... তোর পেছনে তাকা...",
        subtitle: "🎧 [ফিসফিসানি]: \"উপরে না... তোর পেছনে তাকা...\"",
        subtitleKeywords: ["উপরে না", "পেছনে তাকা"],
        onScreenText: "headphone দিয়ে শেষটা শোনো 🎧",
        onScreenStyle: "headphone_cyan",
        sfxCue: "binaural_whisper",
        isWhisperBinaural: true,
        visualNotes:
          "42-43s: Binaural L->R stereo whisper pan; shadow behind Sayan creeps closer.",
      },
      {
        id: "beat-ending-card",
        startTime: 43.3,
        endTime: 45,
        emotion: "shocked",
        eyeState: "wide",
        eyeline: "camera",
        gesture: "frozen_terror",
        gesturePeakTime: 44.0,
        bodyPose: "turn_back",
        mouthMode: "silent_gasp",
        voSpeaker: "Narrator",
        voText:
          "লাশ যদি উপরে থাকে, তবে আয়নার পেছনের ছায়াটা কার? কমেন্টে তোমার থিওরি লেখো!",
        subtitle:
          "লাশ যদি উপরে থাকে, তবে আয়নার পেছনের ছায়াটা কার? কমেন্টে থিওরি লেখো!",
        subtitleKeywords: ["ছায়াটা কার", "কমেন্টে থিওরি লেখো"],
        onScreenText:
          "PART 2 TOMORROW — আগামীকাল রাত ৮টায় | Part 2 দেখতে এখনই Follow করে রাখো!",
        onScreenStyle: "end_card",
        sfxCue: "smash_loop_sting",
        visualNotes:
          "43.3-45s: End card overlay, camera pans behind Sayan to shadow -> smash-cut loops seamlessly back to Frame 1!",
      },
    ],
  },
];

/**
 * Parses ANY pasted story or script into a structured cel-shaded project
 * with Character Sheet (6 face states) + Scene-by-Scene beats.
 */
export function parseCustomScriptToProject(input: {
  title: string;
  language: string;
  characterName: string;
  rawScript: string;
}): {
  subtitle: string;
  durationSec: number;
  characters: CharacterRecord[];
  scenes: SceneRecord[];
} {
  const lines = input.rawScript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const charName = input.characterName.trim() || "অয়ন (Ayan)";
  const character: CharacterRecord = {
    name: charName,
    role: "Lead Character · Cel-Shaded Locked Design",
    description: `${charName} — Auto-locked 2D cel-shaded sheet from custom script (${input.language}).`,
    designSpec: {
      ...DR_SAYAN_DESIGN,
      coat: "#334155",
      coatShadow: "#1E293B",
      shirt: "#E2E8F0",
      shirtShadow: "#94A3B8",
      hasStethoscope: false,
      hasIdBadge: false,
      hairStyle: "sleek_parted",
    },
    faceStates: DEFAULT_FACE_STATES,
    locked: true,
  };

  // Extract meaningful narrative lines
  const dialogueLines = lines.filter(
    (l) => !l.startsWith("🎬") && !l.startsWith("SFX:") && !l.startsWith("দৈর্ঘ্য:")
  );
  const usableLines = dialogueLines.length > 0 ? dialogueLines : [input.rawScript];
  const segmentCount = Math.min(Math.max(usableLines.length, 3), 8);
  const secPerBeat = 6;
  const totalDuration = segmentCount * secPerBeat;

  const scenes: SceneRecord[] = [];
  for (let i = 0; i < segmentCount; i++) {
    const rawLine = usableLines[i % usableLines.length].replace(/^\[.*?\]\s*/, "");
    const start = i * secPerBeat;
    const end = (i + 1) * secPerBeat;

    const lower = rawLine.toLowerCase();
    let emotion: FaceStateSpec["emotion"] = "normal";
    let gesture: SceneRecord["beats"][0]["gesture"] = "explain_open_palms";
    let eyeState: SceneRecord["beats"][0]["eyeState"] = "open";
    let mood: SceneRecord["mood"] = "cold_morgue";

    if (
      lower.includes("রক্ত") ||
      lower.includes("ভয়") ||
      lower.includes("আতঙ্ক") ||
      lower.includes("shock") ||
      lower.includes("লাশ") ||
      lower.includes("scream")
    ) {
      emotion = "shocked";
      gesture = "shock_freeze_drop";
      eyeState = "wide";
      mood = "terror_closeup";
    } else if (
      lower.includes("রাগ") ||
      lower.includes("সাবধান") ||
      lower.includes("angry") ||
      lower.includes("warn")
    ) {
      emotion = "angry";
      gesture = "warning_finger";
      eyeState = "narrow";
      mood = "red_alarm";
    } else if (
      lower.includes("দুঃখ") ||
      lower.includes("কান্না") ||
      lower.includes("sad")
    ) {
      emotion = "sad";
      gesture = "sad_hand_heart";
      eyeState = "half_closed";
      mood = "cold_morgue";
    } else if (
      lower.includes("ভাব") ||
      lower.includes("রহস্য") ||
      lower.includes("think") ||
      lower.includes("?")
    ) {
      emotion = "thinking";
      gesture = "thinking_chin";
      eyeState = "half_closed";
      mood = "blackout_flashlight";
    } else if (
      lower.includes("হাসি") ||
      lower.includes("মজা") ||
      lower.includes("happy") ||
      lower.includes("joke")
    ) {
      emotion = "happy";
      gesture = "joking_thumbs_up";
      eyeState = "open";
      mood = "cold_morgue";
    }

    const words = rawLine.split(/\s+/).filter((w) => w.length > 3);
    const keywords = words.slice(0, 2);

    scenes.push({
      orderIndex: i + 1,
      code: `BEAT_${i + 1}`,
      title: `Scene ${i + 1}: ${rawLine.slice(0, 42)}${rawLine.length > 42 ? "…" : ""}`,
      startTime: start,
      endTime: end,
      mood,
      cameraMove: i === segmentCount - 1 ? "slow_push_in" : "still",
      backgroundConfig: {
        elevatorLightsOn: mood !== "blackout_flashlight",
        redEmergencyFlash: mood === "red_alarm" || mood === "terror_closeup",
        flashlightCone: mood === "blackout_flashlight",
        timerDisplay: `00:${String(Math.max(0, totalDuration - start)).padStart(2, "0")}`,
        weightDisplayKg: 60 + i * 20,
        personCount: i > 1 ? 2 : 1,
        bloodFloorSpots: mood === "terror_closeup",
        mirrorHandprint: i >= 2,
        bloodDropForehead: false,
        hatchOpen: false,
        danglingIdCard: false,
        corpseVisibleInHatch: false,
        corpseEyesOpen: false,
        shadowBehindCharacter: i === segmentCount - 1,
        endCardOverlay: i === segmentCount - 1,
      },
      beats: [
        {
          id: `custom-beat-${i + 1}`,
          startTime: start,
          endTime: end,
          emotion,
          eyeState,
          eyeline: i === segmentCount - 1 ? "camera" : "right",
          extraBlinkAt: start + 2.2,
          gesture,
          gesturePeakTime: start + 1.5,
          bodyPose: "center",
          mouthMode: emotion === "shocked" ? "talk_scared_tremble" : "talk_serious",
          voSpeaker: "Narrator",
          voText: rawLine,
          subtitle: rawLine,
          subtitleKeywords: keywords,
          sfxCue:
            mood === "terror_closeup"
              ? "blood_drip_drone"
              : mood === "red_alarm"
              ? "heartbeat_breath"
              : "none",
          visualNotes: `Auto-blocked beat ${i + 1} with ${gesture} and ${emotion} expression.`,
        },
      ],
    });
  }

  return {
    subtitle: `${input.language} · 9:16 24fps Cel-Shaded Storyboard (${totalDuration}s)`,
    durationSec: totalDuration,
    characters: [character],
    scenes,
  };
}
