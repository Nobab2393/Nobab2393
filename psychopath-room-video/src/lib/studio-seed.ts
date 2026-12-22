import {
  CharacterPalette,
  CharacterProportions,
  SfxEvent,
  StoryBeat,
  GestureType,
  FaceState,
  EyeState,
  BrowState,
} from "@/db/schema";

export const PSYCHOPATH_ROOM_RAW_SCRIPT = `Title: দ্য সাইকোপ্যাথ’স রুম (The Psychopath's Room) - Part 1
সময়কাল: ৪৫ সেকেন্ড | ক্যাটাগরি: থ্রিলার / কমপ্লেক্স পাজল / ভাইরাল শর্টস

[0:00 - 0:06] - The Hook (দর্শকের স্ক্রল থামানোর মুহূর্ত)
ভিজ্যুয়াল: লোহার ভারী দরজা স্বয়ংক্রিয়ভাবে 'ধড়াম' করে বন্ধ হয়ে গেল। লাল ডিজিটাল স্ক্রিনে ভেসে উঠলো: "OXYGEN: 99%... DROPPING"। ভেতরে বন্দি পাজল জিনিয়াস 'রিয়ান'।
SFX: দরজার ভারী মেটালিক স্ল্যাম এবং বিকট অ্যালার্ম সাউন্ড।
VO (ভয়েস ওভার - তীব্র ও দ্রুত কণ্ঠে):
"তোমার আইকিউ যদি ২০০-ও হয়, তবুও এই ঘর থেকে জীবিত বের হওয়া অসম্ভব! কারণ এই ধাঁধাটা কোনো গণিতবিদের নয়, একজন সাইকোপ্যাথের তৈরি!"

[0:07 - 0:20] - The Complex Puzzle (ধাঁধার ফাঁদ)
ভিজ্যুয়াল: ঘরের মাঝখানে একটি কাঁচের স্তম্ভ। ভেতরে ফুটন্ত অ্যাসিডে ভাসছে একটি সোনালী চাবি। স্তম্ভের গায়ে ৩টি প্রতীক খোদাই করা: [হাসি], [অশ্রু], এবং [রক্ত]।
SFX: অ্যাসিড ফোটার শব্দ (Bubbling sound) ও ঘড়ির টিক-টিক।
VO (ভয়েস ওভার):
"ঘরের দেয়ালে রক্ত দিয়ে লেখা একটি প্রাচীন প্যারাডক্স—'যা তুমি দিলে হালকা হও, কিন্তু ধরে রাখলে নিজের ভারেই ধ্বংস হয়ে যাও!' অ্যাসিডের চাবি পেতে হলে এই ৩টি বাটনের একটি চাপতে হবে।"

[0:21 - 0:33] - The Deduction & Deadly Mistake (ভুল সিদ্ধান্ত)
ভিজ্যুয়াল: রিয়ানের চোখের মণি কাঁপছে। মাথায় দ্রুত নিউরন ফায়ারিংয়ের মতো ভিজ্যুয়াল এফেক্ট। সে আত্মবিশ্বাসের সাথে হাত বাড়ালো [অশ্রু/Tears] বাটনের দিকে।
SFX: মেটালিক ‘BEEP’... এবং বিকট যান্ত্রিক ভাঙনের শব্দ (Mechanical gear grinding)।
VO (ভয়েস ওভার):
"রিয়ান ভাবলো উত্তরটা সোজা—'কান্না!' চোখের জল ফেললে মন হালকা হয়, চেপে রাখলে ভারী। সে চোখের পলকে বাটনে চাপ দিল! কিন্তু সাথে সাথেই দেওয়াল থেকে যান্ত্রিক কণ্ঠ বলে উঠলো—'ভুল উত্তর!'"

[0:34 - 0:45] - The Shocking Cliffhanger (চরম সমাপ্তি)
ভিজ্যুয়াল: রিয়ানের পায়ের নিচের মেঝে দুই ভাগে বিভক্ত হয়ে সরে গেল! নিচে দেখা যাচ্ছে শত শত ধারালো বিষাক্ত লোহার স্পাইক! রিয়ান কোনোমতে এক হাতে মেঝের কিনারা ধরে ঝুলছে! তার হাত পিছলে যাচ্ছে!
SFX: মেঝে ভাঙার আওয়াজ + হার্টবিট ড্রপ + তীব্র ভায়োলিন স্ক্রীচ।
VO (ভয়েস ওভার - চরম সাসপেন্স নিয়ে):
"রিয়ানের পায়ের তলার মাটি উধাও! নিচে নিশ্চিত মৃত্যু! যান্ত্রিক কণ্ঠটি আবার বলল—'তুমি ধাঁধার প্রথম শব্দটাই খেয়াল করোনি!' আসল উত্তরটা কী ছিল? রিয়ান কি বাঁচতে পারবে? পার্ট-২ এর জন্য এখনই ফলো করুন আর কমেন্টে আপনার উত্তর জানান!"`;

export const RIYAN_PALETTE: CharacterPalette = {
  skin: "#F4C5A1",
  skinShadow: "#D59672",
  hair: "#1E2433",
  hairShadow: "#0F131D",
  jacket: "#2563EB",
  jacketShadow: "#1A44A8",
  shirt: "#E2E8F0",
  shirtShadow: "#B6C2D1",
  pants: "#1F2937",
  pantsShadow: "#111827",
  eyeIris: "#1E3A5F",
  outline: "#101218",
  accent: "#FACC15",
};

export const RIYAN_PROPORTIONS: CharacterProportions = {
  hairStyle: "spiky_genius",
  hasGlasses: false,
  build: "slim",
  accessory: "watch",
};

export interface SeedSceneInput {
  sceneIndex: number;
  title: string;
  startSec: number;
  endSec: number;
  settingKey: string;
  moodColor: string;
  cameraMode: string;
  visualPrompt: string;
  sfxEventsJson: SfxEvent[];
  beatsJson: StoryBeat[];
}

export const PSYCHOPATH_ROOM_SCENES: SeedSceneInput[] = [
  {
    sceneIndex: 1,
    title: "The Hook — দর্শকের স্ক্রল থামানোর মুহূর্ত",
    startSec: 0,
    endSec: 6.5,
    settingKey: "door_trap",
    moodColor: "crimson_alert",
    cameraMode: "shake_impact",
    visualPrompt:
      "লোহার ভারী দরজা স্বয়ংক্রিয়ভাবে ধড়াম করে বন্ধ হয়ে গেল। লাল ডিজিটাল স্ক্রিন: OXYGEN: 99%... DROPPING। ভেতরে বন্দি পাজল জিনিয়াস রিয়ান।",
    sfxEventsJson: [
      { id: "s1-slam", timeSec: 0.2, type: "door_slam", label: "মেটালিক ডোর স্ল্যাম" },
      { id: "s1-alarm1", timeSec: 0.9, type: "alarm", label: "রেড অ্যালার্ম পালস" },
      { id: "s1-alarm2", timeSec: 3.4, type: "alarm", label: "অক্সিজেন ওয়ার্নিং বিপ" },
    ],
    beatsJson: [
      {
        id: "b1",
        startSec: 0,
        endSec: 3.3,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "shocked",
        eyeState: "wide",
        browState: "raised",
        eyeline: "right",
        gesture: "shock_freeze_drop",
        gesturePeakSec: 0.6,
        subtitleText: "তোমার আইকিউ যদি ২০০-ও হয়, তবুও এই ঘর থেকে জীবিত বের হওয়া অসম্ভব!",
        highlightWords: ["২০০-ও", "জীবিত", "অসম্ভব"],
        spokenText: "তোমার আইকিউ যদি ২০০-ও হয়, তবুও এই ঘর থেকে জীবিত বের হওয়া অসম্ভব!",
        bodyAction: "recoil",
        extraBlinkAtSec: 0.75,
      },
      {
        id: "b2",
        startSec: 3.3,
        endSec: 6.5,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "thinking",
        eyeState: "narrow",
        browState: "furrowed",
        eyeline: "camera",
        gesture: "warning_finger",
        gesturePeakSec: 4.9,
        subtitleText: "কারণ এই ধাঁধাটা কোনো গণিতবিদের নয়, একজন সাইকোপ্যাথের তৈরি!",
        highlightWords: ["গণিতবিদের", "সাইকোপ্যাথের"],
        spokenText: "কারণ এই ধাঁধাটা কোনো গণিতবিদের নয়, একজন সাইকোপ্যাথের তৈরি!",
        bodyAction: "step_right",
        extraBlinkAtSec: 4.1,
      },
    ],
  },
  {
    sceneIndex: 2,
    title: "The Complex Puzzle — ধাঁধার ফাঁদ",
    startSec: 6.5,
    endSec: 20.5,
    settingKey: "acid_pillar",
    moodColor: "acid_green",
    cameraMode: "still",
    visualPrompt:
      "ঘরের মাঝখানে কাঁচের স্তম্ভ। ভেতরে ফুটন্ত অ্যাসিডে ভাসছে সোনালী চাবি। স্তম্ভের গায়ে ৩টি প্রতীক: [হাসি], [অশ্রু], [রক্ত]। দেয়ালে রক্তে লেখা প্যারাডক্স।",
    sfxEventsJson: [
      { id: "s2-acid", timeSec: 7.2, type: "acid_bubble", label: "অ্যাসিড ফোটার শব্দ" },
      { id: "s2-tick1", timeSec: 9.0, type: "clock_tick", label: "ঘড়ির টিক-টিক" },
      { id: "s2-tick2", timeSec: 13.5, type: "clock_tick", label: "ঘড়ির টিক-টিক" },
      { id: "s2-tick3", timeSec: 17.5, type: "clock_tick", label: "ঘড়ির টিক-টিক" },
    ],
    beatsJson: [
      {
        id: "b3",
        startSec: 6.5,
        endSec: 11.2,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "thinking",
        eyeState: "half",
        browState: "worried",
        eyeline: "up_think",
        gesture: "thinking_chin",
        gesturePeakSec: 8.5,
        subtitleText: "ঘরের দেয়ালে রক্ত দিয়ে লেখা একটি প্রাচীন প্যারাডক্স—",
        highlightWords: ["রক্ত", "প্রাচীন", "প্যারাডক্স"],
        spokenText: "ঘরের দেয়ালে রক্ত দিয়ে লেখা একটি প্রাচীন প্যারাডক্স—",
        bodyAction: "step_left",
      },
      {
        id: "b4",
        startSec: 11.2,
        endSec: 15.8,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "normal",
        eyeState: "narrow",
        browState: "furrowed",
        eyeline: "left",
        gesture: "explaining_palms",
        gesturePeakSec: 13.0,
        subtitleText: "'যা তুমি দিলে হালকা হও, কিন্তু ধরে রাখলে নিজের ভারেই ধ্বংস হয়ে যাও!'",
        highlightWords: ["হালকা", "ধরে রাখলে", "ধ্বংস"],
        spokenText: "যা তুমি দিলে হালকা হও, কিন্তু ধরে রাখলে নিজের ভারেই ধ্বংস হয়ে যাও!",
        bodyAction: "idle",
        extraBlinkAtSec: 12.2,
      },
      {
        id: "b5",
        startSec: 15.8,
        endSec: 20.5,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "thinking",
        eyeState: "normal",
        browState: "one_up",
        eyeline: "right",
        gesture: "warning_finger",
        gesturePeakSec: 17.6,
        subtitleText: "অ্যাসিডের চাবি পেতে হলে এই ৩টি বাটনের একটি চাপতে হবে।",
        highlightWords: ["অ্যাসিডের চাবি", "৩টি বাটনের"],
        spokenText: "অ্যাসিডের চাবি পেতে হলে এই ৩টি বাটনের একটি চাপতে হবে।",
        bodyAction: "lean_in",
      },
    ],
  },
  {
    sceneIndex: 3,
    title: "The Deduction & Deadly Mistake — ভুল সিদ্ধান্ত",
    startSec: 20.5,
    endSec: 33.5,
    settingKey: "deduction_button",
    moodColor: "cold_teal",
    cameraMode: "slow_push",
    visualPrompt:
      "রিয়ানের চোখের মণি কাঁপছে। মাথায় নিউরন ফায়ারিং এফেক্ট। সে আত্মবিশ্বাসের সাথে হাত বাড়ালো [অশ্রু/Tears] বাটনের দিকে। মেটালিক BEEP ও যান্ত্রিক ভাঙন: 'ভুল উত্তর!'",
    sfxEventsJson: [
      { id: "s3-beep", timeSec: 29.0, type: "beep", label: "মেটালিক BEEP" },
      { id: "s3-gear", timeSec: 30.1, type: "gear_grind", label: "যান্ত্রিক গিয়ার ভাঙন" },
      {
        id: "s3-mech",
        timeSec: 32.0,
        type: "mechanical_voice",
        label: "ভুল উত্তর! (BGM Mute 1s)",
        muteBgmDurationSec: 1.1,
      },
    ],
    beatsJson: [
      {
        id: "b6",
        startSec: 20.5,
        endSec: 26.8,
        speaker: "CHARACTER",
        characterName: "রিয়ান (Riyan)",
        emotion: "happy",
        eyeState: "tremble",
        browState: "raised",
        eyeline: "up_think",
        gesture: "excitement_lean",
        gesturePeakSec: 23.2,
        subtitleText: "রিয়ান ভাবলো উত্তরটা সোজা—'কান্না!' চোখের জল ফেললে মন হালকা হয়, চেপে রাখলে ভারী।",
        highlightWords: ["'কান্না!'", "মন হালকা"],
        spokenText: "উত্তরটা তো সোজা—কান্না! চোখের জল ফেললে মন হালকা হয়, চেপে রাখলে ভারী।",
        bodyAction: "lean_in",
        extraBlinkAtSec: 22.0,
      },
      {
        id: "b7",
        startSec: 26.8,
        endSec: 30.2,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "happy",
        eyeState: "normal",
        browState: "one_up",
        eyeline: "right",
        gesture: "reach_button",
        gesturePeakSec: 29.0,
        subtitleText: "সে চোখের পলকে [অশ্রু] বাটনে চাপ দিল!",
        highlightWords: ["চোখের পলকে", "[অশ্রু]", "চাপ দিল!"],
        spokenText: "সে চোখের পলকে অশ্রু বাটনে চাপ দিল!",
        bodyAction: "step_right",
      },
      {
        id: "b8",
        startSec: 30.2,
        endSec: 33.5,
        speaker: "MECHANICAL",
        characterName: "রিয়ান (Riyan)",
        emotion: "shocked",
        eyeState: "wide",
        browState: "raised",
        eyeline: "left",
        gesture: "shock_freeze_drop",
        gesturePeakSec: 32.0,
        subtitleText: "কিন্তু সাথে সাথেই দেওয়াল থেকে যান্ত্রিক কণ্ঠ বলে উঠলো—'ভুল উত্তর!'",
        highlightWords: ["যান্ত্রিক কণ্ঠ", "'ভুল উত্তর!'"],
        spokenText: "ভুল উত্তর!",
        bodyAction: "recoil",
        extraBlinkAtSec: 31.9,
      },
    ],
  },
  {
    sceneIndex: 4,
    title: "The Shocking Cliffhanger — চরম সমাপ্তি",
    startSec: 33.5,
    endSec: 45,
    settingKey: "spikes_cliffhanger",
    moodColor: "void_dark",
    cameraMode: "slow_push",
    visualPrompt:
      "রিয়ানের পায়ের নিচের মেঝে দুই ভাগে বিভক্ত হয়ে সরে গেল! নিচে ধারালো বিষাক্ত লোহার স্পাইক! রিয়ান এক হাতে মেঝের কিনারা ধরে ঝুলছে, হাত পিছলে যাচ্ছে!",
    sfxEventsJson: [
      { id: "s4-crack", timeSec: 33.7, type: "floor_crack", label: "মেঝে ভাঙার আওয়াজ" },
      { id: "s4-heart", timeSec: 36.4, type: "heartbeat", label: "হার্টবিট ড্রপ" },
      { id: "s4-violin", timeSec: 40.5, type: "violin_screech", label: "ভায়োলিন স্ক্রীচ" },
    ],
    beatsJson: [
      {
        id: "b9",
        startSec: 33.5,
        endSec: 37.3,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "fear",
        eyeState: "wide",
        browState: "worried",
        eyeline: "down_away",
        gesture: "hanging_slip",
        gesturePeakSec: 35.2,
        subtitleText: "রিয়ানের পায়ের তলার মাটি উধাও! নিচে নিশ্চিত মৃত্যু!",
        highlightWords: ["মাটি উধাও!", "নিশ্চিত মৃত্যু!"],
        spokenText: "রিয়ানের পায়ের তলার মাটি উধাও! নিচে নিশ্চিত মৃত্যু!",
        bodyAction: "hang_edge",
        extraBlinkAtSec: 35.0,
      },
      {
        id: "b10",
        startSec: 37.3,
        endSec: 41.0,
        speaker: "MECHANICAL",
        characterName: "রিয়ান (Riyan)",
        emotion: "fear",
        eyeState: "tremble",
        browState: "worried",
        eyeline: "camera",
        gesture: "hanging_slip",
        gesturePeakSec: 39.2,
        subtitleText: "যান্ত্রিক কণ্ঠটি আবার বলল—'তুমি ধাঁধার প্রথম শব্দটাই খেয়াল করোনি!'",
        highlightWords: ["প্রথম শব্দটাই", "খেয়াল করোনি!"],
        spokenText: "তুমি ধাঁধার প্রথম শব্দটাই খেয়াল করোনি!",
        bodyAction: "hang_edge",
      },
      {
        id: "b11",
        startSec: 41.0,
        endSec: 45,
        speaker: "VO",
        characterName: "রিয়ান (Riyan)",
        emotion: "shocked",
        eyeState: "wide",
        browState: "raised",
        eyeline: "camera",
        gesture: "hanging_slip",
        gesturePeakSec: 43.0,
        subtitleText: "আসল উত্তরটা কী ছিল? রিয়ান কি বাঁচতে পারবে? কমেন্টে আপনার উত্তর জানান!",
        highlightWords: ["আসল উত্তরটা", "বাঁচতে পারবে?", "কমেন্টে"],
        spokenText: "আসল উত্তরটা কী ছিল? রিয়ান কি বাঁচতে পারবে? কমেন্টে আপনার উত্তর জানান!",
        bodyAction: "hang_edge",
        extraBlinkAtSec: 42.6,
      },
    ],
  },
];

export function parseCustomScriptToScenes(
  rawScript: string,
  characterName: string,
  totalDurationSec: number
): SeedSceneInput[] {
  const lines = rawScript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Extract meaningful dialogue / narration chunks
  const contentLines = lines.filter(
    (l) =>
      !l.startsWith("Title:") &&
      !l.startsWith("সময়কাল") &&
      !l.startsWith("SFX:") &&
      !l.startsWith("ভাইরাল")
  );

  const chunks = contentLines.length > 0 ? contentLines : [rawScript.trim() || "নতুন গল্পের দৃশ্য"];
  const sceneCount = Math.min(4, Math.max(2, Math.ceil(chunks.length / 2)));
  const perSceneDur = Number((totalDurationSec / sceneCount).toFixed(1));

  const settings = ["door_trap", "acid_pillar", "deduction_button", "spikes_cliffhanger"];
  const moods = ["crimson_alert", "acid_green", "cold_teal", "void_dark"];

  const result: SeedSceneInput[] = [];
  for (let i = 0; i < sceneCount; i++) {
    const startSec = Number((i * perSceneDur).toFixed(1));
    const endSec = i === sceneCount - 1 ? totalDurationSec : Number(((i + 1) * perSceneDur).toFixed(1));
    const slice = chunks.slice(
      Math.floor((i * chunks.length) / sceneCount),
      Math.floor(((i + 1) * chunks.length) / sceneCount)
    );
    const beatTexts = slice.length > 0 ? slice : [`দৃশ্য ${i + 1}: গল্পের গুরুত্বপূর্ণ মুহূর্ত।`];
    const beatDur = (endSec - startSec) / beatTexts.length;

    const beats: StoryBeat[] = beatTexts.map((txt, bIdx) => {
      const bStart = Number((startSec + bIdx * beatDur).toFixed(1));
      const bEnd = bIdx === beatTexts.length - 1 ? endSec : Number((startSec + (bIdx + 1) * beatDur).toFixed(1));
      const cleanTxt = txt.replace(/^["'“]|["'”]$/g, "");
      const { emotion, gesture, eyeState, browState } = inferActingFromLine(cleanTxt, i);
      const words = cleanTxt.split(/\s+/).filter((w) => w.length > 3);
      return {
        id: `custom-s${i + 1}-b${bIdx + 1}`,
        startSec: bStart,
        endSec: bEnd,
        speaker: cleanTxt.includes(":") ? "CHARACTER" : "VO",
        characterName,
        emotion,
        eyeState,
        browState,
        eyeline: bIdx % 2 === 0 ? "camera" : "right",
        gesture,
        gesturePeakSec: Number(((bStart + bEnd) / 2).toFixed(1)),
        subtitleText: cleanTxt.slice(0, 110),
        highlightWords: words.slice(0, 2),
        spokenText: cleanTxt.slice(0, 110),
        bodyAction: i === sceneCount - 1 ? "lean_in" : bIdx % 2 === 0 ? "idle" : "step_right",
        extraBlinkAtSec: Number((bStart + 0.8).toFixed(1)),
      };
    });

    result.push({
      sceneIndex: i + 1,
      title: `Scene ${i + 1} — ${beatTexts[0].slice(0, 28)}`,
      startSec,
      endSec,
      settingKey: settings[i % settings.length],
      moodColor: moods[i % moods.length],
      cameraMode: i === sceneCount - 1 ? "slow_push" : "still",
      visualPrompt: beatTexts.join(" "),
      sfxEventsJson: [
        {
          id: `c-sfx-${i}`,
          timeSec: Number((startSec + 0.3).toFixed(1)),
          type: i === 0 ? "door_slam" : i === sceneCount - 1 ? "violin_screech" : "clock_tick",
          label: i === 0 ? "ড্রামাটিক ইমপ্যাক্ট" : "টেনশন SFX",
        },
      ],
      beatsJson: beats,
    });
  }
  return result;
}

function inferActingFromLine(
  line: string,
  sceneIdx: number
): {
  emotion: FaceState;
  gesture: GestureType;
  eyeState: EyeState;
  browState: BrowState;
} {
  const lower = line.toLowerCase();
  if (/shock|অসম্ভব|ভুল|মৃত্যু|স্পাইক|scream|bang|ধড়াম/.test(lower)) {
    return { emotion: "shocked", gesture: "shock_freeze_drop", eyeState: "wide", browState: "raised" };
  }
  if (/think|ধাঁধা|প্যারাডক্স|ভাব|why|puzzle|mystery/.test(lower)) {
    return { emotion: "thinking", gesture: "thinking_chin", eyeState: "half", browState: "worried" };
  }
  if (/warn|সাবধান|থাম|stop|ভুল/.test(lower)) {
    return { emotion: "angry", gesture: "warning_finger", eyeState: "narrow", browState: "furrowed" };
  }
  if (/sad|কান্না|অশ্রু|দুঃখ|cry|tear/.test(lower)) {
    return { emotion: "sad", gesture: "sadness_heart", eyeState: "half", browState: "worried" };
  }
  if (/happy|হাসি|smile|laugh|joy|joke|সহজ/.test(lower)) {
    return { emotion: "happy", gesture: "joking_thumbs", eyeState: "normal", browState: "raised" };
  }
  if (/fear|ভয়|scared|panic|দরজা/.test(lower)) {
    return { emotion: "fear", gesture: "fear_defensive", eyeState: "tremble", browState: "worried" };
  }
  return sceneIdx === 0
    ? { emotion: "normal", gesture: "explaining_palms", eyeState: "normal", browState: "neutral" }
    : { emotion: "thinking", gesture: "explaining_palms", eyeState: "normal", browState: "one_up" };
}
