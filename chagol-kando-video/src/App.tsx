import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Camera,
  Captions,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clapperboard,
  Clock3,
  CloudCheck,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderClosed,
  Images,
  Info,
  Keyboard,
  Layers3,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Maximize,
  Menu,
  Mic2,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Palette,
  PanelRightClose,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat2,
  ScanLine,
  Settings2,
  Share2,
  ShieldCheck,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Type,
  Upload,
  UsersRound,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CharacterPortrait,
  CharacterSheetCanvas,
  MovementCanvas,
  SceneCanvas,
  useStudioAssets,
} from "./components/StudioCanvas";
import {
  characters,
  initialScenes,
  sceneAtTime,
  timecode,
  type CharacterId,
  type MotionType,
  type Scene,
  type SceneSettings,
  type StudioTab,
} from "./data/project";
import {
  canRecord,
  downloadBlob,
  downloadCanvas,
  exportVideo,
} from "./studio/export";
import { renderScene } from "./studio/renderer";

const STORAGE_KEY = "celio-goat-studio-v1";
const TAB_ORDER: StudioTab[] = [
  "storyboard",
  "characters",
  "movement",
  "script",
];
type ModalName =
  | "share"
  | "export"
  | "projects"
  | "assets"
  | "guide"
  | "settings"
  | "brief"
  | "new-scene"
  | "rename"
  | null;
type ExportKind = "video" | "still" | "project";

let scrollLocks = 0;
let originalOverflow = "";
function lockBodyScroll() {
  if (scrollLocks === 0) originalOverflow = document.body.style.overflow;
  scrollLocks += 1;
  document.body.style.overflow = "hidden";
  return () => {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) document.body.style.overflow = originalOverflow;
  };
}

function isProject(
  value: unknown,
): value is { title: string; scenes: Scene[] } {
  if (!value || typeof value !== "object") return false;
  const project = value as { title: unknown; scenes: unknown };
  if (
    typeof project.title !== "string" ||
    !project.title.trim() ||
    project.title.length > 100 ||
    !Array.isArray(project.scenes) ||
    !project.scenes.length ||
    project.scenes.length > 50
  )
    return false;
  return project.scenes.every(
    (entry: unknown, index: number, all: unknown[]) => {
      if (!entry || typeof entry !== "object") return false;
      const scene = entry as Scene;
      return (
        typeof scene.id === "string" &&
        typeof scene.title === "string" &&
        typeof scene.narration === "string" &&
        typeof scene.direction === "string" &&
        typeof scene.caption === "string" &&
        typeof scene.location === "string" &&
        typeof scene.act === "string" &&
        Number.isFinite(scene.start) &&
        Number.isFinite(scene.end) &&
        scene.end > scene.start &&
        scene.end <= 600 &&
        scene.start === (index === 0 ? 0 : (all[index - 1] as Scene).end) &&
        !!scene.settings &&
        typeof scene.settings.expression === "string" &&
        ["Slow push-in", "Locked wide", "Gentle tracking"].includes(
          scene.settings.camera,
        ) &&
        ["Golden sunlight", "Cool daylight", "Warm interior"].includes(
          scene.settings.lighting,
        ) &&
        Number.isFinite(scene.settings.intensity) &&
        scene.settings.intensity >= 0 &&
        scene.settings.intensity <= 100 &&
        ["ambient", "blinking", "gestures"].every(
          (key) =>
            typeof scene.settings[key as keyof SceneSettings] === "boolean",
        ) &&
        (!scene.dialogue ||
          (typeof scene.dialogue.text === "string" &&
            typeof scene.dialogue.character === "string" &&
            Number.isFinite(scene.dialogue.at) &&
            Number.isFinite(scene.dialogue.until)))
      );
    },
  );
}

function getSavedProject(): { title: string; scenes: Scene[] } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return isProject(saved) ? saved : null;
  } catch {
    return null;
  }
}

function IconButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  disabled = false,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`icon-button ${active ? "is-active" : ""} ${className}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
    >
      <Icon size={17} strokeWidth={1.7} />
    </button>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`toggle ${checked ? "is-on" : ""}`}
    >
      <span />
    </button>
  );
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-symbol">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="m6 11 10-6 10 6v11l-10 6-10-6V11Z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="m6 11 10 6 10-6M16 17v11M11 8l10 6"
            stroke="currentColor"
            strokeWidth="2.2"
          />
        </svg>
      </span>
      <span className="brand-word">
        celio<span>.</span>
      </span>
    </div>
  );
}

function Modal({
  open,
  title,
  eyebrow,
  children,
  onClose,
  wide = false,
}: {
  open: boolean;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const unlockScroll = lockBodyScroll();
    const previous = document.activeElement as HTMLElement | null;
    const timer = setTimeout(
      () =>
        ref.current
          ?.querySelector<HTMLElement>("button, input, select, textarea")
          ?.focus(),
      60,
    );
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const items = ref.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      );
      if (!items?.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", keydown);
      unlockScroll();
      previous?.focus();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className={`modal ${wide ? "modal-wide" : ""}`}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            <div className="modal-heading">
              <div>
                {eyebrow && <div className="eyebrow">{eyebrow}</div>}
                <h2 id="modal-title">{title}</h2>
              </div>
              <IconButton icon={X} label="Close dialog" onClick={onClose} />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const [saved] = useState(getSavedProject);
  const [title, setTitle] = useState(saved?.title ?? "The 15 Lakh Goat Affair");
  const [scenes, setScenes] = useState<Scene[]>(saved?.scenes ?? initialScenes);
  const [tab, setTab] = useState<StudioTab>("storyboard");
  const [selected, setSelected] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [subtitles, setSubtitles] = useState(true);
  const [safeArea, setSafeArea] = useState(false);
  const [inspector, setInspector] = useState(true);
  const [mobileInspector, setMobileInspector] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const [inspectorTab, setInspectorTab] = useState<"scene" | "style">("scene");
  const [modal, setModal] = useState<ModalName>(null);
  const [toast, setToast] = useState("");
  const [saveStatus, setSaveStatus] = useState("All changes saved");
  const [mobileNav, setMobileNav] = useState(false);
  const [character, setCharacter] = useState<CharacterId>("goat");
  const [testMotion, setTestMotion] = useState<MotionType>("Walk");
  const [testPlaying, setTestPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [testSpeed, setTestSpeed] = useState(1);
  const [testGuides, setTestGuides] = useState(false);
  const [testExpression, setTestExpression] = useState("Joy");
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [snap, setSnap] = useState(true);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioName, setAudioName] = useState("");
  const [audioDragging, setAudioDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportKind, setExportKind] = useState<ExportKind>("video");
  const [exportScope, setExportScope] = useState<"scene" | "film">("scene");
  const [exportProgress, setExportProgress] = useState(0);
  const [exportState, setExportState] = useState<
    "idle" | "rendering" | "complete"
  >("idle");
  const [exportError, setExportError] = useState("");
  const [exportResult, setExportResult] = useState<{
    blob: Blob;
    extension: string;
  } | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [newSceneTitle, setNewSceneTitle] = useState("One last look");
  const [newSceneDuration, setNewSceneDuration] = useState(6);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sheetRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const projectInput = useRef<HTMLInputElement>(null);
  const timeRef = useRef(0);
  const sceneEndRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const { background, thumbnails } = useStudioAssets(scenes);
  const currentScene = scenes[Math.min(selected, scenes.length - 1)];
  const totalDuration = scenes[scenes.length - 1].end;
  const currentCharacter = characters.find((c) => c.id === character)!;
  const narrationSeconds = Math.ceil(
    currentScene.narration.trim().split(/\s+/).length / 2.8,
  );

  useEffect(() => {
    if (mobileInspector) return lockBodyScroll();
  }, [mobileInspector]);

  useEffect(() => {
    setSaveStatus("Saving changes...");
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, scenes }));
        setSaveStatus("All changes saved");
      } catch {
        setSaveStatus("Saved for this session");
      }
    }, 650);
    document.title = `${title} - Celio Studio`;
    return () => clearTimeout(timer);
  }, [title, scenes]);

  useEffect(() => {
    if (!location.hash.startsWith("#project=")) return;
    try {
      const snapshot = JSON.parse(
        decodeURIComponent(escape(atob(location.hash.slice(9)))),
      );
      if (isProject(snapshot)) {
        setTitle(snapshot.title);
        setScenes(snapshot.scenes);
        setToast(
          "Shared project snapshot opened. Your edits are saved on this device.",
        );
      } else
        setToast(
          "This project link is not a valid Celio project. Your local project is safe.",
        );
    } catch {
      setToast(
        "This project link could not be opened. Your local project is safe.",
      );
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4400);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    timeRef.current = time;
  }, [time]);
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      previous = performance.now(),
      accumulator = 0;
    const tick = (now: number) => {
      accumulator += Math.min((now - previous) / 1000, 0.15);
      previous = now;
      if (accumulator >= 1 / 60) {
        let next = timeRef.current + accumulator;
        accumulator = 0;
        if (sceneEndRef.current !== null && next >= sceneEndRef.current) {
          next = sceneEndRef.current - 0.001;
          sceneEndRef.current = null;
          setPlaying(false);
        }
        if (next >= totalDuration) {
          if (loop) {
            next = 0;
            if (audioRef.current) audioRef.current.currentTime = 0;
          } else {
            next = totalDuration - 0.001;
            setPlaying(false);
          }
        }
        timeRef.current = next;
        setTime(next);
        const nextScene = sceneAtTime(scenes, next);
        if (nextScene >= 0) setSelected(nextScene);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, totalDuration, loop, scenes]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    audio.muted = muted;
    if (playing) {
      audio.currentTime = timeRef.current;
      void audio
        .play()
        .catch(() =>
          setToast(
            "Your browser could not play this audio file. Try an MP3 or WAV.",
          ),
        );
    } else audio.pause();
  }, [playing, muted, audioUrl]);

  const seek = useCallback(
    (next: number) => {
      const safe = Math.max(0, Math.min(next, totalDuration - 0.001));
      timeRef.current = safe;
      setTime(safe);
      const index = sceneAtTime(scenes, safe);
      if (index >= 0) setSelected(index);
      if (audioRef.current && audioUrl) audioRef.current.currentTime = safe;
    },
    [scenes, totalDuration, audioUrl],
  );
  const selectScene = (index: number) => {
    sceneEndRef.current = null;
    setSelected(index);
    seek(scenes[index].start);
    setPlaying(false);
  };
  const scrubTimeline = (clientX: number, element: HTMLElement) => {
    const bounds = element.getBoundingClientRect();
    let next = ((clientX - bounds.left) / bounds.width) * totalDuration;
    if (snap) {
      const boundary = scenes.find(
        (scene) => Math.abs(scene.start - next) < totalDuration / 100,
      );
      if (boundary) next = boundary.start;
    }
    seek(next);
  };
  const togglePlayback = useCallback(() => {
    sceneEndRef.current = null;
    if (timeRef.current >= totalDuration - 0.08) seek(0);
    setPlaying((value) => !value);
  }, [seek, totalDuration]);
  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (stageRef.current?.requestFullscreen)
      void stageRef.current
        .requestFullscreen()
        .catch(() =>
          setToast("Fullscreen is unavailable in this browser window."),
        );
  }, []);
  const closeModal = useCallback(() => {
    abortRef.current?.abort();
    setModal(null);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const element = event.target as HTMLElement;
      if (event.key === "Escape") setMobileInspector(false);
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName) ||
        element.isContentEditable ||
        element.closest('[role="slider"]') ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        modal
      )
        return;
      if (event.code === "Space") {
        if (
          element.closest("button, a") ||
          (tab !== "storyboard" && tab !== "movement")
        )
          return;
        event.preventDefault();
        if (tab === "movement") setTestPlaying((v) => !v);
        else togglePlayback();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        seek(timeRef.current + 1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        seek(timeRef.current - 1);
      }
      if (event.key.toLowerCase() === "m") setMuted((v) => !v);
      if (event.key.toLowerCase() === "c") setSubtitles((v) => !v);
      if (event.key.toLowerCase() === "f") fullscreen();
      if (event.key === "?") setModal("guide");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlayback, seek, fullscreen, modal, tab]);

  const updateScene = (patch: Partial<Scene>) =>
    setScenes((all) =>
      all.map((scene, i) => (i === selected ? { ...scene, ...patch } : scene)),
    );
  const updateSettings = (patch: Partial<SceneSettings>) =>
    updateScene({ settings: { ...currentScene.settings, ...patch } });
  const changeTab = (next: StudioTab) => {
    setPlaying(false);
    setTab(next);
    setMobileNav(false);
  };
  const openExport = () => {
    setExportState("idle");
    setExportProgress(0);
    setExportError("");
    setExportResult(null);
    setPlaying(false);
    setModal("export");
  };
  const openRename = () => {
    setDraftTitle(title);
    setModal("rename");
  };
  const projectFile = () =>
    new Blob(
      [
        JSON.stringify(
          {
            studio: "Celio",
            version: 1,
            title,
            format: { width: 1080, height: 1920, fps: 60, language: "bn" },
            scenes,
            transparency:
              "AI-assisted satirical reconstruction. Character and event depictions are dramatized.",
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );

  const handleExport = async () => {
    if (exportKind === "still") {
      const frame = document.createElement("canvas");
      frame.width = 540;
      frame.height = 960;
      const c = frame.getContext("2d");
      if (c) {
        renderScene(c, currentScene, selected, time, {
          background,
          subtitles,
          safeArea,
        });
        downloadCanvas(frame, "celio-goat-affair-frame.png");
        setToast("Your frame was downloaded as a PNG.");
      }
      setModal(null);
      return;
    }
    if (exportKind === "project") {
      downloadBlob(projectFile(), "celio-goat-affair.project.json");
      setToast("Your editable project file was downloaded.");
      setModal(null);
      return;
    }
    setExportState("rendering");
    setExportError("");
    setExportProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await exportVideo({
        scenes,
        selectedScene: selected,
        wholeFilm: exportScope === "film",
        background,
        subtitles,
        audioUrl,
        signal: controller.signal,
        onProgress: setExportProgress,
      });
      setExportResult(result);
      setExportState("complete");
      downloadBlob(result.blob, `celio-goat-affair.${result.extension}`);
    } catch (error) {
      setExportState("idle");
      if (error instanceof Error && error.name !== "AbortError")
        setExportError(error.message);
    } finally {
      abortRef.current = null;
    }
  };
  const copyShareLink = async () => {
    const payload = btoa(
      unescape(encodeURIComponent(JSON.stringify({ title, scenes }))),
    );
    try {
      await navigator.clipboard.writeText(
        `${location.origin}${location.pathname}#project=${payload}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setToast(
        "Clipboard access is unavailable. Download the project file to share it instead.",
      );
    }
  };
  const uploadAudio = (file?: File) => {
    if (!file) return;
    if (file.size > 75 * 1024 * 1024) {
      setToast("Please choose an audio file smaller than 75 MB.");
      return;
    }
    if (!file.type.startsWith("audio/")) {
      setToast("Please choose an audio file, such as MP3, WAV, or OGG.");
      return;
    }
    setPlaying(false);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    setToast(
      "Voice track attached. It will play with your preview and be included in video exports.",
    );
  };
  const importProject = async (file?: File) => {
    if (!file) return;
    if (file.size > 2_000_000) {
      setToast("Project files must be smaller than 2 MB.");
      return;
    }
    try {
      const project: unknown = JSON.parse(await file.text());
      if (!isProject(project)) throw new Error("Invalid project");
      setPlaying(false);
      setTitle(project.title);
      setScenes(project.scenes);
      setSelected(0);
      setTime(0);
      timeRef.current = 0;
      setAudioUrl("");
      setAudioName("");
      setModal(null);
      setTab("storyboard");
      setToast(
        "Project opened. Reattach a voice track if your project needs one.",
      );
    } catch {
      setToast(
        "That file could not be opened. Choose a valid Celio project JSON file.",
      );
    }
  };
  const downloadScript = () => {
    const script = `${title}\n১৫ লাখ টাকার ছাগল কাণ্ড\nBangla / 9:16 / 60 fps / AI-assisted satire\n\n${scenes.map((scene, i) => `${String(i + 1).padStart(2, "0")} / ${scene.title}\n${timecode(scene.start)} - ${timecode(scene.end)}\n\nDIRECTION\n${scene.direction}\n\nNARRATION\n${scene.narration}${scene.dialogue ? `\n\nDIALOGUE / ${scene.dialogue.character} / ${timecode(scene.dialogue.at)}\n${scene.dialogue.text}` : ""}\n\n`).join("---\n\n")}`;
    downloadBlob(
      new Blob([script], { type: "text/plain;charset=utf-8" }),
      "celio-goat-affair-script.txt",
    );
  };
  const addScene = () => {
    if (scenes.length >= 50 || totalDuration + newSceneDuration > 600) {
      setToast(
        "This studio supports up to 50 scenes and 10 minutes per project.",
      );
      return;
    }
    const next = {
      ...initialScenes[5],
      id: `scene-${Date.now()}`,
      title: newSceneTitle.trim() || "One last look",
      start: totalDuration,
      end: totalDuration + newSceneDuration,
      act: "OUTRO",
      settings: { ...initialScenes[5].settings },
    };
    setScenes((all) => [...all, next]);
    setSelected(scenes.length);
    setTime(totalDuration);
    timeRef.current = totalDuration;
    setModal(null);
    setToast("A new market outro was added to the timeline.");
  };

  const renderSceneList = () => (
    <aside className="scenes-panel">
      <div className="section-label">
        <span>
          SCENES{" "}
          <span className="quiet-count">
            {String(scenes.length).padStart(2, "0")}
          </span>
        </span>
        <IconButton
          icon={Plus}
          label="Add a scene"
          onClick={() => setModal("new-scene")}
        />
      </div>
      <div className="scene-list">
        {scenes.map((scene, i) => (
          <button
            key={scene.id}
            className={`scene-item ${i === selected ? "selected" : ""}`}
            onClick={() => selectScene(i)}
          >
            <div className="scene-thumbnail">
              {thumbnails[i] ? (
                <img src={thumbnails[i]} alt="" />
              ) : (
                <div className="thumbnail-placeholder" />
              )}
              <span>{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="scene-item-copy">
              <span className="scene-time">
                {timecode(scene.start)} <span>-</span> {timecode(scene.end)}
              </span>
              <span className="scene-name">{scene.title}</span>
              <span className="scene-act">{scene.act.toLowerCase()}</span>
            </div>
            {i === selected && <span className="selected-dot" />}
          </button>
        ))}
      </div>
      <div className="scene-list-bottom">
        <CheckCheck size={14} />
        <span>A little chaos. All in order.</span>
      </div>
    </aside>
  );
  const renderCastList = () => (
    <aside className="scenes-panel cast-panel">
      <div className="section-label">
        <span>
          YOUR CAST <span className="quiet-count">03</span>
        </span>
        <LockKeyhole size={13} />
      </div>
      {characters.map((c) => (
        <button
          className={`cast-item ${character === c.id ? "selected" : ""}`}
          key={c.id}
          onClick={() => setCharacter(c.id)}
        >
          <CharacterPortrait id={c.id} />
          <span>
            <strong>{c.name}</strong>
            <small>{c.role}</small>
          </span>
          {character === c.id && <span className="selected-dot" />}
        </button>
      ))}
      <div className="cast-continuity">
        <ShieldCheck size={19} />
        <strong>Same cast. Every frame.</strong>
        <p>
          Design, proportions, and colors stay consistent across your story.
        </p>
      </div>
    </aside>
  );

  const renderTimeline = () => (
    <section className="timeline-section" aria-label="Film timeline">
      <div className="timeline-toolbar">
        <div className="timeline-title">
          <Layers3 size={16} />
          <h3>Timeline</h3>
          <span>{scenes.length} scenes</span>
        </div>
        <div className="timeline-tools">
          <button
            className={`text-tool snap-tool ${snap ? "active" : ""}`}
            onClick={() => setSnap((v) => !v)}
            title="Snap the playhead to nearby scene boundaries"
          >
            <MousePointer2 size={13} />
            Snap
          </button>
          <span className="toolbar-divider" />
          <IconButton
            icon={Minus}
            label="Zoom timeline out"
            disabled={timelineZoom <= 1}
            onClick={() => setTimelineZoom((v) => Math.max(1, v - 0.5))}
          />
          <input
            className="timeline-zoom"
            aria-label="Timeline zoom"
            type="range"
            min="1"
            max="3"
            step="0.5"
            value={timelineZoom}
            onChange={(e) => setTimelineZoom(Number(e.target.value))}
          />
          <IconButton
            icon={Plus}
            label="Zoom timeline in"
            disabled={timelineZoom >= 3}
            onClick={() => setTimelineZoom((v) => Math.min(3, v + 0.5))}
          />
          <button className="fit-button" onClick={() => setTimelineZoom(1)}>
            Fit
          </button>
        </div>
      </div>
      <div className="timeline-scroll">
        <div
          className="timeline-inner"
          style={{ minWidth: `${timelineZoom * 100}%` }}
        >
          <div className="track-labels">
            <div />
            <span>
              <Film size={13} />
              Video
              <LockKeyhole size={10} />
            </span>
            <span>
              <AudioLines size={13} />
              VO guide
              <IconButton
                icon={muted ? VolumeX : Volume2}
                label={muted ? "Unmute audio" : "Mute audio"}
                onClick={() => setMuted((v) => !v)}
              />
            </span>
            <span>
              <Type size={13} />
              Captions
              <IconButton
                icon={subtitles ? Eye : EyeOff}
                label={subtitles ? "Hide captions" : "Show captions"}
                onClick={() => setSubtitles((v) => !v)}
              />
            </span>
          </div>
          <div className="tracks">
            <div
              className="timeline-ruler"
              role="slider"
              tabIndex={0}
              aria-label="Timeline playhead"
              aria-valuemin={0}
              aria-valuemax={totalDuration}
              aria-valuenow={Math.floor(time)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  seek(time + 1);
                }
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  seek(time - 1);
                }
              }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                scrubTimeline(event.clientX, event.currentTarget);
              }}
              onPointerMove={(event) => {
                if (event.buttons & 1)
                  scrubTimeline(event.clientX, event.currentTarget);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onClick={(event) =>
                scrubTimeline(event.clientX, event.currentTarget)
              }
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i}>{timecode((totalDuration * i) / 8)}</span>
              ))}
            </div>
            <div className="video-track">
              {scenes.map((scene, i) => (
                <button
                  key={scene.id}
                  title={`${scene.title} (${timecode(scene.start)})`}
                  className={`timeline-clip ${i === selected ? "selected" : ""}`}
                  style={{
                    width: `${((scene.end - scene.start) / totalDuration) * 100}%`,
                    backgroundImage: thumbnails[i]
                      ? `linear-gradient(0deg, #171b1a99, #171b1a20), url("${thumbnails[i]}")`
                      : undefined,
                    backgroundColor: scene.color,
                  }}
                  onClick={() => selectScene(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {scene.end - scene.start > 10 && (
                    <strong>{scene.title}</strong>
                  )}
                </button>
              ))}
            </div>
            <button
              className={`audio-track ${muted ? "track-muted" : ""}`}
              onClick={() => {
                if (!audioUrl) changeTab("script");
                else setMuted((v) => !v);
              }}
              title={
                audioUrl
                  ? "Toggle voice-over audio"
                  : "Attach your Bangla voice-over"
              }
            >
              <svg
                viewBox="0 0 1000 26"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {Array.from({ length: 200 }, (_, i) => {
                  const height =
                    3 + Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.41)) * 19;
                  return (
                    <line
                      key={i}
                      x1={i * 5 + 2}
                      x2={i * 5 + 2}
                      y1={13 - height / 2}
                      y2={13 + height / 2}
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  );
                })}
              </svg>
              <span>
                <Mic2 size={11} />
                {audioName || "Bangla narration · timing guide"}
              </span>
            </button>
            <div className={`caption-track ${subtitles ? "" : "track-muted"}`}>
              {scenes.map((scene, i) => (
                <button
                  key={scene.id}
                  style={{
                    width: `${((scene.end - scene.start) / totalDuration) * 100}%`,
                  }}
                  onClick={() => selectScene(i)}
                  title={scene.caption}
                >
                  {scene.caption.replace("\n", " ")}
                </button>
              ))}
            </div>
            <div
              className="timeline-cursor"
              style={{ left: `${(time / totalDuration) * 100}%` }}
            >
              <span />
              <i />
            </div>
          </div>
        </div>
      </div>
      <div className="timeline-footer">
        <span>
          <Smartphone size={11} />
          1080 x 1920
          <span className="dot-separator" />
          60 fps
          <span className="dot-separator" />
          Bangla
        </span>
        <button onClick={() => setModal("guide")}>
          <Keyboard size={12} />
          Keyboard shortcuts<span className="keycap">?</span>
        </button>
      </div>
    </section>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        {mobileInspector && (
          <button
            className="inspector-mobile-scrim"
            aria-label="Close mobile direction panel"
            onClick={() => setMobileInspector(false)}
          />
        )}
        <AnimatePresence>
          {mobileNav && (
            <motion.div
              className="mobile-nav-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNav(false)}
            />
          )}
        </AnimatePresence>
        <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
          <a
            href="#"
            className="brand-link"
            aria-label="Celio studio home"
            onClick={(e) => {
              e.preventDefault();
              changeTab("storyboard");
            }}
          >
            <Brand />
          </a>
          <button
            className="workspace-picker"
            onClick={() => setModal("settings")}
          >
            <span className="workspace-avatar">C</span>
            <span>
              Creator workspace<small>Personal workspace</small>
            </span>
            <ChevronDown size={13} />
          </button>
          <div className="sidebar-group">
            <span className="sidebar-label">WORKSPACE</span>
            <button
              className={`sidebar-link ${!modal || modal === "export" || modal === "share" ? "active" : ""}`}
              onClick={() => changeTab("storyboard")}
            >
              <Clapperboard size={18} />
              Animation studio
              <span className="nav-active-dot" />
            </button>
            <button
              className={`sidebar-link ${modal === "projects" ? "active" : ""}`}
              onClick={() => setModal("projects")}
            >
              <FolderClosed size={18} />
              My projects<span className="nav-count">1</span>
            </button>
            <button
              className={`sidebar-link ${modal === "assets" ? "active" : ""}`}
              onClick={() => setModal("assets")}
            >
              <Images size={18} />
              Asset library
            </button>
          </div>
          <div className="sidebar-group project-files">
            <span className="sidebar-label">PROJECT FILES</span>
            <button className="sidebar-link" onClick={() => setModal("brief")}>
              <FileText size={17} />
              Production brief
            </button>
            <button
              className={`sidebar-link ${tab === "characters" ? "sub-active" : ""}`}
              onClick={() => changeTab("characters")}
            >
              <UsersRound size={17} />
              Character bible
              <span className="small-check">
                <Check size={11} />
              </span>
            </button>
            <button
              className={`sidebar-link ${tab === "script" ? "sub-active" : ""}`}
              onClick={() => changeTab("script")}
            >
              <AudioLines size={17} />
              Script & audio
            </button>
          </div>
          <div className="sidebar-bottom">
            <button className="studio-guide" onClick={() => setModal("guide")}>
              <span className="guide-icon">
                <Sparkles size={19} />
              </span>
              <span>
                A little studio magic<small>Make yourself at home.</small>
              </span>
              <ArrowUpRight size={14} />
            </button>
            <div className="sidebar-help">
              <button onClick={() => setModal("guide")}>
                <CircleHelp size={16} />
                Help & shortcuts
              </button>
              <IconButton
                icon={Settings2}
                label="Workspace settings"
                onClick={() => setModal("settings")}
              />
            </div>
            <button
              className="account-button"
              onClick={() => setModal("settings")}
            >
              <span className="account-avatar">C</span>
              <span>
                Your workspace<small>Creator plan</small>
              </span>
              <MoreHorizontal size={16} />
            </button>
          </div>
        </aside>
        <main className="main-shell">
          <header className="topbar">
            <div className="breadcrumbs">
              <IconButton
                icon={Menu}
                label="Open navigation"
                onClick={() => setMobileNav((v) => !v)}
                className="mobile-menu"
              />
              <span>Workspace</span>
              <ChevronRight size={12} />
              <button onClick={() => setModal("projects")}>Projects</button>
              <ChevronRight size={12} />
              <strong>Goat affair</strong>
            </div>
            <div className="topbar-actions">
              <span className="save-status">
                <CloudCheck size={15} />
                {saveStatus}
              </span>
              <span className="topbar-divider" />
              <button
                className="button button-secondary share-button"
                onClick={() => {
                  setCopied(false);
                  setModal("share");
                }}
              >
                <Share2 size={14} />
                Share
              </button>
              <button className="button button-primary" onClick={openExport}>
                Export film
                <ArrowUpRight size={15} />
              </button>
            </div>
          </header>
          <section className="project-heading">
            <div>
              <div className="eyebrow project-eyebrow">
                <span />
                EPISODE 01 <span className="eyebrow-divider">/</span>
                <span className="draft-label">IN THE MAKING</span>
              </div>
              <button className="project-title" onClick={openRename}>
                <h1>{title}</h1>
                <Pencil size={15} />
              </button>
              <p>
                <span lang="bn">১৫ লাখ টাকার ছাগল কাণ্ড</span>
                <span className="subtitle-divider" />A small goat. A very big
                downfall.
              </p>
            </div>
            <div className="project-format">
              <button
                className="style-selector"
                onClick={() => {
                  setInspector(true);
                  setInspectorTab("style");
                  changeTab("storyboard");
                  if (window.innerWidth <= 1070) setMobileInspector(true);
                }}
              >
                <span className="style-spark">
                  <Sparkles size={14} />
                </span>
                2D Cel-Shaded
                <ChevronDown size={12} />
              </button>
              <span>
                <Smartphone size={12} />
                9:16
                <span className="dot-separator" />
                <Clock3 size={12} />
                {timecode(totalDuration)}
                <span className="dot-separator" />
                Bangla
              </span>
            </div>
          </section>
          <div className="workflow-nav">
            <div
              className="workflow-tabs"
              role="tablist"
              aria-label="Production stage"
            >
              {(
                [
                  {
                    id: "storyboard",
                    label: "Storyboard",
                    icon: Layers3,
                    count: String(scenes.length).padStart(2, "0"),
                  },
                  {
                    id: "characters",
                    label: "Character sheets",
                    icon: UsersRound,
                    count: "03",
                  },
                  { id: "movement", label: "Movement test", icon: Activity },
                  { id: "script", label: "Script & audio", icon: FileText },
                ] as {
                  id: StudioTab;
                  label: string;
                  icon: LucideIcon;
                  count?: string;
                }[]
              ).map((item) => (
                <button
                  key={item.id}
                  id={`studio-tab-${item.id}`}
                  role="tab"
                  aria-selected={tab === item.id}
                  aria-controls="studio-workspace-panel"
                  tabIndex={tab === item.id ? 0 : -1}
                  className={tab === item.id ? "active" : ""}
                  onClick={() => changeTab(item.id)}
                  onKeyDown={(event) => {
                    if (
                      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                        event.key,
                      )
                    )
                      return;
                    event.preventDefault();
                    event.stopPropagation();
                    const current = TAB_ORDER.indexOf(item.id);
                    const next =
                      event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? TAB_ORDER.length - 1
                          : (current +
                              (event.key === "ArrowRight" ? 1 : -1) +
                              TAB_ORDER.length) %
                            TAB_ORDER.length;
                    changeTab(TAB_ORDER[next]);
                    requestAnimationFrame(() =>
                      document
                        .getElementById(`studio-tab-${TAB_ORDER[next]}`)
                        ?.focus(),
                    );
                  }}
                >
                  <item.icon size={15} />
                  <span>{item.label}</span>
                  {item.count && <small>{item.count}</small>}
                  {tab === item.id && (
                    <motion.span
                      layoutId="tab-underline"
                      className="tab-underline"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
            <div className="workflow-right">
              <span className="preview-status">
                <i />
                Preview ready
              </span>
              <IconButton
                icon={PanelRightClose}
                label={
                  inspector ? "Hide direction panel" : "Show direction panel"
                }
                active={!inspector}
                onClick={() => setInspector((v) => !v)}
              />
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              id="studio-workspace-panel"
              role="tabpanel"
              aria-labelledby={`studio-tab-${tab}`}
              className="tab-content"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.17 }}
            >
              {tab === "storyboard" && (
                <>
                  <div
                    className={`workbench ${inspector ? "" : "inspector-hidden"}`}
                  >
                    {renderSceneList()}
                    <section className="preview-panel" ref={stageRef}>
                      <div className="preview-heading">
                        <div>
                          <span>
                            SCENE {String(selected + 1).padStart(2, "0")}
                          </span>
                          <strong>{currentScene.title}</strong>
                        </div>
                        <div>
                          <IconButton
                            icon={ScanLine}
                            label={
                              safeArea
                                ? "Hide safe area guides"
                                : "Show safe area guides"
                            }
                            active={safeArea}
                            onClick={() => setSafeArea((v) => !v)}
                          />
                          <button
                            className="preview-fit"
                            title="Toggle fit and 120% zoom"
                            onClick={() =>
                              setPreviewScale((v) => (v === 1 ? 1.2 : 1))
                            }
                          >
                            {previewScale === 1 ? "Fit" : "120%"}
                            <ChevronDown size={11} />
                          </button>
                        </div>
                      </div>
                      <div className="preview-stage">
                        <div className="stage-format">
                          9:16 <span>/</span> 1080 x 1920
                        </div>
                        <div className="stage-cross stage-cross-tl" />
                        <div className="stage-cross stage-cross-br" />
                        <div
                          className="video-surface"
                          style={{ transform: `scale(${previewScale})` }}
                        >
                          <SceneCanvas
                            scene={currentScene}
                            index={selected}
                            time={time}
                            background={background}
                            subtitles={subtitles}
                            safeArea={safeArea}
                            canvasRef={canvasRef}
                          />
                        </div>
                        <span className="stage-note">
                          <span />
                          CELIO PREVIEW
                        </span>
                      </div>
                      <div className="player-controls">
                        <div className="transport">
                          <IconButton
                            icon={SkipBack}
                            label="Previous scene"
                            disabled={selected === 0}
                            onClick={() =>
                              selectScene(Math.max(0, selected - 1))
                            }
                          />
                          <button
                            className="play-button"
                            onClick={togglePlayback}
                            aria-label={playing ? "Pause film" : "Play film"}
                          >
                            {playing ? (
                              <Pause size={15} fill="currentColor" />
                            ) : (
                              <Play size={15} fill="currentColor" />
                            )}
                          </button>
                          <IconButton
                            icon={SkipForward}
                            label="Next scene"
                            disabled={selected === scenes.length - 1}
                            onClick={() =>
                              selectScene(
                                Math.min(scenes.length - 1, selected + 1),
                              )
                            }
                          />
                          <span className="player-time">
                            {timecode(time)}
                            <span>/ {timecode(totalDuration)}</span>
                          </span>
                        </div>
                        <div className="player-options">
                          <IconButton
                            icon={Repeat2}
                            label={loop ? "Disable looping" : "Loop film"}
                            active={loop}
                            onClick={() => setLoop((v) => !v)}
                          />
                          <IconButton
                            icon={muted ? VolumeX : Volume2}
                            label={muted ? "Unmute film" : "Mute film"}
                            onClick={() => {
                              setMuted((v) => !v);
                              if (!audioUrl && !muted)
                                setToast(
                                  "The preview has no voice track yet. Attach one in Script & audio.",
                                );
                            }}
                          />
                          <IconButton
                            icon={Captions}
                            label={
                              subtitles ? "Hide subtitles" : "Show subtitles"
                            }
                            active={subtitles}
                            onClick={() => setSubtitles((v) => !v)}
                          />
                          <span className="player-divider" />
                          <IconButton
                            icon={Maximize}
                            label="Fullscreen preview"
                            onClick={fullscreen}
                          />
                        </div>
                      </div>
                    </section>
                    {(inspector || mobileInspector) && (
                      <aside
                        className={`inspector-panel ${mobileInspector ? "mobile-inspector-open" : ""}`}
                      >
                        <div className="inspector-tabs">
                          <button
                            className={inspectorTab === "scene" ? "active" : ""}
                            onClick={() => setInspectorTab("scene")}
                          >
                            <SlidersHorizontal size={14} />
                            Scene
                          </button>
                          <button
                            className={inspectorTab === "style" ? "active" : ""}
                            onClick={() => setInspectorTab("style")}
                          >
                            <Palette size={14} />
                            Style
                          </button>
                          <IconButton
                            icon={MoreHorizontal}
                            label="Scene information"
                            onClick={() => setModal("brief")}
                          />
                          <IconButton
                            className="inspector-close"
                            icon={X}
                            label="Close direction panel"
                            onClick={() => setMobileInspector(false)}
                          />
                        </div>
                        <div className="inspector-content">
                          {inspectorTab === "scene" ? (
                            <>
                              <div className="inspector-block">
                                <label className="field-label">
                                  THE SETTING
                                </label>
                                <div className="location-line">
                                  <Sun size={16} />
                                  <span>{currentScene.location}</span>
                                  <span className="location-dot" />
                                </div>
                                <label
                                  className="field-label direction-label"
                                  htmlFor="scene-direction"
                                >
                                  DIRECTION
                                </label>
                                <textarea
                                  id="scene-direction"
                                  className="direction-input"
                                  value={currentScene.direction}
                                  onChange={(e) =>
                                    updateScene({ direction: e.target.value })
                                  }
                                />
                              </div>
                              <div className="inspector-block">
                                <label className="field-label">
                                  CHARACTER ACTING
                                </label>
                                <div className="toggle-row">
                                  <span>Full-body gestures</span>
                                  <Toggle
                                    checked={currentScene.settings.gestures}
                                    label="Full-body gestures"
                                    onChange={() =>
                                      updateSettings({
                                        gestures:
                                          !currentScene.settings.gestures,
                                      })
                                    }
                                  />
                                </div>
                                <div className="toggle-row">
                                  <span>Natural blinking</span>
                                  <Toggle
                                    checked={currentScene.settings.blinking}
                                    label="Natural blinking"
                                    onChange={() =>
                                      updateSettings({
                                        blinking:
                                          !currentScene.settings.blinking,
                                      })
                                    }
                                  />
                                </div>
                                <div className="expression-field">
                                  <label htmlFor="expression">Expression</label>
                                  <select
                                    id="expression"
                                    value={currentScene.settings.expression}
                                    onChange={(e) =>
                                      updateSettings({
                                        expression: e.target.value,
                                      })
                                    }
                                  >
                                    {Array.from(
                                      new Set([
                                        currentScene.settings.expression,
                                        "Delightfully unimpressed",
                                        "Unreasonably confident",
                                        "A very bad realisation",
                                        "Desperately in denial",
                                        "Quietly devastated",
                                        "The last laugh",
                                        "Joy",
                                        "Determined",
                                      ]),
                                    ).map((s) => (
                                      <option key={s}>{s}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className="range-heading">
                                  <span>Intensity</span>
                                  <span>
                                    {currentScene.settings.intensity}%
                                  </span>
                                </div>
                                <input
                                  aria-label="Expression intensity"
                                  className="styled-range"
                                  style={
                                    {
                                      "--range-progress": `${currentScene.settings.intensity}%`,
                                    } as CSSProperties
                                  }
                                  type="range"
                                  min="15"
                                  max="100"
                                  value={currentScene.settings.intensity}
                                  onChange={(e) =>
                                    updateSettings({
                                      intensity: Number(e.target.value),
                                    })
                                  }
                                />
                              </div>
                              <div className="inspector-block world-block">
                                <label className="field-label">
                                  A LIVING WORLD
                                </label>
                                <div className="toggle-row">
                                  <span>Animated background</span>
                                  <Toggle
                                    checked={currentScene.settings.ambient}
                                    label="Animated background"
                                    onChange={() =>
                                      updateSettings({
                                        ambient: !currentScene.settings.ambient,
                                      })
                                    }
                                  />
                                </div>
                                <label
                                  className="camera-label"
                                  htmlFor="camera"
                                >
                                  <Camera size={13} />
                                  Camera movement
                                </label>
                                <select
                                  id="camera"
                                  value={currentScene.settings.camera}
                                  onChange={(e) =>
                                    updateSettings({
                                      camera: e.target
                                        .value as SceneSettings["camera"],
                                    })
                                  }
                                >
                                  <option>Slow push-in</option>
                                  <option>Locked wide</option>
                                  <option>Gentle tracking</option>
                                </select>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="inspector-block">
                                <label className="field-label">THE LOOK</label>
                                <div className="style-lock">
                                  <span>
                                    <Sparkles size={18} />
                                    2D Cel-Shaded
                                  </span>
                                  <LockKeyhole size={13} />
                                </div>
                                <p className="field-description">
                                  Bold outlines. Flat fills. One true cel
                                  shadow. Always your style.
                                </p>
                              </div>
                              <div className="inspector-block">
                                <label
                                  className="field-label"
                                  htmlFor="lighting"
                                >
                                  LIGHTING & MOOD
                                </label>
                                <select
                                  id="lighting"
                                  value={currentScene.settings.lighting}
                                  onChange={(e) =>
                                    updateSettings({
                                      lighting: e.target
                                        .value as SceneSettings["lighting"],
                                    })
                                  }
                                >
                                  <option>Golden sunlight</option>
                                  <option>Cool daylight</option>
                                  <option>Warm interior</option>
                                </select>
                                <div className="lighting-note">
                                  <Sun size={14} />
                                  Main light: upper left
                                </div>
                                <label className="field-label palette-label">
                                  SCENE PALETTE
                                </label>
                                <div className="palette-swatches">
                                  {[
                                    "#f0c778",
                                    "#d68c52",
                                    "#ae5f43",
                                    "#476c68",
                                    "#e9dbb4",
                                  ].map((color, i) => (
                                    <button
                                      key={color}
                                      style={{ background: color }}
                                      aria-label={`Apply ${i === 3 ? "cool" : "warm"} color grade`}
                                      onClick={() =>
                                        updateSettings({
                                          lighting:
                                            i === 3
                                              ? "Cool daylight"
                                              : "Golden sunlight",
                                        })
                                      }
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="inspector-block continuity-checks">
                                <span>
                                  <Check size={13} />
                                  Hard-edged cel shadows
                                </span>
                                <span>
                                  <Check size={13} />
                                  Grounded contact shadows
                                </span>
                                <span>
                                  <Check size={13} />
                                  Locked character colors
                                </span>
                                <p className="field-description">
                                  The palette can change the mood. It never
                                  changes the character.
                                </p>
                              </div>
                            </>
                          )}
                        </div>
                        <div className="inspector-footer">
                          <button
                            className="button button-preview"
                            onClick={() => {
                              seek(currentScene.start);
                              sceneEndRef.current = currentScene.end;
                              setPlaying(true);
                            }}
                          >
                            <Play size={13} fill="currentColor" />
                            Preview this scene
                            <ArrowRight size={14} />
                          </button>
                          <span>
                            <LockKeyhole size={10} />
                            Character designs stay locked
                          </span>
                        </div>
                      </aside>
                    )}
                  </div>
                  {renderTimeline()}
                </>
              )}

              {tab === "characters" && (
                <div className="character-workbench">
                  {renderCastList()}
                  <section className="sheet-panel">
                    <div className="sheet-heading">
                      <div>
                        <span className="eyebrow">THE CHARACTER BIBLE</span>
                        <h2>Meet the usual suspects.</h2>
                        <p>One design. Every scene. Every episode.</p>
                      </div>
                      <button
                        className="button button-secondary"
                        onClick={() =>
                          downloadCanvas(
                            sheetRef.current,
                            `celio-${character}-character-sheet.png`,
                          )
                        }
                      >
                        <ArrowDownToLine size={14} />
                        Export sheet
                      </button>
                    </div>
                    <CharacterSheetCanvas id={character} canvasRef={sheetRef} />
                    <div className="sheet-bottom">
                      <ShieldCheck size={14} />
                      <span>Character reference v1.0</span>
                      <span>Front, side, back + expression study</span>
                    </div>
                  </section>
                  {inspector && (
                    <aside className="character-details">
                      <div className="section-label">
                        DESIGN NOTES
                        <LockKeyhole size={13} />
                      </div>
                      <CharacterPortrait
                        id={character}
                        className="large-portrait"
                      />
                      <h3>{currentCharacter.name}</h3>
                      <span className="character-role">
                        {currentCharacter.role}
                      </span>
                      <p>{currentCharacter.description}</p>
                      <div className="detail-divider" />
                      <label className="field-label">LOCKED PALETTE</label>
                      <div className="character-colors">
                        {currentCharacter.colors.map((color) => (
                          <button
                            key={color}
                            title={`Copy ${color}`}
                            style={{ background: color }}
                            onClick={() => {
                              void navigator.clipboard
                                ?.writeText(color)
                                .then(() =>
                                  setToast(`${color} copied to clipboard.`),
                                )
                                .catch(() => setToast(`Color: ${color}`));
                            }}
                          />
                        ))}
                      </div>
                      <label className="field-label">ANIMATION NOTES</label>
                      <ul className="design-notes">
                        <li>Natural blinks every 2-4 seconds</li>
                        <li>Fixed proportions and joints</li>
                        <li>One hard shadow per surface</li>
                        <li>
                          {character === "goat"
                            ? "Chewing, side-eye, and a knowing wink"
                            : "Closed mouth outside dialogue windows"}
                        </li>
                      </ul>
                      <button
                        className="button button-secondary full-width"
                        onClick={() => changeTab("movement")}
                      >
                        <Activity size={14} />
                        Test this character
                        <ArrowRight size={14} />
                      </button>
                    </aside>
                  )}
                </div>
              )}

              {tab === "movement" && (
                <div className="movement-workbench">
                  {renderCastList()}
                  <section className="movement-main">
                    <div className="sheet-heading">
                      <div>
                        <span className="eyebrow">THE RIGGING ROOM</span>
                        <h2>Not a statue. A storyteller.</h2>
                        <p>Put your character through their paces.</p>
                      </div>
                      <span className="rig-status">
                        <span />
                        Live rig
                      </span>
                    </div>
                    <MovementCanvas
                      character={character}
                      motion={testMotion}
                      speed={testSpeed}
                      guides={testGuides}
                      playing={testPlaying}
                      expression={testExpression}
                    />
                    <div className="test-player">
                      <button
                        className="play-button"
                        onClick={() => setTestPlaying((v) => !v)}
                        aria-label={
                          testPlaying
                            ? "Pause movement test"
                            : "Play movement test"
                        }
                      >
                        {testPlaying ? (
                          <Pause size={15} fill="currentColor" />
                        ) : (
                          <Play size={15} fill="currentColor" />
                        )}
                      </button>
                      <strong>{testMotion} cycle</strong>
                      <span>60 fps / jointed 2D rig</span>
                      <button
                        className="text-tool"
                        onClick={() => setTestGuides((v) => !v)}
                      >
                        <ScanLine size={14} />
                        {testGuides ? "Hide" : "Show"} joints
                      </button>
                    </div>
                    <div className="motion-principles">
                      <span>
                        <Check size={13} />
                        Fixed limb lengths
                      </span>
                      <span>
                        <Check size={13} />
                        Alternating foot plants
                      </span>
                      <span>
                        <Check size={13} />
                        Secondary motion
                      </span>
                    </div>
                  </section>
                  <aside className="movement-controls">
                    <div className="section-label">
                      MOVEMENT LAB
                      <Activity size={14} />
                    </div>
                    <label className="field-label">ACTION</label>
                    <div className="motion-options">
                      {(
                        ["Idle", "Walk", "Run", "Jump", "Act"] as MotionType[]
                      ).map((m) => (
                        <button
                          key={m}
                          className={testMotion === m ? "selected" : ""}
                          onClick={() => {
                            setTestMotion(m);
                            setTestPlaying(true);
                          }}
                        >
                          <span>{m}</span>
                          {testMotion === m ? (
                            <Check size={14} />
                          ) : (
                            <ChevronRight size={14} />
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="inspector-block">
                      <div className="range-heading">
                        <label htmlFor="test-speed">Playback speed</label>
                        <span>{testSpeed.toFixed(2)}x</span>
                      </div>
                      <input
                        id="test-speed"
                        className="styled-range"
                        type="range"
                        min="0.25"
                        max="1.5"
                        step="0.25"
                        value={testSpeed}
                        onChange={(e) => setTestSpeed(Number(e.target.value))}
                      />
                      <div className="range-labels">
                        <span>Slow motion</span>
                        <span>Quick</span>
                      </div>
                    </div>
                    <div className="inspector-block">
                      <label className="field-label" htmlFor="test-expression">
                        FACE ACTING
                      </label>
                      <select
                        id="test-expression"
                        value={testExpression}
                        onChange={(e) => setTestExpression(e.target.value)}
                      >
                        <option>Joy</option>
                        <option>Surprised</option>
                        <option>Sad</option>
                        <option>Determined</option>
                      </select>
                      <div className="toggle-row joints-toggle">
                        <span>Joint guides</span>
                        <Toggle
                          checked={testGuides}
                          onChange={() => setTestGuides((v) => !v)}
                          label="Joint guides"
                        />
                      </div>
                    </div>
                    <div className="lab-note">
                      <Info size={15} />
                      <p>
                        This procedural movement test is a rig preview, not a
                        final hand-animated shot.
                      </p>
                    </div>
                  </aside>
                </div>
              )}

              {tab === "script" && (
                <div className="script-workbench">
                  {renderSceneList()}
                  <section className="script-main">
                    <div className="sheet-heading">
                      <div>
                        <span className="eyebrow">WORDS INTO WORLDS</span>
                        <h2>Every good mess starts here.</h2>
                        <p>Your original story, ready for the screen.</p>
                      </div>
                      <IconButton
                        icon={Download}
                        label="Download the complete script"
                        onClick={downloadScript}
                      />
                    </div>
                    <div className="script-scene-heading">
                      <span className="script-scene-number">
                        {String(selected + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{currentScene.title}</h3>
                        <span>
                          {timecode(currentScene.start)} -{" "}
                          {timecode(currentScene.end)}
                          <span className="dot-separator" />
                          {currentScene.act}
                        </span>
                      </div>
                    </div>
                    <label className="field-label" htmlFor="narration">
                      <Mic2 size={13} />
                      NARRATOR / BANGLA
                    </label>
                    <textarea
                      id="narration"
                      className="narration-editor"
                      lang="bn"
                      value={currentScene.narration}
                      onChange={(e) =>
                        updateScene({ narration: e.target.value })
                      }
                    />
                    <div className="editor-meta">
                      <span>Dry. Witty. Delightfully sarcastic.</span>
                      <span>
                        {currentScene.narration.split(/\s+/).length} words
                      </span>
                    </div>
                    {narrationSeconds >
                      (currentScene.end - currentScene.start) * 1.15 && (
                      <div className="pacing-note">
                        <Clock3 size={13} />
                        <p>
                          <strong>
                            Allow about {narrationSeconds}s for this voice-over.
                          </strong>{" "}
                          This scene is {currentScene.end - currentScene.start}
                          s. Shorten the narration before recording.
                        </p>
                      </div>
                    )}
                    {currentScene.dialogue ? (
                      <div className="dialogue-editor">
                        <div>
                          <span className="field-label">
                            <AudioLines size={13} />
                            DIALOGUE /{" "}
                            {currentScene.dialogue.character.toUpperCase()}
                          </span>
                          <span>
                            {timecode(currentScene.dialogue.at)} -{" "}
                            {timecode(currentScene.dialogue.until)}
                          </span>
                        </div>
                        <p lang="bn">“{currentScene.dialogue.text}”</p>
                        <small>
                          <LockKeyhole size={11} />
                          Mouth animation is limited to this dialogue window.
                        </small>
                      </div>
                    ) : (
                      <div className="silent-acting-note">
                        <LockKeyhole size={14} />
                        <div>
                          <strong>Let the eyebrows do the talking.</strong>
                          <p>
                            No character dialogue here. All human mouths stay
                            closed.
                          </p>
                        </div>
                      </div>
                    )}
                    <label
                      className="field-label caption-editor-label"
                      htmlFor="caption"
                    >
                      ON-SCREEN CAPTION
                    </label>
                    <textarea
                      id="caption"
                      className="caption-editor"
                      lang="bn"
                      rows={2}
                      value={currentScene.caption}
                      onChange={(e) => updateScene({ caption: e.target.value })}
                    />
                  </section>
                  <aside className="audio-panel">
                    <div className="section-label">
                      THE SOUND STUDIO
                      <Mic2 size={14} />
                    </div>
                    <label className="field-label">VOICE-OVER</label>
                    <h3>Give your story a voice.</h3>
                    <p>
                      Add a recorded Bangla narration to sync with the preview.
                    </p>
                    <button
                      className={`audio-upload ${audioUrl ? "has-audio" : ""} ${audioDragging ? "is-dragging" : ""}`}
                      onClick={() => audioInput.current?.click()}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setAudioDragging(true);
                      }}
                      onDragLeave={() => setAudioDragging(false)}
                      onDrop={(event) => {
                        event.preventDefault();
                        setAudioDragging(false);
                        uploadAudio(event.dataTransfer.files[0]);
                      }}
                    >
                      {audioUrl ? (
                        <AudioLines size={26} />
                      ) : (
                        <Upload size={24} />
                      )}
                      <strong>{audioName || "Drop in your voice-over"}</strong>
                      <span>
                        {audioUrl
                          ? "Click to replace your track"
                          : "Choose MP3, WAV, or OGG · up to 75 MB"}
                      </span>
                    </button>
                    {audioUrl && (
                      <button
                        className="remove-audio"
                        onClick={() => {
                          setAudioUrl("");
                          setAudioName("");
                        }}
                      >
                        Remove audio track
                      </button>
                    )}
                    <button
                      className="button button-secondary full-width"
                      onClick={() => audioInput.current?.click()}
                    >
                      <Upload size={14} />
                      {audioUrl ? "Replace voice track" : "Upload voice track"}
                    </button>
                    <div className="audio-rule">
                      <ShieldCheck size={19} />
                      <div>
                        <strong>Two lines. That’s the rule.</strong>
                        <p>
                          Only Ifat’s boast and Matiur’s denial have character
                          mouth animation. Everything else is narrated.
                        </p>
                      </div>
                    </div>
                    <div className="production-note">
                      <Info size={14} />
                      <p>
                        No voice is generated automatically. Browser mouth-shape
                        animation is an animatic guide, not phoneme-aligned lip
                        sync.
                      </p>
                    </div>
                    <button className="text-download" onClick={downloadScript}>
                      <FileText size={14} />
                      Download full script
                      <ArrowUpRight size={13} />
                    </button>
                  </aside>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <input
          type="file"
          ref={audioInput}
          aria-label="Upload voice-over audio"
          accept="audio/*"
          className="visually-hidden"
          onChange={(e) => {
            uploadAudio(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          type="file"
          ref={projectInput}
          accept=".json,application/json"
          className="visually-hidden"
          aria-label="Import project file"
          onChange={(e) => {
            void importProject(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <audio
          ref={audioRef}
          src={audioUrl || undefined}
          preload="auto"
          onError={() => {
            if (audioUrl)
              setToast(
                "This audio format is not supported. Please use an MP3 or WAV file.",
              );
          }}
        />

        <Modal
          open={modal === "share"}
          onClose={closeModal}
          title="A good story deserves company."
          eyebrow="SHARE YOUR PROJECT"
        >
          <p className="modal-description">
            Send someone a snapshot of your studio. They can open the scenes,
            explore the cast, and play the animated preview.
          </p>
          <div className="share-preview">
            <img src={thumbnails[selected]} alt="Current scene" />
            <div>
              <strong>{title}</strong>
              <span>
                {scenes.length} scenes / {timecode(totalDuration)} / 2D
                Cel-Shaded
              </span>
              <small>
                <ShieldCheck size={12} />
                AI-assisted satirical reconstruction
              </small>
            </div>
          </div>
          <div className="share-access">
            <span className="round-icon">
              <Link2 size={17} />
            </span>
            <span>
              <strong>Anyone with the link</strong>
              <small>Can open a separate, editable snapshot</small>
            </span>
            <ChevronDown size={14} />
          </div>
          <button
            className="button button-primary full-width modal-cta"
            onClick={copyShareLink}
          >
            {copied ? <Check size={16} /> : <Copy size={15} />}
            {copied ? "Project link copied" : "Copy project link"}
          </button>
          <p className="modal-footnote">
            No cloud upload. Your voice track is not included in shared links.
          </p>
        </Modal>

        <Modal
          open={modal === "export"}
          onClose={closeModal}
          title={
            exportState === "complete"
              ? "Your story is ready to travel."
              : "From your studio to the world."
          }
          eyebrow="THE FINAL FRAME"
        >
          {exportState === "rendering" ? (
            <div className="render-progress">
              <div className="render-orbit">
                <Clapperboard size={32} />
                <LoaderCircle size={74} className="spin" />
              </div>
              <h3>Making a little movie magic.</h3>
              <p>
                Rendering your{" "}
                {exportScope === "scene" ? "selected scene" : "full film"} at
                1080 x 1920, 60 fps.
              </p>
              <div className="progress-bar">
                <span style={{ width: `${exportProgress * 100}%` }} />
              </div>
              <div className="progress-label">
                <span>Keep this tab visible while rendering.</span>
                <strong>{Math.round(exportProgress * 100)}%</strong>
              </div>
              <button
                className="button button-secondary full-width"
                onClick={() => abortRef.current?.abort()}
              >
                Cancel export
              </button>
            </div>
          ) : exportState === "complete" ? (
            <div className="export-complete">
              <span className="complete-check">
                <Check size={32} />
              </span>
              <h3>That’s a wrap.</h3>
              <p>
                Your animated preview has been downloaded.
                {!audioUrl &&
                  " This preview is silent; attach a voice track to include audio."}
              </p>
              <button
                className="button button-primary full-width"
                onClick={() => {
                  if (exportResult)
                    downloadBlob(
                      exportResult.blob,
                      `celio-goat-affair.${exportResult.extension}`,
                    );
                }}
              >
                <Download size={15} />
                Download again
              </button>
              <button
                className="text-tool"
                onClick={() => setExportState("idle")}
              >
                Back to export settings
                <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            <>
              <p className="modal-description">
                Export an animated browser preview, a single frame, or the
                editable project. A small goat deserves a big screen.
              </p>
              <div className="export-types">
                {(
                  [
                    { id: "video", label: "Video preview", icon: Film },
                    { id: "still", label: "Still frame", icon: Images },
                    { id: "project", label: "Project file", icon: FileText },
                  ] as { id: ExportKind; label: string; icon: LucideIcon }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    className={exportKind === item.id ? "selected" : ""}
                    onClick={() => setExportKind(item.id)}
                  >
                    <item.icon size={20} />
                    <span>{item.label}</span>
                    {exportKind === item.id && <Check size={12} />}
                  </button>
                ))}
              </div>
              {exportKind === "video" && (
                <>
                  <label className="modal-field" htmlFor="export-scope">
                    Export range
                    <select
                      id="export-scope"
                      value={exportScope}
                      onChange={(e) =>
                        setExportScope(e.target.value as "scene" | "film")
                      }
                    >
                      <option value="scene">
                        Current scene / {currentScene.end - currentScene.start}s
                      </option>
                      <option value="film">
                        Full film / {timecode(totalDuration)}
                      </option>
                    </select>
                  </label>
                  <div className="export-specs">
                    <span>
                      Resolution<strong>1080 x 1920</strong>
                    </span>
                    <span>
                      Frame rate<strong>60 fps</strong>
                    </span>
                    <span>
                      Format<strong>WebM / MP4*</strong>
                    </span>
                  </div>
                  <div className="export-note">
                    <Info size={15} />
                    <p>
                      Exports use your browser’s available encoder and render in
                      real time.{" "}
                      {audioUrl
                        ? `Attached audio: ${audioName}.`
                        : "No audio track is attached; your video will be silent."}{" "}
                      This is a procedural animatic, not a finished studio
                      animation.
                    </p>
                  </div>
                  <span className="encoder-note">
                    *WebM is preferred. MP4 is used only when the browser
                    supports it.
                  </span>
                </>
              )}
              {exportKind === "still" && (
                <div className="export-note">
                  <Images size={18} />
                  <p>
                    Download the current preview frame as a 540 x 960 PNG, with
                    the current caption and safe-area settings.
                  </p>
                </div>
              )}
              {exportKind === "project" && (
                <div className="export-note">
                  <FileText size={18} />
                  <p>
                    Your complete scene directions, script, character settings,
                    and timing in an editable JSON file. Imported audio is not
                    embedded.
                  </p>
                </div>
              )}
              {exportError && <p className="error-message">{exportError}</p>}
              <button
                className="button button-primary full-width modal-cta"
                disabled={exportKind === "video" && !canRecord()}
                onClick={() => void handleExport()}
              >
                <Download size={15} />
                {exportKind === "video"
                  ? "Render animated preview"
                  : exportKind === "still"
                    ? "Download frame"
                    : "Download project"}
                <ArrowUpRight size={14} />
              </button>
              {exportKind === "video" && !canRecord() && (
                <p className="error-message">
                  Video export is unavailable in this browser. You can still
                  download a frame or project.
                </p>
              )}
              <div className="transparency-label">
                <ShieldCheck size={12} />
                AI transparency label: ON
              </div>
            </>
          )}
        </Modal>

        <Modal
          open={modal === "projects"}
          onClose={closeModal}
          title="Small ideas. Big stories."
          eyebrow="YOUR PROJECTS"
        >
          <p className="modal-description">
            Your workspace is saved automatically on this device.
          </p>
          <button
            className="project-library-item"
            onClick={() => {
              setModal(null);
              changeTab("storyboard");
            }}
          >
            <img src={thumbnails[0]} alt="The goat market" />
            <span>
              <strong>{title}</strong>
              <small>
                {scenes.length} scenes / Bangla / {timecode(totalDuration)}
              </small>
              <span className="project-library-status">
                <span />
                In the making
              </span>
            </span>
            <ArrowUpRight size={19} />
          </button>
          <div className="project-file-actions">
            <button
              className="button button-secondary full-width"
              onClick={() => {
                downloadBlob(projectFile(), "celio-goat-affair.project.json");
                setToast("Project backup downloaded.");
              }}
            >
              <Download size={14} />
              Back up this project
            </button>
            <button
              className="button button-secondary full-width"
              onClick={() => projectInput.current?.click()}
            >
              <Upload size={14} />
              Open a project file
            </button>
          </div>
          <p className="modal-footnote">
            Keep a backup before clearing your browser’s local storage.
          </p>
        </Modal>

        <Modal
          open={modal === "assets"}
          onClose={closeModal}
          title="The ingredients of your world."
          eyebrow="ASSET LIBRARY"
          wide
        >
          <p className="modal-description">
            Original background art and consistent character references, ready
            for your story.
          </p>
          <div className="asset-library">
            <button
              className="asset-background"
              onClick={() => {
                const a = document.createElement("a");
                a.href = "/art/market-background.jpg";
                a.download = "celio-dhaka-market.jpg";
                a.click();
              }}
            >
              <img
                src="/art/market-background.jpg"
                alt="Original golden Dhaka market background art"
              />
              <span>
                <strong>The golden market</strong>
                <small>Original background plate</small>
                <Download size={16} />
              </span>
            </button>
            {characters.map((c) => (
              <button
                className="asset-character"
                key={c.id}
                onClick={() => {
                  setCharacter(c.id);
                  setModal(null);
                  changeTab("characters");
                }}
              >
                <CharacterPortrait id={c.id} />
                <strong>{c.name}</strong>
                <small>Character reference</small>
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
          <div className="export-note">
            <Info size={15} />
            <p>
              The market is a background plate. The preview layers animated
              characters, extras, birds, flags, and foreground foliage over it.
            </p>
          </div>
        </Modal>

        <Modal
          open={modal === "guide"}
          onClose={closeModal}
          title="Your story. Your little studio."
          eyebrow="MAKE YOURSELF AT HOME"
        >
          <p className="modal-description">
            Build a consistent cast, test their movement, then bring your story
            together scene by scene.
          </p>
          <div className="guide-steps">
            {[
              {
                icon: UsersRound,
                title: "Meet your characters",
                description:
                  "Explore the front, side, and back views in Character sheets.",
              },
              {
                icon: Activity,
                title: "Make the first move",
                description:
                  "Try walk, run, jump, and acting cycles in Movement test.",
              },
              {
                icon: Clapperboard,
                title: "Put it all together",
                description:
                  "Review scenes, import narration, and export a browser animatic.",
              },
            ].map((step, i) => (
              <button
                key={step.title}
                onClick={() => {
                  setModal(null);
                  changeTab(
                    (["characters", "movement", "storyboard"] as StudioTab[])[
                      i
                    ],
                  );
                }}
              >
                <span>
                  <step.icon size={19} />
                </span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.description}</p>
                </div>
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
          <div className="keyboard-shortcuts">
            <h3>
              <Keyboard size={15} />A few useful shortcuts
            </h3>
            {[
              ["Space", "Play / pause"],
              ["← / →", "Move one second"],
              ["C", "Toggle captions"],
              ["M", "Mute / unmute"],
              ["F", "Fullscreen preview"],
              ["?", "Open this guide"],
            ].map(([key, description]) => (
              <span key={key}>
                <span>{description}</span>
                <kbd>{key}</kbd>
              </span>
            ))}
          </div>
        </Modal>

        <Modal
          open={modal === "settings"}
          onClose={closeModal}
          title="Make the studio yours."
          eyebrow="WORKSPACE SETTINGS"
        >
          <p className="modal-description">
            A focused workspace, with a little room to make it your own.
          </p>
          <label className="modal-field" htmlFor="settings-title">
            Project name
            <input
              id="settings-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={65}
            />
          </label>
          <div className="settings-row">
            <span>
              <strong>Subtitles by default</strong>
              <small>Bold Bangla captions in your preview</small>
            </span>
            <Toggle
              checked={subtitles}
              onChange={() => setSubtitles((v) => !v)}
              label="Default subtitles"
            />
          </div>
          <div className="settings-row">
            <span>
              <strong>Loop playback</strong>
              <small>One more time, from the beginning</small>
            </span>
            <Toggle
              checked={loop}
              onChange={() => setLoop((v) => !v)}
              label="Loop playback"
            />
          </div>
          <div className="settings-row">
            <span>
              <strong>AI transparency</strong>
              <small>Always on for this satirical reconstruction</small>
            </span>
            <span className="locked-setting">
              <LockKeyhole size={12} />
              On
            </span>
          </div>
          <button
            className="button button-primary full-width modal-cta"
            onClick={() => {
              setModal(null);
              setToast("Your workspace settings are saved.");
            }}
          >
            <Check size={15} />
            Save preferences
          </button>
        </Modal>

        <Modal
          open={modal === "brief"}
          onClose={closeModal}
          title="One goat. Quite the brief."
          eyebrow="PRODUCTION BRIEF"
          wide
        >
          <p className="modal-description" lang="bn">
            একটি ছাগলের আত্মকথা: কীভাবে ঘাস চিবোতে চিবোতে আমি একটি কোটি টাকার
            সাম্রাজ্য গুঁড়িয়ে দিলাম!
          </p>
          <div className="brief-grid">
            <div>
              <label className="field-label">THE STORY</label>
              <h3>The 15 Lakh Taka Goat Affair</h3>
              <p>
                A sharp Bangla satire about showmanship, social-media scrutiny,
                and an extremely unbothered goat.
              </p>
              <label className="field-label">CREATIVE NORTH STAR</label>
              <p>
                Warm, dusty gold in the market. Cold corporate blues as the
                empire unravels. Full-face acting, deliberate gestures, and a
                world that never quite sits still.
              </p>
            </div>
            <div className="brief-specs">
              <span>
                Format<strong>9:16 vertical</strong>
              </span>
              <span>
                Delivery target<strong>1080 x 1920 / 60 fps</strong>
              </span>
              <span>
                Runtime<strong>{timecode(totalDuration)}</strong>
              </span>
              <span>
                Language<strong>Bangla</strong>
              </span>
              <span>
                Character dialogue<strong>Exactly 2 windows</strong>
              </span>
              <span>
                Visual language<strong>2D cel-shaded</strong>
              </span>
            </div>
          </div>
          <div className="export-note">
            <ShieldCheck size={18} />
            <p>
              <strong>A note on the story.</strong> This is an AI-assisted,
              dramatized satirical reconstruction of the supplied script.
              Allegations and dramatic devices should be independently
              fact-checked before publication. The browser preview is an
              animatic, not a finished, voiced film.
            </p>
          </div>
          <button className="button button-secondary" onClick={downloadScript}>
            <Download size={14} />
            Download production script
          </button>
        </Modal>

        <Modal
          open={modal === "new-scene"}
          onClose={closeModal}
          title="Every story has one more beat."
          eyebrow="ADD A MARKET OUTRO"
        >
          <p className="modal-description">
            Add a new closing shot with the goat in the living market. It will
            appear at the end of your timeline.
          </p>
          <label className="modal-field" htmlFor="new-scene-title">
            Scene title
            <input
              id="new-scene-title"
              value={newSceneTitle}
              onChange={(e) => setNewSceneTitle(e.target.value)}
              maxLength={55}
            />
          </label>
          <label className="modal-field" htmlFor="new-scene-duration">
            Duration
            <select
              id="new-scene-duration"
              value={newSceneDuration}
              onChange={(e) => setNewSceneDuration(Number(e.target.value))}
            >
              {[4, 6, 8, 12].map((n) => (
                <option value={n} key={n}>
                  {n} seconds
                </option>
              ))}
            </select>
          </label>
          <button
            className="button button-primary full-width modal-cta"
            onClick={addScene}
          >
            <Plus size={15} />
            Add to timeline
          </button>
        </Modal>
        <Modal
          open={modal === "rename"}
          onClose={closeModal}
          title="Give your story a name."
          eyebrow="PROJECT DETAILS"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (draftTitle.trim()) {
                setTitle(draftTitle.trim());
                setModal(null);
              }
            }}
          >
            <label className="modal-field" htmlFor="project-name">
              Project name
              <input
                id="project-name"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                maxLength={65}
                required
              />
            </label>
            <button
              type="submit"
              className="button button-primary full-width modal-cta"
            >
              <Check size={15} />
              Save project name
            </button>
          </form>
        </Modal>
        <AnimatePresence>
          {toast && (
            <motion.div
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
            >
              <span>
                <Check size={15} />
              </span>
              <p>{toast}</p>
              <button
                onClick={() => setToast("")}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
