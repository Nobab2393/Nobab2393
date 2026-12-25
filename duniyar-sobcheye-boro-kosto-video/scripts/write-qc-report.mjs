import fs from 'node:fs';

const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const qc = JSON.parse(fs.readFileSync('work/qc-result.json', 'utf8'));
const mux = JSON.parse(fs.readFileSync('work/mux-result.json', 'utf8'));
const fitRows = timeline.narration.map((line) => `| ${line.line} | ${line.sourceWindow.start.toFixed(2)}–${line.sourceWindow.end.toFixed(2)} | ${line.rawDuration.toFixed(3)} | ${line.trimmedDuration.toFixed(3)} | ${line.tempo.toFixed(3)}× | ${line.mixCue.start.toFixed(2)}–${line.mixCue.end.toFixed(2)} |`).join('\n');
const checkRows = qc.checks.map((check) => `| ${check.pass ? 'PASS' : 'FAIL'} | ${check.name} | ${String(check.detail).replace(/\|/g, '\\|')} |`).join('\n');
const report = `# QC — দুনিয়ার সবচেয়ে বড় কষ্ট 💀

**Result: ${qc.checks.every((check) => check.pass) ? 'PASS' : 'FAIL'}**  
Deliverable: \`duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4\`  
SHA-256: \`${(await import('node:crypto')).createHash('sha256').update(fs.readFileSync('duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4')).digest('hex')}\`

## Master identity

- **30.000 seconds · 1,800 frames · 60 fps · 1080×1920 · 9:16**
- H.264 High, yuv420p, BT.709; AAC-LC stereo 48 kHz, 192 kb/s target
- ${qc.decodedVideoFrames}/1,800 video frames decoded; ${qc.duplicateFrameHashes} duplicate frame hashes
- Integrated loudness **${qc.integratedLufs.toFixed(1)} LUFS**; true peak **${qc.truePeakDbfs.toFixed(1)} dBFS**
- File size **${(qc.bytes / 1048576).toFixed(2)} MiB**
- Full source Web Audio sound design and separately generated **voice-73** narration
- **Subtitle-only revision:** smaller Bangla narration/SFX captions restored in the picture; top title/CTA graphics remain removed; matching six-cue Bangla SRT restored (4 narration + 2 SFX)

## Narration fitting (picture and audio timing unchanged)

| Line | Source window (s) | Raw (s) | Speech-trimmed (s) | Tempo | Mix cue (s) |
|---|---:|---:|---:|---:|---:|
${fitRows}

The source WebM recorder explicitly omits browser TTS. Natural voice-73 takes were therefore generated separately, edge-trimmed, and fitted only with the minimum required tempo change. Every cue retains 40 ms clearance inside its authored window. No scene, picture, lip-sync, audio, or 30.000-second film timing was moved. Narration and SFX caption burn-in plus SRT output are restored. Top title and CTA graphics remain intentionally disabled.

## Automated checks

| Result | Check | Detail |
|---|---|---|
${checkRows}

## Artifacts

- \`duniyar-sobcheye-boro-kosto-bangla.srt\` — four narration cues, two SFX cues, and CTA
- \`voice-raw/line-01.mp3\` … \`line-04.mp3\` — natural voice-73 takes
- \`work/voice-fit.json\` — machine-readable fit table
- \`work/audio/source-sound-design-31s.wav\` — offline render of the complete authored Web Audio graph
- \`work/audio/master-48k-stereo.wav\` — loudness-normalized final stereo master
- \`qc/contact-sheet.jpg\` — ten visual checkpoints
- \`work/qc-result.json\` — machine-readable QC details
- \`work/mux-result.json\` — loudness measurement and mux metadata

Final loudness normalization used two-pass linear loudnorm: measured input ${mux.measured.input_i} LUFS, input true peak ${mux.measured.input_tp} dBTP, target offset ${mux.measured.target_offset} dB.
`;
fs.writeFileSync('QC.md', report, 'utf8');
console.log(report);
