import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { demo, useAuthStore } from "./stores/index.js";
import { enterDemo } from "./hooks/index.js";
import App from "./App.jsx";
import "./index.css";
const Router = demo ? HashRouter : BrowserRouter;
const base = demo ? undefined : import.meta.env.BASE_URL.replace(/\/$/, "") || undefined;
async function run() {
  const session = useAuthStore.getState();
  if (demo && !session.token && !session.signedOut) await enterDemo().catch(() => {});
  createRoot(document.getElementById("root")).render(
    <Router basename={base}>
      <App />
    </Router>,
  );
}
run();
