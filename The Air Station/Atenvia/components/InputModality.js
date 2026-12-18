"use client";

// Records whether the last input was the mouse or the keyboard, on <html data-input="…">.
// app/carbon.scss hides focus rings after mouse clicks (Carbon draws them on any focus); any key
// press brings them back, so keyboard users always see where they are.
import { useEffect } from "react";

export default function InputModality() {
  useEffect(() => {
    const root = document.documentElement;
    const mouse = () => { root.dataset.input = "mouse"; };
    const keyboard = (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) root.dataset.input = "keyboard"; };
    window.addEventListener("pointerdown", mouse, true);
    window.addEventListener("keydown", keyboard, true);
    return () => {
      window.removeEventListener("pointerdown", mouse, true);
      window.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  return null;
}
