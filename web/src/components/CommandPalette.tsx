import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Camera,
  Download,
  Languages,
  LogOut,
  Moon,
  PenLine,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { WorkspaceView } from "../types";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  icon: "translate" | "rewrite" | "photo" | "search" | "saved" | "theme" | "export" | "plans" | "logout";
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onSelectView: (v: WorkspaceView) => void;
  onToggleTheme: () => void;
  onExportCsv: () => void;
  onOpenPlans: () => void;
  onSignOut: () => void;
}

export function CommandPalette({
  open,
  onClose,
  dark,
  onSelectView,
  onToggleTheme,
  onExportCsv,
  onOpenPlans,
  onSignOut,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(
    () => [
      { id: "v-tr", label: "Go to Translate & Explain", group: "Workspaces", shortcut: "1", icon: "translate", run: () => onSelectView("translate") },
      { id: "v-rw", label: "Go to Rewrite Studio", group: "Workspaces", shortcut: "2", icon: "rewrite", run: () => onSelectView("rewrite") },
      { id: "v-ph", label: "Go to Photo OCR", group: "Workspaces", shortcut: "3", icon: "photo", run: () => onSelectView("photo") },
      { id: "v-sr", label: "Go to Cited Search", group: "Workspaces", shortcut: "4", icon: "search", run: () => onSelectView("search") },
      { id: "v-sv", label: "Go to Phrasebook", group: "Workspaces", shortcut: "5", icon: "saved", run: () => onSelectView("saved") },
      { id: "a-th", label: dark ? "Switch to Light Mode" : "Switch to Dark Mode", group: "Actions", icon: "theme", run: onToggleTheme },
      { id: "a-ex", label: "Export Phrasebook to CSV / Anki", group: "Actions", icon: "export", run: onExportCsv },
      { id: "a-pl", label: "Open Plans & License", group: "Account", icon: "plans", run: onOpenPlans },
      { id: "a-lo", label: "Sign out of Vervin", group: "Account", icon: "logout", run: onSignOut },
    ],
    [dark, onSelectView, onToggleTheme, onExportCsv, onOpenPlans, onSignOut]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => `${it.label} ${it.group}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  if (!open) return null;

  function renderIcon(kind: CommandItem["icon"]) {
    switch (kind) {
      case "translate": return <Languages size={15} />;
      case "rewrite": return <PenLine size={15} />;
      case "photo": return <Camera size={15} />;
      case "search": return <Search size={15} />;
      case "saved": return <Bookmark size={15} />;
      case "theme": return dark ? <Sun size={15} /> : <Moon size={15} />;
      case "export": return <Download size={15} />;
      case "plans": return <ShieldCheck size={15} />;
      case "logout": return <LogOut size={15} />;
    }
  }

  return (
    <div className="cmd-backdrop" onClick={onClose}>
      <div
        className="cmd-modal"
        role="dialog"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
          } else if (e.key === "Enter" && filtered[activeIdx]) {
            e.preventDefault();
            filtered[activeIdx].run();
            onClose();
          } else if (e.key === "Escape") {
            onClose();
          }
        }}
      >
        <div className="cmd-input-row">
          <Search size={16} className="muted" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or jump to workspace..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIdx(0); }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="cmd-list">
          {!filtered.length ? (
            <div className="cmd-empty">No matching commands</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-item ${idx === activeIdx ? "active" : ""}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => { item.run(); onClose(); }}
              >
                <span className="cmd-item-ico">{renderIcon(item.icon)}</span>
                <span className="cmd-item-label">{item.label}</span>
                <span className="cmd-item-group">{item.group}</span>
                {item.shortcut && <kbd>{item.shortcut}</kbd>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
