import { useEffect, useRef, useState, type RefObject } from "react";
import type { CharacterId, MotionType, Scene } from "../data/project";
import {
  drawCharacter,
  renderScene,
  renderSheet,
  renderTest,
} from "../studio/renderer";

export function useStudioAssets(scenes: Scene[]) {
  const [background, setBackground] = useState<HTMLImageElement | null>(null);
  const [thumbnails, setThumbnails] = useState<string[]>([]);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setBackground(image);
    image.src = "/art/market-background.jpg";
  }, []);

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (!active) return;
      setThumbnails(
        scenes.map((scene, index) => {
          const canvas = document.createElement("canvas");
          canvas.width = 180;
          canvas.height = 320;
          const c = canvas.getContext("2d");
          if (c)
            renderScene(
              c,
              scene,
              index,
              scene.start + (scene.end - scene.start) * 0.2,
              { background, subtitles: false },
            );
          return canvas.toDataURL("image/jpeg", 0.83);
        }),
      );
    });
    return () => {
      active = false;
    };
  }, [background, scenes]);

  return { background, thumbnails };
}

interface SceneCanvasProps {
  scene: Scene;
  index: number;
  time: number;
  background: HTMLImageElement | null;
  subtitles?: boolean;
  safeArea?: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

export function SceneCanvas({
  scene,
  index,
  time,
  background,
  subtitles,
  safeArea,
  canvasRef,
}: SceneCanvasProps) {
  useEffect(() => {
    const c = canvasRef.current?.getContext("2d");
    if (c)
      renderScene(c, scene, index, time, { background, subtitles, safeArea });
  }, [scene, index, time, background, subtitles, safeArea, canvasRef]);

  useEffect(() => {
    document.fonts.ready.then(() => {
      const c = canvasRef.current?.getContext("2d");
      if (c)
        renderScene(c, scene, index, time, { background, subtitles, safeArea });
    });
  }, [background, canvasRef]); // Font loading must also repaint the first paused frame.

  return (
    <canvas
      ref={canvasRef}
      width={540}
      height={960}
      className="scene-canvas"
      aria-label={`Animated preview: ${scene.title}`}
    />
  );
}

export function CharacterPortrait({
  id,
  className = "",
}: {
  id: CharacterId;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 120, 120);
    c.fillStyle =
      id === "goat" ? "#c4ad83" : id === "ifat" ? "#bb8260" : "#789398";
    c.fillRect(0, 0, 120, 120);
    drawCharacter(
      c,
      id,
      id === "goat" ? 76 : 60,
      id === "goat" ? 406 : 389,
      1.28,
      0,
      { price: false, expression: id === "ifat" ? "Smug" : "Joy" },
    );
  }, [id]);
  return (
    <canvas
      className={`character-portrait ${className}`}
      ref={ref}
      width={120}
      height={120}
      aria-label={`${id} portrait`}
    />
  );
}

export function CharacterSheetCanvas({
  id,
  canvasRef,
}: {
  id: CharacterId;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  useEffect(() => {
    const draw = () => {
      const c = canvasRef.current?.getContext("2d");
      if (c) renderSheet(c, id);
    };
    draw();
    document.fonts.ready.then(draw);
  }, [id, canvasRef]);
  return (
    <canvas
      ref={canvasRef}
      width={1620}
      height={1170}
      className="character-sheet-canvas"
      aria-label={`${id} character sheet with front, side, back and four expressions`}
    />
  );
}

export function MovementCanvas({
  character,
  motion,
  speed,
  guides,
  playing,
  expression,
}: {
  character: CharacterId;
  motion: MotionType;
  speed: number;
  guides: boolean;
  playing: boolean;
  expression: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const options = useRef({
    character,
    motion,
    speed,
    guides,
    playing,
    expression,
  });
  options.current = { character, motion, speed, guides, playing, expression };
  useEffect(() => {
    let frame = 0,
      last = performance.now();
    const tick = (now: number) => {
      const o = options.current;
      if (o.playing)
        elapsed.current += Math.min((now - last) / 1000, 0.1) * o.speed;
      last = now;
      const c = ref.current?.getContext("2d");
      if (c)
        renderTest(
          c,
          o.character,
          o.motion,
          elapsed.current,
          o.guides,
          o.expression,
        );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <canvas
      ref={ref}
      width={1080}
      height={840}
      className="movement-canvas"
      aria-label={`${character} performing a ${motion.toLowerCase()} movement test`}
    />
  );
}
