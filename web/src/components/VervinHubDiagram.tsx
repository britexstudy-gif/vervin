import { useEffect, useRef } from "react";
import dg from "../kit/diagrams/diagram.js";

const VERVIN_HUB_SPEC = {
  layout: "hub",
  ground: "rings",
  alt: "Vervin connects directly inside Gmail, Notion, Google Docs, GitHub, Slack, and Figma.",
  center: {
    label: "Vervin",
    icon: "text:V",
  },
  spokes: [
    { label: "Gmail", icon: "gmail" },
    { label: "Notion", icon: "notion" },
    { label: "Google Docs", icon: "google-docs" },
    { label: "GitHub", icon: "github" },
    { label: "Slack", icon: "slack" },
    { label: "Figma", icon: "figma" },
  ],
  motion: { cycle: 3.4 },
};

export function VervinHubDiagram() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = dg.mount(el, VERVIN_HUB_SPEC, { iconBase: "/assets/icons/" });
    return () => {
      handle?.destroy?.();
    };
  }, []);

  return <div ref={ref} className="dg" data-icon-base="/assets/icons/" />;
}
