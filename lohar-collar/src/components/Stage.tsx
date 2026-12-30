import { useMemo } from "react";
import { World } from "./World";
import { Overlay } from "./Overlay";
import { camera, shake } from "../lib/timeline";

export function Stage({ t }: { t: number }) {
  const cam = camera(t);
  const sh = shake(t);
  const freeze = t >= 36 && t < 37;
  const gas = t >= 14 && t < 30 ? "hue-rotate(-6deg)" : "";

  const grain = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return c.toDataURL();
  }, []);

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-black"
      style={{ filter: freeze ? "grayscale(1) contrast(1.4) brightness(1.05)" : `contrast(1.08) saturate(1.12) ${gas}` }}
    >
      <svg viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <g transform={`translate(${270 + sh.x} ${480 + sh.y}) scale(${cam.s}) translate(${-cam.x} ${-cam.y})`}>
          <World t={t} />
        </g>
      </svg>
      <Overlay t={t} />
      <div className="grain" style={{ backgroundImage: `url(${grain})` }} />
      <div className="scan" />
      <div className="vig" />
    </div>
  );
}
