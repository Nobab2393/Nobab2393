let p: Promise<void> | null = null;
/** Make sure the Bengali font is ready BEFORE the canvas draws subtitles */
export function loadFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!p) {
    p = (async () => {
      try {
        await Promise.all(
          ["600", "700", "800", "900"].map((w) => document.fonts.load(`${w} 40px "Noto Sans Bengali"`, "বাংলা ক্যারিয়ার ধ্বংস")),
        );
        await document.fonts.ready;
      } catch {
        /* fall back to system fonts */
      }
    })();
  }
  return p;
}
