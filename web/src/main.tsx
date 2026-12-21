import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./kit/system.css";
import "./kit/ui/cards.css";
import "./kit/motion/motion.css";
import "./kit/layout/layout.css";
import "./kit/icons/icon.css";
import "./kit/ui/base.css";
import "./kit/ui/doc/fragment.css";
import "./kit/ui/search/fragment.css";
import "./kit/ui/toggles/fragment.css";
import "./kit/ui/notify/fragment.css";
import "./kit/ui/window/fragment.css";
import "./kit/ui/diff-review/fragment.css";
import "./kit/diagrams/diagram.css";
import "./styles/app.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
