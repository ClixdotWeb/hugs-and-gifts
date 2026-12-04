"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Crop, Download, IdCard, ImagePlus, LayoutGrid } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

type Tool = "crop" | "collage" | "passport";

const TOOLS: { id: Tool; label: string; icon: typeof Crop }[] = [
  { id: "crop", label: "Crop & resize", icon: Crop },
  { id: "collage", label: "Collage maker", icon: LayoutGrid },
  { id: "passport", label: "Passport photo", icon: IdCard },
];

export function PhotoTools() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tool = (TOOLS.find((t) => t.id === sp.get("tool"))?.id ?? "crop") as Tool;

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Choose a tool" className="mb-6 flex flex-wrap gap-2">
        {TOOLS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tool === id}
            onClick={() => router.replace(`${pathname}?tool=${id}`, { scroll: false })}
            className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold", tool === id ? "border-brand bg-brand text-white" : "border-line hover:border-brand")}
          >
            <Icon className="size-4" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tool === "crop" && <CropTool />}
        {tool === "collage" && <CollageTool />}
        {tool === "passport" && <PassportTool />}
      </div>
    </div>
  );
}

/* ───────────── shared helpers ───────────── */

async function readImage(file: File) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

function download(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob(
    (b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    "image/jpeg",
    0.92,
  );
}

function PickButton({ onFiles, multiple, label = "Choose photo" }: { onFiles: (f: File[]) => void; multiple?: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.click()} className="btn-outline">
        <ImagePlus className="size-4" aria-hidden="true" /> {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
    </>
  );
}

interface View {
  zoom: number;
  x: number; // pan as fraction of frame
  y: number;
}

/** Draw `img` to cover a w×h box with zoom/pan. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, v: View) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * v.zoom;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + w / 2 + v.x * w - (img.naturalWidth * s) / 2, y + h / 2 + v.y * h - (img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  ctx.restore();
}

/** Interactive frame: drag to pan, slider to zoom. */
function Framer({
  img,
  aspect,
  view,
  onView,
  overlay,
}: {
  img: HTMLImageElement;
  aspect: number;
  view: View;
  onView: (v: View) => void;
  overlay?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; v: View } | null>(null);
  const W = 480;
  const H = Math.round(W / aspect);

  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    drawCover(ctx, img, 0, 0, W, H, view);
    overlay?.(ctx, W, H);
  }, [img, view, W, H, overlay]);

  return (
    <div className="space-y-3">
      <canvas
        ref={ref}
        style={{ aspectRatio: `${aspect}`, touchAction: "none" }}
        className="w-full max-w-[480px] cursor-grab rounded-lg shadow-lg active:cursor-grabbing"
        role="img"
        aria-label="Crop area — drag to reposition, use the slider to zoom, or arrow keys to nudge"
        tabIndex={0}
        onKeyDown={(e) => {
          const d = 0.02;
          const m: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
          if (m[e.key]) {
            e.preventDefault();
            onView({ ...view, x: view.x + m[e.key][0], y: view.y + m[e.key][1] });
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, v: view };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const r = e.currentTarget.getBoundingClientRect();
          onView({ ...drag.current.v, x: drag.current.v.x + (e.clientX - drag.current.x) / r.width, y: drag.current.v.y + (e.clientY - drag.current.y) / r.height });
        }}
        onPointerUp={() => (drag.current = null)}
      />
      <label className="flex max-w-[480px] items-center gap-3 text-sm">
        <span className="font-semibold">Zoom</span>
        <input type="range" min={1} max={4} step={0.01} value={view.zoom} onChange={(e) => onView({ ...view, zoom: Number(e.target.value) })} className="flex-1 accent-brand" />
      </label>
    </div>
  );
}

/* ───────────── Crop ───────────── */

const RATIOS = [
  { id: "1:1", v: 1 },
  { id: "4:5", v: 4 / 5 },
  { id: "3:2", v: 3 / 2 },
  { id: "2:3", v: 2 / 3 },
  { id: "16:9", v: 16 / 9 },
  { id: "9:16", v: 9 / 16 },
];

function CropTool() {
  const [img, setImg] = useState<HTMLImageElement>();
  const [ratio, setRatio] = useState(RATIOS[0]);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const [longSide, setLongSide] = useState(2000);

  const save = () => {
    if (!img) return;
    const w = ratio.v >= 1 ? longSide : Math.round(longSide * ratio.v);
    const h = ratio.v >= 1 ? Math.round(longSide / ratio.v) : longSide;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    drawCover(c.getContext("2d")!, img, 0, 0, w, h, view);
    download(c, `cropped-${ratio.id.replace(":", "x")}.jpg`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex min-h-72 items-center justify-center rounded-2xl bg-surface p-4">
        {img ? <Framer img={img} aspect={ratio.v} view={view} onView={setView} /> : <PickButton onFiles={async ([f]) => setImg(await readImage(f))} />}
      </div>
      <div className="space-y-4">
        <fieldset>
          <legend className="label">Aspect ratio</legend>
          <div className="flex flex-wrap gap-2">
            {RATIOS.map((r) => (
              <button key={r.id} type="button" aria-pressed={ratio.id === r.id} onClick={() => setRatio(r)} className={cn("rounded-lg border px-3 py-1.5 text-sm", ratio.id === r.id ? "border-brand bg-brand-50 text-brand" : "border-line")}>
                {r.id}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="label">Output size (long side, px)</span>
          <select className="input" value={longSide} onChange={(e) => setLongSide(Number(e.target.value))}>
            {[1080, 1600, 2000, 3000, 4000].map((n) => (
              <option key={n} value={n}>
                {n}px
              </option>
            ))}
          </select>
        </label>
        {img && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} className="btn-primary">
              <Download className="size-4" aria-hidden="true" /> Download JPG
            </button>
            <PickButton onFiles={async ([f]) => setImg(await readImage(f))} label="Change photo" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── Collage ───────────── */

const LAYOUTS: Record<string, { label: string; cells: [number, number, number, number][] }> = {
  "2x2": { label: "Grid of 4", cells: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  "1+2": { label: "1 big + 2", cells: [[0, 0, 0.6, 1], [0.6, 0, 0.4, 0.5], [0.6, 0.5, 0.4, 0.5]] },
  "3row": { label: "3 in a row", cells: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
  "2col": { label: "Side by side", cells: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
};

function CollageTool() {
  const [imgs, setImgs] = useState<HTMLImageElement[]>([]);
  const [layout, setLayout] = useState("2x2");
  const [gap, setGap] = useState(16);
  const [bg, setBg] = useState("#ffffff");
  const ref = useRef<HTMLCanvasElement>(null);

  const render = useCallback(
    (c: HTMLCanvasElement, size: number) => {
      const L = LAYOUTS[layout];
      const aspect = layout === "3row" ? 3 / 1.4 : layout === "2col" ? 4 / 3 : 1;
      c.width = size;
      c.height = Math.round(size / aspect);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
      const g = (gap / 600) * size;
      L.cells.forEach(([x, y, w, h], i) => {
        // cells sit inside an area inset by g/2, and each cell is inset by g/2 → even gap g everywhere
        const iw = c.width - g;
        const ih = c.height - g;
        const cx = g / 2 + x * iw + g / 2;
        const cy = g / 2 + y * ih + g / 2;
        const cw = w * iw - g;
        const ch = h * ih - g;
        const img = imgs[i];
        if (img) drawCover(ctx, img, cx, cy, cw, ch, { zoom: 1, x: 0, y: 0 });
        else {
          ctx.fillStyle = "#e9edf0";
          ctx.fillRect(cx, cy, cw, ch);
        }
      });
    },
    [imgs, layout, gap, bg],
  );

  useEffect(() => {
    if (ref.current) render(ref.current, 600);
  }, [render]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex min-h-72 items-center justify-center rounded-2xl bg-surface p-4">
        <canvas ref={ref} className="h-auto w-full max-w-[560px] rounded-lg shadow-lg" role="img" aria-label={`Collage preview with ${imgs.length} photos`} />
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <PickButton multiple label={imgs.length ? "Add more photos" : "Choose photos"} onFiles={async (fs) => {
              const loaded = await Promise.all(fs.map(readImage));
              setImgs((cur) => [...cur, ...loaded].slice(0, 4));
            }}
          />
          {imgs.length > 0 && (
            <button type="button" className="btn-ghost text-sale" onClick={() => setImgs([])}>
              Clear
            </button>
          )}
        </div>
        <p className="text-xs text-muted">{imgs.length}/{LAYOUTS[layout].cells.length} photos — they fill the layout in the order you add them.</p>
        <fieldset>
          <legend className="label">Layout</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(LAYOUTS).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={layout === id} onClick={() => setLayout(id)} className={cn("rounded-lg border px-3 py-1.5 text-sm", layout === id ? "border-brand bg-brand-50 text-brand" : "border-line")}>
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm">
          <span className="label">Spacing</span>
          <input type="range" min={0} max={40} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full accent-brand" />
        </label>
        <label className="flex items-center gap-3 text-sm">
          <span className="font-medium">Background</span>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-9 rounded border border-line" />
        </label>
        <button
          type="button"
          disabled={!imgs.length}
          className="btn-primary"
          onClick={() => {
            const c = document.createElement("canvas");
            render(c, 2400);
            download(c, "collage.jpg");
          }}
        >
          <Download className="size-4" aria-hidden="true" /> Download collage
        </button>
      </div>
    </div>
  );
}

/* ───────────── Passport ───────────── */

const PASSPORT_SIZES = [
  { id: "in", label: "India passport / visa (35 × 45 mm)", w: 35, h: 45 },
  { id: "us", label: "US passport / visa (2 × 2 in)", w: 51, h: 51 },
  { id: "stamp", label: "Stamp size (20 × 25 mm)", w: 20, h: 25 },
];

function PassportTool() {
  const [img, setImg] = useState<HTMLImageElement>();
  const [size, setSize] = useState(PASSPORT_SIZES[0]);
  const [view, setView] = useState<View>({ zoom: 1.2, x: 0, y: 0 });
  const [bg, setBg] = useState("#ffffff");

  const guide = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.save();
    ctx.strokeStyle = "rgba(242,153,74,.95)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.44, w * 0.3, h * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, []);

  const makeSheet = () => {
    if (!img) return;
    const dpi = 300;
    const mm = (v: number) => Math.round((v / 25.4) * dpi);
    const sheet = document.createElement("canvas");
    sheet.width = 6 * dpi; // 6 x 4 in landscape
    sheet.height = 4 * dpi;
    const ctx = sheet.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const pw = mm(size.w);
    const ph = mm(size.h);
    const gap = mm(3);
    const cols = Math.floor((sheet.width - gap) / (pw + gap));
    const rows = Math.floor((sheet.height - gap) / (ph + gap));
    const ox = (sheet.width - (cols * pw + (cols - 1) * gap)) / 2;
    const oy = (sheet.height - (rows * ph + (rows - 1) * gap)) / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = ox + c * (pw + gap);
        const y = oy + r * (ph + gap);
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, pw, ph);
        drawCover(ctx, img, x, y, pw, ph, view);
        ctx.strokeStyle = "#cccccc";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, pw, ph);
      }
    download(sheet, `passport-photos-${size.id}-4x6.jpg`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex min-h-72 items-center justify-center rounded-2xl bg-surface p-4">
        {img ? (
          <div className="w-full max-w-[300px]">
            <Framer img={img} aspect={size.w / size.h} view={view} onView={setView} overlay={guide} />
          </div>
        ) : (
          <PickButton onFiles={async ([f]) => setImg(await readImage(f))} label="Choose a portrait" />
        )}
      </div>
      <div className="space-y-4 text-sm">
        <label className="block">
          <span className="label">Photo size</span>
          <select className="input" value={size.id} onChange={(e) => setSize(PASSPORT_SIZES.find((s) => s.id === e.target.value)!)}>
            {PASSPORT_SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3">
          <span className="font-medium">Background fill</span>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-9 rounded border border-line" />
        </label>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Fit the face inside the orange oval, eyes roughly level.</li>
          <li>Use a plain, light background and even lighting.</li>
          <li>Check your issuing authority&apos;s latest requirements before submitting.</li>
        </ul>
        {img && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={makeSheet} className="btn-primary">
              <Download className="size-4" aria-hidden="true" /> Download 4×6 print sheet
            </button>
            <PickButton onFiles={async ([f]) => setImg(await readImage(f))} label="Change photo" />
          </div>
        )}
        <p className="text-xs text-muted">The sheet is 300 dpi and fits a standard 4 × 6 inch photo print.</p>
      </div>
    </div>
  );
}
