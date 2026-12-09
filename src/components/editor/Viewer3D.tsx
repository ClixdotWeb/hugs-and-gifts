"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { FinishId } from "@/data/finishes";

/**
 * Real-time 3D model of the print in its finish (1 unit = 1 inch). Drag to orbit 360° around Y and
 * ±60° on X, with damping; no zoom, no pan. Every material and texture is generated in code
 * (normal maps for the ribbed moulding and canvas weave, wood grain, kraft board, brass hanger,
 * steel brackets, adhesive strips, the Hugs & Gifts back stamp), so nothing extra is downloaded.
 */

const IN_MM = 1 / 25.4;
const DEG = Math.PI / 180;

/* ─────────────────────────── generated textures ─────────────────────────── */

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, color = true, repeat?: [number, number]) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** normal map from a height function h(x, y) in 0..1 tile coordinates */
function normalTex(size: number, height: (x: number, y: number) => number, strength: number, repeat: [number, number]) {
  return canvasTex(
    size,
    size,
    (c) => {
      const img = c.createImageData(size, size);
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const v = y / size;
          const e = 1 / size;
          const dx = (height(u + e, v) - height(u - e, v)) * strength;
          const dy = (height(u, v + e) - height(u, v - e)) * strength;
          const n = new THREE.Vector3(-dx, dy, 1).normalize();
          const i = (y * size + x) * 4;
          img.data[i] = (n.x * 0.5 + 0.5) * 255;
          img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
          img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
          img.data[i + 3] = 255;
        }
      c.putImageData(img, 0, 0);
    },
    false,
    repeat,
  );
}

/** fine ribs running along a rail's length (rail length is local x; ribs vary across local y) */
const ribNormal = () => normalTex(64, (_x, y) => Math.pow(Math.abs(Math.sin(y * Math.PI * 14)), 0.6), 3.2, [1, 1]);
/** canvas weave crosshatch */
const weaveNormal = (w: number, h: number) =>
  normalTex(64, (x, y) => 0.5 * Math.sin(x * Math.PI * 8) * Math.cos(y * Math.PI * 8), 1.4, [w * 1.5, h * 1.5]);
// 1.5 tiles per inch: about 6 threads per inch, coarse enough to read as canvas without shimmering as it turns

/** wood with grain lines running along the texture's x axis */
function woodTex(base: string, line: string, repeat: [number, number], seed = 1) {
  return canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      let r = seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 46; i++) {
        const y0 = rnd() * 256;
        c.strokeStyle = line;
        c.globalAlpha = 0.18 + rnd() * 0.35;
        c.lineWidth = 0.6 + rnd() * 1.6;
        c.beginPath();
        for (let x = 0; x <= 256; x += 8) c.lineTo(x, y0 + Math.sin(x / (20 + rnd() * 30) + i) * 2.4);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    true,
    repeat,
  );
}

/** kraft / MDF board with paper-fibre noise */
function boardTex(base: string, w: number, h: number) {
  return canvasTex(512, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    const img = c.getImageData(0, 0, 512, 512);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 22;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n * 0.8;
    }
    c.putImageData(img, 0, 0);
    c.globalAlpha = 0.12;
    for (let i = 0; i < 900; i++) {
      c.strokeStyle = Math.random() > 0.5 ? "#5a3c26" : "#d9b48f";
      c.beginPath();
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      c.moveTo(x, y);
      c.lineTo(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 4);
      c.stroke();
    }
  }, true, [Math.max(1, w / 8), Math.max(1, h / 8)]);
}

/** Hugs & Gifts maker's stamp (transparent, dark ink) */
/** brass keyhole hanger plate: brass face, keyhole slot, 4 screw holes */
const keyholeTex = () =>
  canvasTex(300, 210, (c) => {
    const g = c.createLinearGradient(0, 0, 300, 210);
    g.addColorStop(0, "#e2d4a4");
    g.addColorStop(0.5, "#c9b98a");
    g.addColorStop(1, "#a8975f");
    c.fillStyle = g;
    c.fillRect(0, 0, 300, 210);
    c.fillStyle = "#2b2414";
    c.beginPath();
    c.arc(150, 80, 26, 0, Math.PI * 2);
    c.fill();
    c.fillRect(138, 80, 24, 70);
    c.beginPath();
    c.arc(150, 150, 12, 0, Math.PI * 2);
    c.fill();
    for (const [x, y] of [[30, 30], [270, 30], [30, 180], [270, 180]]) {
      c.fillStyle = "#4a3f22";
      c.beginPath();
      c.arc(x, y, 11, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e9dcb0";
      c.beginPath();
      c.arc(x - 2, y - 2, 4, 0, Math.PI * 2);
      c.fill();
    }
  });

/** double-sided mounting strip: white with a blue printed pattern (no third-party branding) */
const stripTex = () =>
  canvasTex(320, 100, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 320, 100);
    c.strokeStyle = "#4A90D9";
    c.lineWidth = 5;
    for (let x = -100; x < 320; x += 26) {
      c.beginPath();
      c.moveTo(x, 100);
      c.lineTo(x + 40, 0);
      c.stroke();
    }
    c.fillStyle = "#ffffff";
    c.fillRect(70, 30, 180, 40);
    c.fillStyle = "#4A90D9";
    c.font = "bold 30px Arial, sans-serif";
    c.textAlign = "center";
    c.fillText("PEEL ▸", 160, 61);
  });

/** dark edge vignette laid over a recessed print (the thin shadow line at the inner lip) */
const innerShadowTex = (w: number, h: number) =>
  canvasTex(512, Math.round((512 * h) / w), (c) => {
    const W = c.canvas.width;
    const H = c.canvas.height;
    const d = Math.min(W, H) * 0.045;
    const sides: [number, number, number, number, number, number, number, number][] = [
      [0, 0, 0, d, 0, 0, W, d],
      [0, H, 0, H - d, 0, H - d, W, d],
      [0, 0, d, 0, 0, 0, d, H],
      [W, 0, W - d, 0, W - d, 0, d, H],
    ];
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of sides) {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(rx, ry, rw, rh);
    }
  });

/* ─────────────────────────── the artwork ─────────────────────────── */

/** the design cover-cropped (centre) to the print's aspect, as a canvas */
function useArtCanvas(url: string, aspect: number, targetLong: number) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!targetLong) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      // sized to the pixels the print covers on screen, so the GPU shows it about 1:1 (sharp, no blur
      // from mipmap blending); never above the design's own resolution or 2048
      const long = Math.min(2048, Math.max(img.naturalWidth, img.naturalHeight), targetLong);
      const W = aspect >= 1 ? long : Math.round(long * aspect);
      const H = aspect >= 1 ? Math.round(long / aspect) : long;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      setCanvas(c);
    };
    img.src = url;
    return () => {
      live = false;
    };
  }, [url, aspect, targetLong]);
  return canvas;
}

function artTexFrom(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** a mirrored strip from one edge of the art, laid out for a gallery-wrap side plane */
function wrapSideTex(art: HTMLCanvasElement, side: "left" | "right" | "top" | "bottom", depthFrac: number) {
  const W = art.width;
  const H = art.height;
  const vertical = side === "left" || side === "right";
  const sw = vertical ? Math.max(2, Math.round(W * depthFrac)) : W;
  const sh = vertical ? H : Math.max(2, Math.round(H * depthFrac));
  return canvasTex(sw, sh, (c) => {
    c.save();
    // every side shows the outer band of the art reflected about the fold
    if (side === "right") {
      c.translate(sw, 0);
      c.scale(-1, 1);
      c.drawImage(art, W - sw, 0, sw, H, 0, 0, sw, H);
    } else if (side === "left") {
      c.translate(sw, 0);
      c.scale(-1, 1);
      c.drawImage(art, 0, 0, sw, H, 0, 0, sw, H);
    } else if (side === "top") {
      c.translate(0, sh);
      c.scale(1, -1);
      c.drawImage(art, 0, 0, W, sh, 0, 0, W, sh);
    } else {
      c.translate(0, sh);
      c.scale(1, -1);
      c.drawImage(art, 0, H - sh, W, sh, 0, 0, W, sh);
    }
    c.restore();
    c.fillStyle = "rgba(0,0,0,0.12)";
    c.fillRect(0, 0, sw, sh);
  });
}

/* ─────────────────────────── shared pieces ─────────────────────────── */

/** a face looking out of the back (−z) */
const BACK: [number, number, number] = [0, Math.PI, 0];

/** the brand logo, printed in ink on the back board (public/pictures/logo-stamp.png, made from logo.png) */
const STAMP_URL = "/pictures/logo-stamp.png";
const STAMP_ASPECT = 1024 / 473;

function Stamp({ y, z, w }: { y: number; z: number; w: number }) {
  const t = useMemo(() => {
    const tex = new THREE.TextureLoader().load(STAMP_URL);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    return tex;
  }, []);
  return (
    <mesh position={[0, y, z]} rotation={BACK}>
      <planeGeometry args={[w, w / STAMP_ASPECT]} />
      <meshStandardMaterial map={t} transparent roughness={0.9} depthWrite={false} />
    </mesh>
  );
}

function KeyholeHanger({ y, z }: { y: number; z: number }) {
  const t = useMemo(() => keyholeTex(), []);
  return (
    <mesh position={[0, y, z]} rotation={BACK}>
      <boxGeometry args={[1, 0.7, 0.04]} />
      <meshPhysicalMaterial map={t} metalness={0.8} roughness={0.35} color="#ffffff" />
    </mesh>
  );
}

/* ─────────────────────────── finishes ─────────────────────────── */

/**
 * Clear acrylic as a see-through gloss layer. Not `transmission`: that redraws the print through a
 * resampled copy of the scene, which softens the customer's photo. This way the print underneath is
 * drawn directly at full sharpness and the slab only adds reflections and the shine.
 */
const glassProps = {
  transparent: true,
  roughness: 0.03,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  metalness: 0,
  envMapIntensity: 1.4,
} as const;

function AcrylicModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const t = 3 * IN_MM;
  const map = useMemo(() => artTexFrom(art), [art]);
  const strip = useMemo(() => stripTex(), []);
  const mats = useMemo(() => {
    const edge = new THREE.MeshPhysicalMaterial({
      ...glassProps,
      color: new THREE.Color("#A8D8CC"),
      opacity: 0.85,
      emissive: new THREE.Color("#6dbfa8"),
      emissiveIntensity: 0.18,
    });
    const face = new THREE.MeshPhysicalMaterial({ ...glassProps, color: "#ffffff", opacity: 0.1, envMapIntensity: 2.2, depthWrite: false });
    return [edge, edge, edge, edge, face, face];
  }, []);
  const sx = w * 0.12;
  const sy = h * 0.12;
  return (
    <group>
      {/* print, face-mounted directly behind the slab */}
      <mesh position={[0, 0, -t / 2 - 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={map} roughness={0.45} clearcoat={1} clearcoatRoughness={0.03} />
      </mesh>
      <mesh material={mats}>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      {/* bright white backing */}
      <mesh position={[0, 0, -t / 2 - 0.004]} rotation={BACK}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      {/* 4 adhesive mounting points, 2 stacked strips each */}
      {[
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ].map(([ix, iy]) =>
        [0.17, -0.17].map((dy) => (
          <mesh key={`${ix}${iy}${dy}`} position={[ix * (w / 2 - sx), iy * (h / 2 - sy) + dy, -t / 2 - 0.004 - 0.25 * IN_MM]} rotation={BACK}>
            <boxGeometry args={[0.8, 0.25, 0.5 * IN_MM]} />
            <meshStandardMaterial map={strip} roughness={0.55} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** trapezoid for a mitred rail: outer edge on y = 0 (length lo), inner edge at y = −t */
function railShape(lo: number, t: number) {
  const s = new THREE.Shape();
  s.moveTo(-lo / 2, 0);
  s.lineTo(lo / 2, 0);
  s.lineTo(lo / 2 - t, -t);
  s.lineTo(-lo / 2 + t, -t);
  s.closePath();
  return s;
}

/** four mitred rails around a w × h opening; children get (lo, t) per rail */
function Rails({
  w,
  h,
  t,
  z,
  depth,
  material,
  bevel = 0,
}: {
  w: number;
  h: number;
  t: number;
  z: number;
  depth: number;
  material: THREE.Material;
  bevel?: number;
}) {
  const ow = w + 2 * t;
  const oh = h + 2 * t;
  const geo = useMemo(() => {
    const opts = (): THREE.ExtrudeGeometryOptions => ({
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 1,
      steps: 1,
    });
    return { long: new THREE.ExtrudeGeometry(railShape(ow, t), opts()), tall: new THREE.ExtrudeGeometry(railShape(oh, t), opts()) };
  }, [ow, oh, t, depth, bevel]);
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={geo.long} material={material} position={[0, oh / 2, 0]} />
      <mesh geometry={geo.tall} material={material} position={[ow / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} />
      <mesh geometry={geo.long} material={material} position={[0, -oh / 2, 0]} rotation={[0, 0, Math.PI]} />
      <mesh geometry={geo.tall} material={material} position={[-ow / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
}

/** flat back faces of the four rails (wood grain running along each rail) */
function RailBacks({ w, h, t, z, material }: { w: number; h: number; t: number; z: number; material: THREE.Material }) {
  const ow = w + 2 * t;
  const oh = h + 2 * t;
  const geo = useMemo(() => ({ long: new THREE.ShapeGeometry(railShape(ow, t)), tall: new THREE.ShapeGeometry(railShape(oh, t)) }), [ow, oh, t]);
  const place: [THREE.BufferGeometry, [number, number, number], number][] = [
    [geo.long, [0, oh / 2, z], 0],
    [geo.tall, [ow / 2, 0, z], -Math.PI / 2],
    [geo.long, [0, -oh / 2, z], Math.PI],
    [geo.tall, [-ow / 2, 0, z], Math.PI / 2],
  ];
  return (
    <>
      {place.map(([g, p, r], i) => (
        <group key={i} position={p} rotation={[0, 0, r]}>
          <mesh geometry={g} material={material} rotation={BACK} />
        </group>
      ))}
    </>
  );
}

function LBracket({ x, y, z, sx, sy, color }: { x: number; y: number; z: number; sx: number; sy: number; color: string }) {
  const geo = useMemo(() => {
    const L = 1.1;
    const W = 0.25;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(-L, 0);
    s.lineTo(-L, -W);
    s.lineTo(-W, -W);
    s.lineTo(-W, -L);
    s.lineTo(0, -L);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false });
  }, []);
  const holes = [
    [-0.35, -0.125],
    [-0.8, -0.125],
    [-0.125, -0.35],
    [-0.125, -0.8],
  ];
  return (
    <group position={[x, y, z]} scale={[sx, sy, 1]}>
      <mesh geometry={geo} position={[0, 0, -0.035]}>
        <meshPhysicalMaterial color={color} metalness={0.9} roughness={0.4} />
      </mesh>
      {holes.map(([hx, hy], i) => (
        <mesh key={i} position={[hx, hy, -0.0365]} rotation={BACK}>
          <circleGeometry args={[0.045, 16]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function FrameModel({ art, w, h, white }: { art: HTMLCanvasElement; w: number; h: number; white: boolean }) {
  const f = 0.9; // moulding face width
  const lip = 0.15;
  const D = 1; // moulding depth
  const recess = 3 * IN_MM;
  const map = useMemo(() => artTexFrom(art), [art]);
  const shade = useMemo(() => innerShadowTex(w, h), [w, h]);
  const mats = useMemo(() => {
    const rib = ribNormal();
    const moulding = new THREE.MeshPhysicalMaterial({
      color: white ? "#F4F4F1" : "#1A1A1A",
      roughness: white ? 0.5 : 0.55,
      normalMap: rib,
      normalScale: new THREE.Vector2(0.9, 0.9),
      clearcoat: 0.15,
      clearcoatRoughness: 0.5,
    });
    const lipMat = new THREE.MeshPhysicalMaterial({ color: white ? "#e9e9e5" : "#111111", roughness: 0.6 });
    const backWood = new THREE.MeshStandardMaterial({
      map: woodTex(white ? "#EDEDEA" : "#1d1b19", white ? "#c9c8c2" : "#3a3633", [0.25, 0.25], white ? 3 : 7),
      roughness: 0.9,
    });
    const rebate = new THREE.MeshStandardMaterial({
      map: woodTex(white ? "#f2f2ef" : "#161514", white ? "#d2d1cb" : "#33302d", [0.2, 0.2], 11),
      roughness: 0.92,
    });
    return { moulding, lipMat, backWood, rebate };
  }, [white]);
  const kraft = useMemo(() => boardTex("#9C6B4C", w, h), [w, h]);
  const iw = w + 2 * lip; // opening behind the moulding
  const ih = h + 2 * lip;
  const ow = iw + 2 * f;
  const oh = ih + 2 * f;
  const bz = -D; // back plane
  return (
    <group>
      {/* moulding: flat ribbed face, mitred corners, slight outer bevel */}
      <Rails w={iw} h={ih} t={f} z={bz} depth={D} material={mats.moulding} bevel={0.03} />
      {/* stepped inner lip dropping toward the print */}
      <Rails w={w} h={h} t={lip} z={bz} depth={D - 0.08} material={mats.lipMat} />
      {/* glossy-laminated print, recessed 3 mm, with the shadow line at the lip */}
      <mesh position={[0, 0, -0.08 - recess]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={map} roughness={0.15} clearcoat={0.8} clearcoatRoughness={0.06} />
      </mesh>
      <mesh position={[0, 0, -0.08 - recess + 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={shade} transparent depthWrite={false} />
      </mesh>

      {/* ── back ── */}
      <RailBacks w={iw} h={ih} t={f} z={bz - 0.001} material={mats.backWood} />
      <mesh position={[0, 0, bz + 0.32]} rotation={BACK} material={mats.rebate}>
        <planeGeometry args={[iw, ih]} />
      </mesh>
      <mesh position={[0, 0, bz + 0.3]} rotation={BACK}>
        <planeGeometry args={[Math.max(1, iw - 1.2), Math.max(1, ih - 1.2)]} />
        <meshStandardMaterial map={kraft} roughness={0.95} />
      </mesh>
      <Stamp y={-ih / 2 + 1.5} z={bz + 0.29} w={Math.min(3.2, iw * 0.34)} />
      <KeyholeHanger y={oh / 2 - f / 2} z={bz - 0.02} />
      {[
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ].map(([sx, sy]) => (
        <LBracket key={`${sx}${sy}`} x={sx * (ow / 2 - 0.2)} y={sy * (oh / 2 - 0.2)} z={bz - 0.001} sx={sx} sy={sy} color={white ? "#6F7278" : "#A9ADB2"} />
      ))}
    </group>
  );
}

function CanvasModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const D = 1.25;
  const map = useMemo(() => artTexFrom(art), [art]);
  const weave = useMemo(() => weaveNormal(w, h), [w, h]);
  const sides = useMemo(
    () => ({
      right: wrapSideTex(art, "right", D / w),
      left: wrapSideTex(art, "left", D / w),
      top: wrapSideTex(art, "top", D / h),
      bottom: wrapSideTex(art, "bottom", D / h),
    }),
    [art, w, h],
  );
  const pine = useMemo(() => woodTex("#E7E2D8", "#c4b9a4", [0.3, 0.3], 5), []);
  const mdf = useMemo(() => boardTex("#8B7A5A", w, h), [w, h]);
  // each side gets a weave sized to its own shape (the front one squeezed onto a 1.25" strip shimmered)
  const sideWeave = useMemo(() => ({ v: weaveNormal(D, h), hz: weaveNormal(w, D) }), [w, h]);
  const sideMat = (t: THREE.Texture, vertical: boolean) => (
    <meshStandardMaterial map={t} roughness={0.85} normalMap={vertical ? sideWeave.v : sideWeave.hz} normalScale={new THREE.Vector2(0.15, 0.15)} />
  );
  // the stretcher bars stop just inside the wrapped sides so the two surfaces never overlap (that flickered)
  const inset = 0.04;
  const bar = 1.5;
  const barT = 0.75;
  return (
    <group>
      {/* front: matte canvas with a visible weave */}
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={map} roughness={0.85} normalMap={weave} normalScale={new THREE.Vector2(0.18, 0.18)} />
      </mesh>
      {/* gallery-wrapped sides (mirrored edges) */}
      <mesh position={[w / 2, 0, -D / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[D, h]} />
        {sideMat(sides.right, true)}
      </mesh>
      <mesh position={[-w / 2, 0, -D / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[D, h]} />
        {sideMat(sides.left, true)}
      </mesh>
      <mesh position={[0, h / 2, -D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, D]} />
        {sideMat(sides.top, false)}
      </mesh>
      <mesh position={[0, -h / 2, -D / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, D]} />
        {sideMat(sides.bottom, false)}
      </mesh>
      {/* ── back ── */}
      {/* open pine stretcher bars */}
      {[
        [0, h / 2 - inset - bar / 2, w - 2 * inset, bar, true],
        [0, -h / 2 + inset + bar / 2, w - 2 * inset, bar, true],
        [w / 2 - inset - bar / 2, 0, bar, h - 2 * bar - 2 * inset, false],
        [-w / 2 + inset + bar / 2, 0, bar, h - 2 * bar - 2 * inset, false],
      ].map(([x, y, bw, bh, horiz], i) => (
        <mesh key={i} position={[x as number, y as number, -D + barT / 2]} rotation={[0, 0, horiz ? 0 : Math.PI / 2]}>
          <boxGeometry args={horiz ? [bw as number, bh as number, barT] : [bh as number, bw as number, barT]} />
          <meshStandardMaterial map={pine} roughness={0.8} />
        </mesh>
      ))}
      {/* recessed MDF dust cover inside the bars */}
      <mesh position={[0, 0, -D + barT - 0.05]} rotation={BACK}>
        <planeGeometry args={[w - 2 * bar + 0.02, h - 2 * bar + 0.02]} />
        <meshStandardMaterial map={mdf} roughness={0.95} />
      </mesh>
      <KeyholeHanger y={h / 2 - bar / 2} z={-D - 0.02} />
      <Stamp y={-h / 2 + bar + 1.2} z={-D + barT - 0.06} w={Math.min(3, (w - 2 * bar) * 0.4)} />
    </group>
  );
}

function Standoff({ x, y, panelT }: { x: number; y: number; panelT: number }) {
  const steel = <meshPhysicalMaterial color="#C8CCD0" metalness={1} roughness={0.25} />;
  return (
    <group position={[x, y, 0]}>
      {/* cap on the front face */}
      <mesh position={[0, 0, panelT / 2 + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 40]} />
        {steel}
      </mesh>
      <mesh position={[0, 0, panelT / 2 + 0.201]}>
        <ringGeometry args={[0.07, 0.12, 6]} />
        <meshStandardMaterial color="#2b2e33" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* barrel behind the panel, 1 in of stand-off */}
      <mesh position={[0, 0, -panelT / 2 - 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 1, 40]} />
        {steel}
      </mesh>
    </group>
  );
}

function FloatingModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const t = 4.5 * IN_MM;
  const b = 0.05 * w;
  const pw = w + 2 * b;
  const ph = h + 2 * b;
  const map = useMemo(() => artTexFrom(art), [art]);
  const mats = useMemo(() => {
    // the clear border must show the studio backdrop (outside the WebGL canvas), so this panel uses a
    // see-through glossy surface rather than transmission, which can only refract what is rendered
    const edge = new THREE.MeshPhysicalMaterial({ color: "#A8D8CC", transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
    const face = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.14, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false });
    return [edge, edge, edge, edge, face, face];
  }, []);
  return (
    <group>
      <mesh position={[0, 0, -t / 2 - 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={map} roughness={0.35} clearcoat={1} clearcoatRoughness={0.03} />
      </mesh>
      <mesh position={[0, 0, -t / 2 - 0.004]} rotation={BACK}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      <mesh material={mats}>
        <boxGeometry args={[pw, ph, t]} />
      </mesh>
      {[
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ].map(([sx, sy]) => (
        <Standoff key={`${sx}${sy}`} x={sx * (w / 2 + b / 2)} y={sy * (h / 2 + b / 2)} panelT={t} />
      ))}
    </group>
  );
}

/**
 * Ceramic mug (11 oz: 3.25" across, 3.8" tall). The print wraps the body, centred on the front with
 * the gap at the handle, like a sublimation mug; the inside, rim and handle take the chosen colour.
 */
function MugModel({ art, w, h, tint }: { art: HTMLCanvasElement; w: number; h: number; tint: string }) {
  const r = 1.625;
  const H = Math.max(3.8, h + 0.6);
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }, [art]);
  const span = Math.min(w / r, Math.PI * 2 - 0.5); // radians of the body the print covers
  const ceramic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#FBFBFA", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }), []);
  const accent = useMemo(() => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }), [tint]);
  return (
    // turned so the handle shows on the right with most of the print facing you
    <group rotation={[0, -0.6, 0]}>
      {/* body */}
      <mesh material={ceramic}>
        <cylinderGeometry args={[r, r * 0.97, H, 96, 1, true]} />
      </mesh>
      {/* wrap print, a hair proud of the glaze */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[r + 0.004, r * 0.97 + 0.004, h, 128, 1, true, -span / 2, span]} />
        <meshPhysicalMaterial map={map} roughness={0.22} clearcoat={1} clearcoatRoughness={0.04} />
      </mesh>
      {/* coloured inside, base and rim */}
      <mesh material={accent}>
        <cylinderGeometry args={[r - 0.12, r * 0.97 - 0.12, H - 0.02, 96, 1, true]} />
      </mesh>
      <mesh position={[0, -H / 2 + 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]} material={accent}>
        <circleGeometry args={[r - 0.12, 64]} />
      </mesh>
      <mesh position={[0, H / 2, 0]} rotation={[Math.PI / 2, 0, 0]} material={accent}>
        <torusGeometry args={[r - 0.06, 0.06, 12, 96]} />
      </mesh>
      <mesh position={[0, -H / 2, 0]} rotation={[Math.PI / 2, 0, 0]} material={ceramic}>
        <circleGeometry args={[r * 0.97, 64]} />
      </mesh>
      {/* handle, at the back where the print leaves a gap */}
      {/* a C of 207°, centred on the outward direction, its ends sunk just into the body */}
      <mesh position={[0, 0.05, -r - 0.27]} rotation={[0, Math.PI / 2, -(Math.PI * 1.15) / 2]} material={accent}>
        <torusGeometry args={[0.95, 0.19, 24, 64, Math.PI * 1.15]} />
      </mesh>
    </group>
  );
}

/** non-wall products: a plain print board */
function PlainModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  return (
    <group>
      <mesh position={[0, 0, 0.001]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={map} roughness={0.35} clearcoat={0.3} />
      </mesh>
      <mesh position={[0, 0, -0.06]}>
        <boxGeometry args={[w, h, 0.12]} />
        <meshStandardMaterial color="#f4f2ee" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** overall outer size of a finish, for fitting the camera and placing the contact shadow */
function outerSize(finish: FinishId | undefined, w: number, h: number, model?: "mug") {
  if (model === "mug") return [5.2, Math.max(3.8, h + 0.6)];
  if (finish === "black" || finish === "white") return [w + 2.1, h + 2.1];
  if (finish === "floating") return [w * 1.1, h + w * 0.1];
  return [w, h];
}

/** places the camera for the default pose and fits the object to the view */
function Rig({ ow, oh }: { ow: number; oh: number }) {
  const get = useThree((s) => s.get);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  useLayoutEffect(() => {
    const { camera, controls } = get();
    const cam = camera as THREE.PerspectiveCamera;
    const half = (cam.fov * DEG) / 2;
    const aspect = width / Math.max(1, height);
    const dist = Math.max((oh * 1.5) / 2 / Math.tan(half), (ow * 1.5) / 2 / (Math.tan(half) * aspect));
    // default pose: front-facing with a slight 3/4 turn (about −12° Y, 4° X)
    cam.position.setFromSpherical(new THREE.Spherical(dist, (90 - 4) * DEG, 12 * DEG));
    cam.near = dist / 50;
    cam.far = dist * 10;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    (controls as { update?: () => void } | null)?.update?.();
  }, [get, width, height, ow, oh]);
  return null;
}

/**
 * Entrance swing: the piece turns in from the left, overshoots a little and settles on the default
 * pose (a damped swing, about 5 s). As it turns, the tilted studio strip light in the environment
 * slides across the glossy finishes as a sweeping shine; matte canvas stays matte, like the real thing.
 */
function Swing({ play, children }: { play: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    if (!play) {
      start.current = null;
      g.rotation.y = -SWING_FROM;
      return;
    }
    if (start.current === null) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current;
    g.rotation.y = t > 5.5 ? 0 : -SWING_FROM * Math.cos(t * 2) * Math.exp(-t * 0.9);
  });
  return <group ref={ref}>{children}</group>;
}
const SWING_FROM = 0.55; // radians (about 31°)

/** the photo's long side in device pixels at the default pose (the camera fits the piece to 1/1.5 of the view) */
function useArtPixels(ow: number, oh: number, w: number, h: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const inch = Math.min(r.height / (oh * 1.5), r.width / (ow * 1.5));
      // a little headroom for the swing toward the camera, rounded so small resizes don't rebuild it
      setPx(Math.ceil((Math.max(w, h) * inch * dpr * 1.15) / 128) * 128);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ow, oh, w, h]);
  return [ref, px] as const;
}

export default function Viewer3D({ art, finish, w, h, model, tint = "#FFFFFF" }: { art: string; finish?: FinishId; w: number; h: number; model?: "mug"; tint?: string }) {
  const [ow, oh] = outerSize(finish, w, h, model);
  const [boxRef, artPx] = useArtPixels(ow, oh, w, h);
  const artCanvas = useArtCanvas(art, w / h, artPx);
  const key = `${model ?? finish}-${w}-${h}`;
  const [shownKey, setShownKey] = useState<string | null>(null);
  // a short "building" state on every change of finish or size, then a 250 ms fade-in
  useEffect(() => {
    if (!artCanvas) return;
    const t = window.setTimeout(() => setShownKey(key), 380);
    return () => window.clearTimeout(t);
  }, [key, artCanvas]);
  const ready = !!artCanvas && shownKey === key;
  const cool = finish === "white";

  return (
    <div
      ref={boxRef}
      className="relative size-full cursor-grab active:cursor-grabbing"
      style={{
        background: cool
          ? "radial-gradient(ellipse 85% 80% at 50% 32%, #C9D1DC 0%, #B4BFCD 55%, #9FACBE 100%)"
          : "radial-gradient(ellipse 85% 80% at 50% 32%, #EEF0F2 0%, #DDE0E4 55%, #CDD1D7 100%)",
      }}
    >
      {/* soft drop shadow down-right, separated from the piece */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 rounded-[18px] bg-black/25 blur-[25px] transition-opacity duration-300"
        style={{ width: "44%", height: `${Math.min(70, (44 * oh) / ow)}%`, transform: "translate(-44%, -44%)", opacity: ready ? 1 : 0 }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 transition-opacity duration-[250ms]" style={{ opacity: ready ? 1 : 0 }}>
        {artCanvas && (
          <Canvas
            key={key}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true, outputColorSpace: THREE.SRGBColorSpace }}
            // Neutral (Khronos PBR) tone mapping keeps the customer's photo colours true; ACES greyed and shifted them
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.NeutralToneMapping;
            }}
            camera={{ fov: 30, position: [0, 0, 40] }}
            style={{ touchAction: "none" }}
          >
            <ambientLight intensity={0.25} />
            {/* large soft key from the upper-left, fill from the right */}
            <directionalLight position={[-20, 24, 26]} intensity={1.6} />
            <directionalLight position={[24, 4, 14]} intensity={0.55} />
            <directionalLight position={[0, 6, -30]} intensity={0.7} />
            {/* studio softbox reflections (no download: built from light formers) */}
            <Environment resolution={256} frames={1}>
              <Lightformer form="rect" intensity={4} position={[-6, 6, 8]} rotation={[0, 0.5, -0.6]} scale={[12, 3, 1]} />
              <Lightformer form="rect" intensity={2.5} position={[7, 2, 6]} rotation={[0, -0.6, 0.4]} scale={[3, 10, 1]} />
              <Lightformer form="rect" intensity={1.5} position={[0, 9, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
              <Lightformer form="rect" intensity={1} position={[0, 0, -10]} scale={[14, 8, 1]} />
              {/* the shine: a thin tilted strip, off to the left, that the gloss catches mid-swing */}
              <Lightformer form="rect" intensity={7} position={[-5.7, 0.6, 8.2]} rotation={[0, -35 * DEG, 28 * DEG]} scale={[0.55, 18, 1]} />
            </Environment>
            <Swing play={ready}>
              {finish === "acrylic" && <AcrylicModel art={artCanvas} w={w} h={h} />}
              {(finish === "black" || finish === "white") && <FrameModel art={artCanvas} w={w} h={h} white={finish === "white"} />}
              {finish === "canvas" && <CanvasModel art={artCanvas} w={w} h={h} />}
              {finish === "floating" && <FloatingModel art={artCanvas} w={w} h={h} />}
              {model === "mug" && <MugModel art={artCanvas} w={w} h={h} tint={tint} />}
              {!finish && !model && <PlainModel art={artCanvas} w={w} h={h} />}
            </Swing>
            <ContactShadows position={[0, -oh / 2 - 0.6, 0]} opacity={0.3} scale={Math.max(ow, oh) * 2.2} blur={2.6} far={oh} />
            <OrbitControls
              makeDefault
              enableZoom={false}
              enablePan={false}
              enableDamping
              dampingFactor={0.08}
              rotateSpeed={0.7}
              minPolarAngle={(90 - 60) * DEG}
              maxPolarAngle={(90 + 60) * DEG}
            />
            <Rig ow={ow} oh={oh} />
          </Canvas>
        )}
      </div>
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#ECEAE7]">
          <p className="text-[13px] text-[#9CA3AF]">Building the 3D view...</p>
        </div>
      )}
    </div>
  );
}
