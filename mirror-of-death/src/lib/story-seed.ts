import type {
  CharacterPalette,
  ExpressionState,
  GestureType,
  StoryBeat,
} from "./schema";

export const DEFAULT_SCRIPT_RAW = `Title: দ্য মিরর অব ডেথ (The Mirror of Death) - Part 1
ধরণ: হরর থ্রিলার / পাজল | সময়কাল: ৪৫ সেকেন্ড | প্ল্যাটফর্ম: Shorts / Reels / TikTok

[0:00 - 0:06] - The Horror Hook (প্রথম ৩ সেকেন্ডেই হাড়হিম করা শট)
ভিজ্যুয়াল: অন্ধকার ঘরে চেয়ারে বাঁধা শায়ান। সামনে একটি প্রাচীন রক্তমাখা আয়না। শায়ান স্থির বসে আছে, কিন্তু আয়নার ভেতরের প্রতিবিম্বটি হঠাৎ নিজের মাথাটা ১৮০ ডিগ্রি ঘুরিয়ে শায়ানের দিকে তাকাল!
SFX: বিকট হাড় মচকানোর শব্দ (Bone Crack) + লো-পিচ ডেভিলিশ ড্রোন সাউন্ড।
VO (ভয়েস ওভার - শীতল ও ফিসফিস করা গম্ভীর গলায়):
"যদি আয়নায় তোমার নিজের ছায়া তোমার দিকে তাকিয়ে হাসে, তবে বুঝবে... তোমার বাঁচার সময় শেষ হয়ে এসেছে!"

[0:07 - 0:20] - The Puzzle & The Curse (ভয়ঙ্কর ধাঁধার ফাঁদ)
ভিজ্যুয়াল: মেঝের ওপর রক্ত দিয়ে আঁকা জটিল বৃত্ত এবং তার মাঝে ৩টি পাথরের তৈরি মানুষের হৃৎপিণ্ড—একটি কালো, একটি লাল, আর অন্যটি ছাই রঙের। দেয়ালে খোদাই করা বার্তা।
SFX: একটানা ভারী শ্বাসের শব্দ এবং টিক-টিক ঘড়ি।
VO (ভয়েস ওভার):
"প্যারানরমাল ইনভেস্টিগেটর শায়ান বন্দি এক তান্ত্রিকের অভিশপ্ত ঘরে। মুক্তির একটাই উপায়—এই তিনটি হৃদয়ের মধ্যে সঠিক হৃদয়টি আগুনে ফেলতে হবে। ধাঁধা বলছে—'যে হৃদয়ে কোনো রক্ত নেই, কিন্তু মিশে আছে শত বছরের পাপ!' সময় মাত্র ৩০ সেকেন্ড!"

[0:21 - 0:33] - The Dark Deduction (বুদ্ধির খেলা ও ভুল চাল)
ভিজ্যুয়াল: শায়ান দ্রুত হিসেব মেলালো। লালটায় তাজা রক্ত, কালোটা পাথর। কিন্তু ছাই রঙের হৃদয়টা নরবলির ছাই দিয়ে গড়া! শায়ান কাঁপতে কাঁপতে ছাই রঙের হৃদয়টি তুলে নিয়ে সামনে রাখা আগুনের পাত্রে ছুড়ে মারল।
SFX: মাংস পোড়ার হিসহিস শব্দ... এবং হঠাৎ সব মোমবাতি একসাথে নিভে গেল!
VO (ভয়েস ওভার):
"শায়ান ভাবল উত্তরটা সহজ—'ছাইয়ে রক্ত থাকে না, থাকে পাপের ইতিহাস!' সে ছাইয়ের হৃদয়টা আগুনে ফেলল! কিন্তু আগুন নিভে পুরো ঘর ঘুটঘুটে অন্ধকার হয়ে গেল!"

[0:34 - 0:45] - The Insane Horror Cliffhanger (চরম সমাপ্তি)
ভিজ্যুয়াল: অন্ধকারের মাঝে আয়নাটা থেকে সবুজ ভৌতিক আলো বের হতে লাগল। আয়না ভেদ করে বেরিয়ে এলো দুটি পচা, লম্বা সাদা হাত—যা পেছন থেকে এসে সরাসরি শায়ানের গলা চেপে ধরল! কানে এক পৈশাচিক ফিসফিসানি!
SFX: নারকীয় ফিসফিসানি কণ্ঠ: "ভুল হৃদয়..." + আচমকা ভায়োলিনের তীক্ষ্ণ আর্তনাদ (Violin Screech)।
VO (ভয়েস ওভার - চরম আতঙ্কের সুরে):
"অন্ধকার থেকে ঠান্ডা দুটি হাত চেপে ধরল শায়ানের গলা! কানে ভেসে এলো—'ভুল উত্তর!' আসল হৃদয় কোনটা ছিল? শায়ানের আত্মা কি আয়নায় বন্দি হয়ে যাবে? পার্ট-২ দেখতে এখনই ফলো করুন এবং আপনার উত্তর কমেন্টে জানান!"
স্ক্রিন টেক্সট: WHICH HEART IS REAL? [BLACK] OR [RED]? PART 2 COMING!`;

export const SHAYAN_PALETTE: CharacterPalette = {
  skin: "#F0C5A2",
  skinShadow: "#C89570",
  hair: "#1A1E2E",
  hairShadow: "#0B0E17",
  coat: "#344155",
  coatShadow: "#1E2736",
  shirt: "#CBD5E1",
  shirtShadow: "#94A3B8",
  pants: "#1E222E",
  outline: "#08090D",
  accent: "#DC2626",
};

export const REFLECTION_PALETTE: CharacterPalette = {
  skin: "#94A39E",
  skinShadow: "#5B6B65",
  hair: "#0B0E14",
  hairShadow: "#040507",
  coat: "#222A35",
  coatShadow: "#131820",
  shirt: "#7C8A88",
  shirtShadow: "#4F5A58",
  pants: "#11141B",
  outline: "#050608",
  accent: "#22C55E",
};

export interface SeedSceneInput {
  orderIndex: number;
  title: string;
  startSec: number;
  endSec: number;
  backgroundType: string;
  lightingMood: string;
  sfxLabel: string;
  voText: string;
  subtitleKeywords: string[];
  screenText: string | null;
  beats: StoryBeat[];
}

export const DEFAULT_SCENES: SeedSceneInput[] = [
  {
    orderIndex: 1,
    title: "The Horror Hook — আয়নায় প্রতিবিম্ব",
    startSec: 0,
    endSec: 6,
    backgroundType: "mirror_chamber",
    lightingMood: "cold_blood_candle",
    sfxLabel: "Bone Crack + Low Devilish Drone",
    voText:
      "যদি আয়নায় তোমার নিজের ছায়া তোমার দিকে তাকিয়ে হাসে, তবে বুঝবে... তোমার বাঁচার সময় শেষ হয়ে এসেছে!",
    subtitleKeywords: ["আয়নায়", "নিজের ছায়া", "হাসে", "বাঁচার সময়", "শেষ"],
    screenText: null,
    beats: [
      {
        id: "s1-b1",
        startSec: 0,
        endSec: 2.2,
        expression: "normal",
        gesture: "idle",
        eyeline: "mirror",
        bodyAction: "bound_chair",
        mirrorAction: "head_turn_180",
        cameraAction: "jitter_cut",
        spokenText: "যদি আয়নায় তোমার নিজের ছায়া",
        sfxCue: "bone_crack",
      },
      {
        id: "s1-b2",
        startSec: 2.2,
        endSec: 4.1,
        expression: "shocked",
        gesture: "shocking_reveal",
        eyeline: "mirror",
        bodyAction: "recoil",
        mirrorAction: "creepy_grin",
        cameraAction: "still",
        spokenText: "তোমার দিকে তাকিয়ে হাসে, তবে বুঝবে...",
      },
      {
        id: "s1-b3",
        startSec: 4.1,
        endSec: 6,
        expression: "shocked",
        gesture: "warning",
        eyeline: "camera",
        bodyAction: "bound_chair",
        mirrorAction: "creepy_grin",
        cameraAction: "slow_push_in",
        spokenText: "তোমার বাঁচার সময় শেষ হয়ে এসেছে!",
      },
    ],
  },
  {
    orderIndex: 2,
    title: "The Puzzle & The Curse — ৩টি পাথরের হৃদয়",
    startSec: 6,
    endSec: 20,
    backgroundType: "ritual_circle_hearts",
    lightingMood: "crimson_occult",
    sfxLabel: "Heavy Breathing + Ticking Clock",
    voText:
      "প্যারানরমাল ইনভেস্টিগেটর শায়ান বন্দি এক তান্ত্রিকের অভিশপ্ত ঘরে। মুক্তির একটাই উপায়—এই তিনটি হৃদয়ের মধ্যে সঠিক হৃদয়টি আগুনে ফেলতে হবে। ধাঁধা বলছে—'যে হৃদয়ে কোনো রক্ত নেই, কিন্তু মিশে আছে শত বছরের পাপ!' সময় মাত্র ৩০ সেকেন্ড!",
    subtitleKeywords: [
      "শায়ান",
      "অভিশপ্ত ঘরে",
      "তিনটি হৃদয়ের",
      "আগুনে",
      "রক্ত নেই",
      "শত বছরের পাপ",
      "৩০ সেকেন্ড",
    ],
    screenText: "3 HEARTS • 30 SECONDS",
    beats: [
      {
        id: "s2-b1",
        startSec: 6,
        endSec: 10.5,
        expression: "thinking",
        gesture: "fear",
        eyeline: "away",
        bodyAction: "idle",
        cameraAction: "still",
        spokenText:
          "প্যারানরমাল ইনভেস্টিগেটর শায়ান বন্দি এক তান্ত্রিকের অভিশপ্ত ঘরে।",
        sfxCue: "clock_tick",
      },
      {
        id: "s2-b2",
        startSec: 10.5,
        endSec: 15.2,
        expression: "thinking",
        gesture: "explaining",
        eyeline: "hearts",
        bodyAction: "lean_in",
        cameraAction: "still",
        spokenText:
          "মুক্তির একটাই উপায়—এই তিনটি হৃদয়ের মধ্যে সঠিক হৃদয়টি আগুনে ফেলতে হবে।",
      },
      {
        id: "s2-b3",
        startSec: 15.2,
        endSec: 20,
        expression: "angry",
        gesture: "warning",
        eyeline: "camera",
        bodyAction: "idle",
        cameraAction: "slow_push_in",
        spokenText:
          "ধাঁধা বলছে—'যে হৃদয়ে কোনো রক্ত নেই, কিন্তু মিশে আছে শত বছরের পাপ!' সময় মাত্র ৩০ সেকেন্ড!",
      },
    ],
  },
  {
    orderIndex: 3,
    title: "The Dark Deduction — ছাইয়ের হৃদয় ও আগুন",
    startSec: 20,
    endSec: 33,
    backgroundType: "brazier_deduction",
    lightingMood: "amber_fire_to_blackout",
    sfxLabel: "Sizzling Flesh + Candles Snuff Out (0.5s Mute)",
    voText:
      "শায়ান ভাবল উত্তরটা সহজ—'ছাইয়ে রক্ত থাকে না, থাকে পাপের ইতিহাস!' সে ছাইয়ের হৃদয়টা আগুনে ফেলল! কিন্তু আগুন নিভে পুরো ঘর ঘুটঘুটে অন্ধকার হয়ে গেল!",
    subtitleKeywords: [
      "ছাইয়ে রক্ত থাকে না",
      "পাপের ইতিহাস",
      "ছাইয়ের হৃদয়টা",
      "আগুনে",
      "ঘুটঘুটে অন্ধকার",
    ],
    screenText: null,
    beats: [
      {
        id: "s3-b1",
        startSec: 20,
        endSec: 24.5,
        expression: "thinking",
        gesture: "thinking",
        eyeline: "hearts",
        bodyAction: "idle",
        cameraAction: "still",
        spokenText:
          "শায়ান ভাবল উত্তরটা সহজ—'ছাইয়ে রক্ত থাকে না, থাকে পাপের ইতিহাস!'",
      },
      {
        id: "s3-b2",
        startSec: 24.5,
        endSec: 29.2,
        expression: "happy",
        gesture: "throwing_heart",
        eyeline: "brazier",
        bodyAction: "step_to_brazier",
        cameraAction: "gentle_pan",
        spokenText: "সে ছাইয়ের হৃদয়টা আগুনে ফেলল!",
        sfxCue: "flesh_sizzle",
      },
      {
        id: "s3-b3",
        startSec: 29.2,
        endSec: 33,
        expression: "shocked",
        gesture: "shocking_reveal",
        eyeline: "away",
        bodyAction: "recoil",
        cameraAction: "still",
        spokenText: "কিন্তু আগুন নিভে পুরো ঘর ঘুটঘুটে অন্ধকার হয়ে গেল!",
        sfxCue: "candle_snuff",
        audioMuteSec: 32.5,
      },
    ],
  },
  {
    orderIndex: 4,
    title: "The Insane Horror Cliffhanger — ভুল হৃদয়!",
    startSec: 33,
    endSec: 45,
    backgroundType: "green_mirror_climax",
    lightingMood: "toxic_green_horror",
    sfxLabel: 'Whisper "ভুল হৃদয়..." + Violin Screech',
    voText:
      "অন্ধকার থেকে ঠান্ডা দুটি হাত চেপে ধরল শায়ানের গলা! কানে ভেসে এলো—'ভুল উত্তর!' আসল হৃদয় কোনটা ছিল? শায়ানের আত্মা কি আয়নায় বন্দি হয়ে যাবে? পার্ট-২ দেখতে এখনই ফলো করুন এবং আপনার উত্তর কমেন্টে জানান!",
    subtitleKeywords: [
      "ঠান্ডা দুটি হাত",
      "ভুল উত্তর!",
      "আসল হৃদয়",
      "আয়নায় বন্দি",
      "পার্ট-২",
    ],
    screenText: "WHICH HEART IS REAL? [BLACK] OR [RED]? PART 2 COMING!",
    beats: [
      {
        id: "s4-b1",
        startSec: 33,
        endSec: 36.2,
        expression: "shocked",
        gesture: "choked",
        eyeline: "away",
        bodyAction: "clutch_throat",
        mirrorAction: "green_glow_hands",
        cameraAction: "jitter_cut",
        spokenText: "অন্ধকার থেকে ঠান্ডা দুটি হাত চেপে ধরল শায়ানের গলা!",
        isWhisper: true,
        sfxCue: "violin_screech",
      },
      {
        id: "s4-b2",
        startSec: 36.2,
        endSec: 40.5,
        expression: "sad",
        gesture: "choked",
        eyeline: "mirror",
        bodyAction: "clutch_throat",
        mirrorAction: "green_glow_hands",
        cameraAction: "slow_push_in",
        spokenText: "কানে ভেসে এলো—'ভুল উত্তর!' আসল হৃদয় কোনটা ছিল?",
      },
      {
        id: "s4-b3",
        startSec: 40.5,
        endSec: 45,
        expression: "shocked",
        gesture: "warning",
        eyeline: "camera",
        bodyAction: "clutch_throat",
        mirrorAction: "green_glow_hands",
        cameraAction: "still",
        spokenText:
          "শায়ানের আত্মা কি আয়নায় বন্দি হয়ে যাবে? পার্ট-২ দেখতে এখনই ফলো করুন এবং আপনার উত্তর কমেন্টে জানান!",
      },
    ],
  },
];

export function parseScriptToScenes(
  rawScript: string,
  totalDurationSec = 45
): { title: string; genre: string; scenes: SeedSceneInput[] } {
  const lines = rawScript.split("\n").map((l) => l.trim());
  const titleLine = lines.find((l) => l.toLowerCase().startsWith("title:"));
  const title = titleLine
    ? titleLine.replace(/^title:\s*/i, "").trim()
    : "Custom 2D Cel-Shaded Episode";

  const genreLine = lines.find(
    (l) => l.startsWith("ধরণ:") || l.toLowerCase().startsWith("genre:")
  );
  const genre = genreLine
    ? genreLine.replace(/^(ধরণ:|genre:)\s*/i, "").split("|")[0].trim()
    : "Drama / Thriller";

  // Match [0:00 - 0:06] - Scene Title
  const blockRegex = /\[(\d+):(\d+)\s*[-–]\s*(\d+):(\d+)\]\s*[-–]?\s*(.*)/;
  const parsedScenes: SeedSceneInput[] = [];
  let current: SeedSceneInput | null = null;

  for (const line of lines) {
    const m = line.match(blockRegex);
    if (m) {
      if (current) parsedScenes.push(current);
      const startSec = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      const endSec = parseInt(m[3], 10) * 60 + parseInt(m[4], 10);
      const sceneTitle = m[5] || `Scene ${parsedScenes.length + 1}`;
      current = {
        orderIndex: parsedScenes.length + 1,
        title: sceneTitle,
        startSec,
        endSec: Math.max(endSec, startSec + 3),
        backgroundType:
          parsedScenes.length === 0
            ? "mirror_chamber"
            : parsedScenes.length === 1
              ? "ritual_circle_hearts"
              : parsedScenes.length === 2
                ? "brazier_deduction"
                : "green_mirror_climax",
        lightingMood: "dramatic_cel",
        sfxLabel: "Ambient + Story SFX",
        voText: "",
        subtitleKeywords: [],
        screenText: null,
        beats: [],
      };
    } else if (current) {
      if (line.startsWith("SFX:")) {
        current.sfxLabel = line.replace(/^SFX:\s*/i, "");
      } else if (line.startsWith("স্ক্রিন টেক্সট")) {
        current.screenText = line.replace(/^স্ক্রিন টেক্সট[^:]*:\s*/i, "");
      } else if (
        !line.startsWith("ভিজ্যুয়াল:") &&
        !line.startsWith("VO") &&
        line.length > 2
      ) {
        current.voText = current.voText ? `${current.voText} ${line}` : line;
      }
    }
  }
  if (current) parsedScenes.push(current);

  if (parsedScenes.length === 0) {
    const cleanText = rawScript.trim() || "একটি নতুন গল্প শুরু হলো।";
    return {
      title,
      genre,
      scenes: [
        {
          orderIndex: 1,
          title: "Scene 1 — Opening Beat",
          startSec: 0,
          endSec: totalDurationSec,
          backgroundType: "mirror_chamber",
          lightingMood: "dramatic_cel",
          sfxLabel: "Ambient Bed",
          voText: cleanText,
          subtitleKeywords: cleanText.split(/\s+/).slice(0, 3),
          screenText: null,
          beats: buildBeatsFromVo(cleanText, 0, totalDurationSec, 0),
        },
      ],
    };
  }

  // Build beats per scene from VO sentences
  parsedScenes.forEach((sc, idx) => {
    const vo = sc.voText.replace(/^"|"$/g, "").trim();
    sc.voText = vo || sc.title;
    const words = sc.voText.split(/\s+/).filter((w) => w.length > 2);
    sc.subtitleKeywords = words.filter((_, i) => i % 4 === 1).slice(0, 5);
    sc.beats = buildBeatsFromVo(sc.voText, sc.startSec, sc.endSec, idx);
  });

  return { title, genre, scenes: parsedScenes };
}

function inferBeatActing(text: string): {
  expression: ExpressionState;
  gesture: GestureType;
} {
  const t = text.toLowerCase();
  if (t.includes("হাস") || t.includes("সহজ") || t.includes("smile")) {
    return { expression: "happy", gesture: "joking" };
  }
  if (t.includes("ভয়") || t.includes("অন্ধকার") || t.includes("হাত") || t.includes("গলা")) {
    return { expression: "shocked", gesture: "fear" };
  }
  if (t.includes("ভাব") || t.includes("ধাঁধা") || t.includes("হৃদয়")) {
    return { expression: "thinking", gesture: "thinking" };
  }
  if (t.includes("রাগ") || t.includes("পাপ") || t.includes("ভুল")) {
    return { expression: "angry", gesture: "warning" };
  }
  if (t.includes("কান্না") || t.includes("বন্দি") || t.includes("দুঃখ")) {
    return { expression: "sad", gesture: "sadness" };
  }
  return { expression: "normal", gesture: "explaining" };
}

function buildBeatsFromVo(
  voText: string,
  startSec: number,
  endSec: number,
  sceneIdx: number
): StoryBeat[] {
  const chunks = voText
    .split(/[।!?\.]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const parts = chunks.length > 0 ? chunks : [voText];
  const dur = Math.max(1, endSec - startSec);
  const step = dur / parts.length;

  return parts.map((chunk, i) => {
    const { expression, gesture } = inferBeatActing(chunk);
    return {
      id: `custom-${sceneIdx}-${i}`,
      startSec: Number((startSec + i * step).toFixed(2)),
      endSec: Number((startSec + (i + 1) * step).toFixed(2)),
      expression,
      gesture,
      eyeline: i === parts.length - 1 ? "camera" : "mirror",
      bodyAction: i === 1 && sceneIdx === 2 ? "step_to_brazier" : "idle",
      cameraAction: i === parts.length - 1 ? "slow_push_in" : "still",
      spokenText: chunk,
    };
  });
}
