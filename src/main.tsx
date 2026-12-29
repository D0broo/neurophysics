import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./panels.css";

// The slime is measured by the letters, so the page waits for its font.
document.fonts.load('16px "Minecraft Rus"', "ЯЇz").finally(() => createRoot(document.getElementById("root")!).render(<App />));
