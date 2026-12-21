import { useEffect, useState } from "react";

interface BlurTextProps {
  text: string;
  delayMs?: number;
  className?: string;
  accentWords?: string[];
  accentClassName?: string;
}

export function BlurText({
  text,
  delayMs = 55,
  className = "",
  accentWords = [],
  accentClassName = "serif-accent",
}: BlurTextProps) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setShown(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const words = text.split(" ");
  const accentSet = new Set(accentWords.map((w) => w.toLowerCase()));

  return (
    <span className={`rb-blur-text ${className}`.trim()}>
      {words.map((word, idx) => {
        const clean = word.replace(/[.,!?]/g, "").toLowerCase();
        const isAccent = accentSet.has(clean);
        return (
          <span
            key={`${word}-${idx}`}
            className={`rb-blur-word ${shown ? "in" : ""} ${isAccent ? accentClassName : ""}`.trim()}
            style={{ transitionDelay: `${idx * delayMs}ms` }}
          >
            {word}
            {idx < words.length - 1 ? "\u00A0" : ""}
          </span>
        );
      })}
    </span>
  );
}
