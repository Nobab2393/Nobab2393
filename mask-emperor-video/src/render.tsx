import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Stage } from './components/Stage';
import { story, test } from './story/script';
import type { Line, MouthDriver, Project } from './engine/types';
import './index.css';
import './font.css';
import './render.css';

const params = new URLSearchParams(window.location.search);
const mode = params.get('mode') === 'test' ? 'test' : 'story';
const project: Project = mode === 'test' ? test : story;

// The same deterministic fallback used by the app when a browser has no Bangla voice.
const timelineDrive: MouthDriver = (line: Line, t: number) => {
  const a = line.t0 + 0.06;
  const b = line.t1 - 0.12;
  if (t < a || t > b) return null;
  return (t - a) / Math.max(0.001, b - a);
};

const root = createRoot(document.getElementById('root')!);

export function renderAt(t: number) {
  flushSync(() => {
    root.render(
      <div className="render-root" style={{ width: 1080, height: 1920, overflow: 'hidden', background: '#000' }}>
        <Stage project={project} t={Math.max(0, Math.min(project.duration - 0.0001, t))} drive={timelineDrive} />
      </div>,
    );
  });
}

declare global {
  interface Window {
    __renderAt: (t: number) => Promise<void>;
    __project: { duration: number; mode: string };
  }
}

window.__project = { duration: project.duration, mode };
window.__renderAt = async (t: number) => {
  renderAt(t);
  await document.fonts.ready;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};

void window.__renderAt(Number(params.get('t') ?? 0));