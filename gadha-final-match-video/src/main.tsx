import React from "react";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1a0f33", color: "white", fontFamily: "sans-serif", padding: 32, textAlign: "center" }}>
      <div>
        <h1>গাধাদের ফাইনাল ম্যাচ! ⚽🫏</h1>
        <p>Deterministic 1080×1920 · 60 fps · full source-duration extraction</p>
        <p><a style={{ color: "#ffe14a" }} href="/render.html">Open the renderer</a></p>
      </div>
    </main>
  );
}
createRoot(document.getElementById("app")!).render(<React.StrictMode><App /></React.StrictMode>);
