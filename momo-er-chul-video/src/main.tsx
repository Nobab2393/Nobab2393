import React from "react";
import { createRoot } from "react-dom/client";
function App() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#140c24", color: "white", fontFamily: "sans-serif", padding: 32, textAlign: "center" }}>
      <div>
        <h1>মোমোর চুল</h1>
        <p>Source-timed 4K extraction · 2160×3840 · 60 fps · 57.600 seconds</p>
        <p><a style={{ color: "#ffe14a" }} href="/render.html">Open the 4K renderer</a></p>
      </div>
    </main>
  );
}
createRoot(document.getElementById("app")!).render(<React.StrictMode><App /></React.StrictMode>);
