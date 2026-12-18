"use client";

// V1's palette (app/carbon.scss, $at-palette-mono). The .at-v1 wrapper colours the page as it renders;
// this also marks <html>, so Carbon menus and popovers that open at the end of <body>, outside the
// wrapper, get the same palette.
import { useEffect } from "react";

export default function V1Palette({ children }) {
  useEffect(() => {
    document.documentElement.dataset.palette = "v1";
    return () => { delete document.documentElement.dataset.palette; };
  }, []);
  return <div className="at-v1">{children}</div>;
}
