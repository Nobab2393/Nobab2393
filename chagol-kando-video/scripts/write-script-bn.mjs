import fs from "node:fs";

const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
let out = "# ১৫ লাখ টাকার ছাগল কাণ্ড — সম্পূর্ণ বাংলা স্ক্রিপ্ট\n\n";
out += "MAIN film-এর সাতটি দৃশ্য। নতুন natural-speed VO অনুযায়ী দৃশ্যগুলো পুনঃসময়বিন্যাস করা হয়েছে; কোনো সংলাপ ওভারল্যাপ করে না।\n\n";
for (let i = 0; i < timeline.scenes.length; i++) {
  const scene = timeline.scenes[i];
  const narration = timeline.audioSegments.find((segment) => segment.sceneIndex === i && segment.kind === "narration");
  out += `## দৃশ্য ${i + 1} — ${scene.title}\n\n`;
  out += `দৃশ্য: ${scene.start.toFixed(3)}–${scene.end.toFixed(3)} সেকেন্ড  \nন্যারেটর: ${narration.t0.toFixed(3)}–${narration.t1.toFixed(3)} সেকেন্ড\n\n`;
  out += `**ন্যারেটর:** ${scene.narration}\n\n`;
  if (scene.dialogue) {
    out += `**${scene.dialogue.character} (${scene.dialogue.at.toFixed(3)}–${scene.dialogue.until.toFixed(3)} সেকেন্ড):** ${scene.dialogue.text}\n\n`;
  }
  out += `**ক্যাপশন:**\n${scene.caption.replace("\n", "  \n")}\n\n`;
}
fs.writeFileSync("SCRIPT-BN.md", out);
console.log({ script: "SCRIPT-BN.md", duration: timeline.outputDuration });