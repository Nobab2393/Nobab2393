import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { World } from "./components/World";
import { Overlay } from "./components/Overlay";
import { camera, shake } from "./lib/timeline";

// canvas stub (Stage uses one for grain; our Frame does not, but World may)
if (typeof globalThis.document === "undefined") {
  globalThis.document = {
    createElement: () => ({
      width: 0, height: 0,
      getContext: () => ({
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: () => {},
      }),
      toDataURL: () => "data:image/png;base64,",
    }),
  };
}

export function frameSVG(t, subs = true) {
  const cam = camera(t);
  const sh = shake(t);
  const gas = t >= 14 && t < 30;
  return renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width={1080} height={1920} viewBox="0 0 540 960"
         preserveAspectRatio="xMidYMid meet">
      <g transform={`translate(${270 + sh.x} ${480 + sh.y}) scale(${cam.s}) translate(${-cam.x} ${-cam.y})`}>
        <World t={t} />
      </g>
      <Overlay t={t} subs={subs} />
    </svg>
  ) + "\n<<<GAS:" + (gas ? 1 : 0) + " FREEZE:" + (t >= 36 && t < 37 ? 1 : 0) + ">>>";
}
