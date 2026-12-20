import { writable } from "svelte/store";
import { hasOpenModal } from "../utils/storage";

export const isIdleStore = writable<boolean>(false);

let idleTimeout: ReturnType<typeof setTimeout> | null = null;
const IDLE_DELAY_MS = 7500; // 7.5 seconds of inactivity triggers ambient TV mode

function hasFocusInsideAutoHideArea(): boolean {
  if (typeof document === "undefined") return false;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return false;
  return Boolean(active.closest(".content-left, .controls, .track-list"));
}

export function initIdleDetector() {
  if (typeof window === "undefined") return () => {};

  function resetIdle() {
    isIdleStore.set(false);

    if (idleTimeout) clearTimeout(idleTimeout);
    idleTimeout = setTimeout(() => {
      // Do not enter idle mode if a modal, drawer, info box, or focused control is active
      if (!hasOpenModal() && !hasFocusInsideAutoHideArea()) {
        isIdleStore.set(true);
      }
    }, IDLE_DELAY_MS);
  }

  const events = ["mousemove", "mousedown", "keydown", "touchstart", "wheel", "focusin"];
  events.forEach((evt) => {
    window.addEventListener(evt, resetIdle, { passive: true });
  });

  resetIdle();

  return () => {
    if (idleTimeout) clearTimeout(idleTimeout);
    events.forEach((evt) => {
      window.removeEventListener(evt, resetIdle);
    });
  };
}
