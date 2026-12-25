import React from "react";
import { createRoot } from "react-dom/client";
import { TOTAL } from "./engine/script";

function App() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1a0f33", color: "white", fontFamily: "sans-serif", padding: 32, textAlign: "center" }}>
      <div>
        <h1>১৫ লাখ টাকার ছাগল কাণ্ড</h1>
        <p>Deterministic 1080×1920 film extraction · source timeline {TOTAL.toFixed(3)} seconds</p>
        <p><a style={{ color: "#ffe14a" }} href="/render.html">Open the renderer</a></p>
      </div>
    </main>
  );
}

createRoot(document.getElementById("app")!).render(<React.StrictMode><App /></React.StrictMode>);