"use client";

// Carbon Charts, redrawn only when the data or options actually change. Pages rebuild their chart
// data and options on every render (opening the alerts, a menu, a click), and Carbon Charts treats a
// new object as new data and replays its draw animation, which reads as flicker.
import { memo } from "react";
import dynamic from "next/dynamic";

// Carbon Charts draws with the DOM, so it only renders in the browser.
const SimpleBarChart = dynamic(() => import("@carbon/charts-react").then((m) => m.SimpleBarChart), { ssr: false });
const LineChart = dynamic(() => import("@carbon/charts-react").then((m) => m.LineChart), { ssr: false });

function Chart({ type = "bar", data, options }) {
  const C = type === "line" ? LineChart : SimpleBarChart;
  return <C data={data} options={options} />;
}

// Same chart if the type, data and options serialise the same (functions such as tick formatters are
// ignored, which is fine: they never change on their own).
const same = (a, b) =>
  a.type === b.type && JSON.stringify(a.data) === JSON.stringify(b.data) && JSON.stringify(a.options) === JSON.stringify(b.options);

export default memo(Chart, same);
