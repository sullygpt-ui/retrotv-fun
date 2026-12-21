import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { boot } from "./boot";
import { DEFAULT_SETTINGS } from "./settings";
import "./app.css";

/**
 * A native call that never settles would leave the player on the splash screen
 * forever, so the boot work gets four seconds and then the game opens anyway —
 * on a fresh install there is nothing to restore in any case.
 */
const withTimeout = <T,>(work: Promise<T>, ms: number, fallback: T): Promise<T> =>
  Promise.race([work, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);

const settings = await withTimeout(boot(), 4000, DEFAULT_SETTINGS).catch(() => DEFAULT_SETTINGS);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App initialSettings={settings} />
  </StrictMode>,
);
