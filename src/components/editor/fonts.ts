import { Bebas_Neue, Caveat, Inter, Pacifico, Playfair_Display } from "next/font/google";
import type { FontInfo } from "./render";

// Loaded only when the editor chunk loads (preload: false keeps them off other pages).
const inter = Inter({ subsets: ["latin"], weight: ["700"], preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["700"], preload: false });
const pacifico = Pacifico({ subsets: ["latin"], weight: ["400"], preload: false });
const caveat = Caveat({ subsets: ["latin"], weight: ["700"], preload: false });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: ["400"], preload: false });

export const editorFonts: (FontInfo & { className: string })[] = [
  { id: "modern", label: "Modern", family: inter.style.fontFamily, weight: 700, className: inter.className },
  { id: "elegant", label: "Elegant", family: playfair.style.fontFamily, weight: 700, className: playfair.className },
  { id: "script", label: "Script", family: pacifico.style.fontFamily, weight: 400, className: pacifico.className },
  { id: "handwritten", label: "Handwritten", family: caveat.style.fontFamily, weight: 700, className: caveat.className },
  { id: "bold", label: "Poster", family: bebas.style.fontFamily, weight: 400, className: bebas.className },
];

export const textColors = ["#ffffff", "#1d2327", "#9c2a4f", "#f5b041", "#c2410c", "#be185d", "#15803d", "#facc15"];
