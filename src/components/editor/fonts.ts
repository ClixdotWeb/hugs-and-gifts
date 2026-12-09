import { Bebas_Neue, Caveat, Cormorant_Garamond, Inter, Pacifico, Playfair_Display } from "next/font/google";
import type { FontInfo } from "./render";

// Loaded only when the editor chunk loads (preload: false keeps them off other pages).
const inter = Inter({ subsets: ["latin"], weight: ["700"], preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["700"], preload: false });
const pacifico = Pacifico({ subsets: ["latin"], weight: ["400"], preload: false });
const caveat = Caveat({ subsets: ["latin"], weight: ["700"], preload: false });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: ["400"], preload: false });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], style: ["italic"], preload: false });

// ids are stored in saved designs, so they never change; labels and order follow the Text panel
export const editorFonts: (FontInfo & { className: string })[] = [
  { id: "elegant", label: "Classic", family: playfair.style.fontFamily, weight: 700, className: playfair.className },
  { id: "script", label: "Script", family: pacifico.style.fontFamily, weight: 400, className: pacifico.className },
  { id: "handwritten", label: "Hand", family: caveat.style.fontFamily, weight: 700, className: caveat.className },
  { id: "modern", label: "Modern", family: inter.style.fontFamily, weight: 700, className: inter.className },
  { id: "graceful", label: "Elegant", family: cormorant.style.fontFamily, style: "italic", weight: 600, className: cormorant.className },
  { id: "bold", label: "Bold", family: bebas.style.fontFamily, weight: 400, className: bebas.className },
];

export const textColors = ["#ffffff", "#1d2327", "#1d3557", "#f5b041", "#c2410c", "#3d7bbf", "#15803d", "#facc15"];
