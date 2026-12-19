import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/cyrillic-600.css";
import "@fontsource/exo-2/latin-600.css";
import "@fontsource/exo-2/cyrillic-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/cyrillic-500.css";
import { GuiStyles } from "./babylon/gui/GuiStyles";

import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

const theme = document.documentElement.style;
for (const [name, value] of Object.entries(GuiStyles.colors))
  theme.setProperty("--" + name, value);
for (const [name, value] of Object.entries(GuiStyles.spacing))
  theme.setProperty("--" + name, value + "px");
theme.setProperty("--fade", GuiStyles.motion.fade + "ms");
theme.setProperty("--radius", GuiStyles.radius.xl + "px");
theme.setProperty("--button", GuiStyles.radius.md + "px");
createRoot(document.getElementById("root")!).render(
  <>
    <App />
  </>,
);
