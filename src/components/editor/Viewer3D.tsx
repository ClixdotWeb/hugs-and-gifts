"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { FinishId } from "@/data/finishes";
import { phoneSpec } from "@/data/phone-specs";
import { BELLY_PROFILE, bellyDims, mugShape } from "./mug";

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
    // photos uploaded in the dashboard come from Cloudinary: load them with CORS so they can be drawn into a 3D texture
    if (/^https?:/.test(url)) img.crossOrigin = "anonymous";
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

function FrameModel({ art, w, h, white, wood = false, glitter = false, face = 0.9 }: { art: HTMLCanvasElement; w: number; h: number; white: boolean; wood?: boolean; glitter?: boolean; face?: number }) {
  const f = face; // moulding face width
  const lip = 0.15;
  const D = 1; // moulding depth
  const recess = 3 * IN_MM;
  const map = useMemo(() => artTexFrom(art), [art]);
  const shade = useMemo(() => innerShadowTex(w, h), [w, h]);
  const mats = useMemo(() => {
    const rib = ribNormal();
    const moulding = new THREE.MeshPhysicalMaterial({
      ...(wood ? { map: woodTex("#7A4E2D", "#4e2f19", [0.5, 0.5], 3) } : glitter ? { map: sparkleTex(white ? "#e9e6ee" : "#2a2a30"), metalness: 0.55, roughness: 0.3 } : {}),
      color: wood || glitter ? "#ffffff" : white ? "#F4F4F1" : "#1A1A1A",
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
  }, [white, wood, glitter]);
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


/** turns the mug to show one photo after another (a damped ease), and lets you pick a side */
function MugTurn({ angle, children }: { angle: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (g) g.rotation.y += (angle - g.rotation.y) * Math.min(1, dt * 4.5);
  });
  return (
    <group ref={ref} rotation={[0, angle - 0.9, 0]}>
      {children}
    </group>
  );
}

/** green marble with light veins, drawn once */
function marbleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const base = g.createRadialGradient(256, 256, 40, 256, 256, 300);
  base.addColorStop(0, "#3F6B57");
  base.addColorStop(1, "#24443A");
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  // cloudy patches: soft lighter and darker drifts in the stone
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rr = 30 + rnd() * 90;
    const cl = g.createRadialGradient(x, y, 0, x, y, rr);
    cl.addColorStop(0, rnd() > 0.5 ? "rgba(120,170,145,0.18)" : "rgba(10,30,24,0.22)");
    cl.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = cl;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // veins: long, gently wandering lines that drift one way, each a soft glow with a crisp core
  const vein = (bright: boolean) => {
    let x = rnd() * 512;
    let y = rnd() * 512;
    let ang = -0.5 + rnd() * 0.6;
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < 90; i++) {
      ang += (rnd() - 0.5) * 0.35;
      x += Math.cos(ang) * 6;
      y += Math.sin(ang) * 6;
      pts.push([x, y]);
    }
    const path = () => {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      g.stroke();
    };
    g.save();
    g.filter = "blur(3px)";
    g.strokeStyle = bright ? "rgba(200,228,214,0.28)" : "rgba(150,190,172,0.12)";
    g.lineWidth = bright ? 7 : 4;
    path();
    g.filter = "blur(0.6px)";
    g.strokeStyle = bright ? "rgba(232,246,238,0.7)" : "rgba(178,212,196,0.3)";
    g.lineWidth = bright ? 1.4 : 0.8;
    path();
    g.restore();
  };
  for (let k = 0; k < 14; k++) vein(k % 4 === 0);
  // tiny speckles
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
    g.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * A round green marble coaster under the three-panel mug: veined stone (drawn once into a texture),
 * a softly bevelled edge and a gloss that catches the studio lights.
 */
function MarbleCoaster({ r, H }: { r: number; H: number }) {
  const R = r * 1.55;
  const t = 0.22;
  const map = useMemo(() => marbleTexture(), []);
  const stone = useMemo(() => new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }), [map]);
  const edge = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#2C5144", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }), []);
  return (
    <group position={[0, -H / 2 - t / 2 - 0.002, 0]}>
      <mesh material={[edge, stone, edge]}>
        <cylinderGeometry args={[R, R * 0.97, t, 96]} />
      </mesh>
    </group>
  );
}

/**
 * Ceramic mug (11 oz: 3.2" across, 3.8" tall). A lathe-turned body with a rounded lip and a foot,
 * a coloured inside, and a D-shaped handle at the back. The print wraps the body like a
 * sublimation print, a hair proud of the glaze, and stays bright and sharp: it takes the light's
 * shading from the curve (so it reads as round) but only a soft, wide gloss, never a white glare.
 */
function MugModel({ art, w, h, tint, body }: { art: HTMLCanvasElement; w: number; h: number; tint: string; body?: string }) {
  const { r, H, span } = mugShape(w, h);
  const wall = 0.11;
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }, [art]);

  // outer profile, from the centre of the base up to the outer edge of the lip
  const outer = useMemo(() => {
    const y0 = -H / 2;
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, y0 + 0.04), new THREE.Vector2(r - 0.32, y0 + 0.04), new THREE.Vector2(r - 0.26, y0)];
    // rounded bottom edge
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(r - 0.12 + Math.sin(t) * 0.12, y0 + 0.12 - Math.cos(t) * 0.12));
    }
    pts.push(new THREE.Vector2(r, H / 2 - 0.05));
    // rounded lip over to the inside
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI;
      pts.push(new THREE.Vector2(r - wall / 2 + Math.cos(t) * (wall / 2), H / 2 - 0.05 + Math.sin(t) * 0.05));
    }
    return new THREE.LatheGeometry(pts, 128);
  }, [r, H]);
  // inside wall and floor
  const inner = useMemo(() => {
    const ri = r - wall;
    const top = H / 2 - 0.05;
    const floor = -H / 2 + 0.3;
    const pts: THREE.Vector2[] = [new THREE.Vector2(ri, top)];
    pts.push(new THREE.Vector2(ri, floor + 0.15));
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(ri - 0.15 + Math.cos(t) * 0.15, floor + 0.15 - Math.sin(t) * 0.15));
    }
    pts.push(new THREE.Vector2(0, floor));
    return new THREE.LatheGeometry(pts, 128);
  }, [r, H]);
  // D-shaped handle at the back (−z), its ends sunk into the wall
  const handle = useMemo(() => {
    const hy = H * 0.3;
    const out = 0.95;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, hy + 0.06, -(r - 0.08)),
      new THREE.Vector3(0, hy + 0.12, -(r + out * 0.55)),
      new THREE.Vector3(0, hy * 0.45, -(r + out)),
      new THREE.Vector3(0, -hy * 0.45, -(r + out * 0.98)),
      new THREE.Vector3(0, -hy + 0.02, -(r + out * 0.5)),
      new THREE.Vector3(0, -hy + 0.1, -(r - 0.08)),
    ]);
    return new THREE.TubeGeometry(curve, 96, 0.17, 24, false);
  }, [r, H]);

  const ceramic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: body ?? "#FCFCFB", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), [body]);
  const accent = useMemo(() => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), [tint]);
  // the print: full-strength colour, a soft wide sheen and little mirror reflection, so it never washes out
  const print = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.18, side: THREE.FrontSide }),
    [map],
  );

  return (
    <group>
      <mesh geometry={outer} material={ceramic} />
      <mesh geometry={inner} material={accent} />
      {/* the wrap print, centred on the front with the gap at the handle */}
      <mesh material={print}>
        <cylinderGeometry args={[r + 0.003, r + 0.003, h, 192, 1, true, -span / 2, span]} />
      </mesh>
      <mesh geometry={handle} material={accent} />
    </group>
  );
}

/* ───────────────────────── product models (bottles, cases, wallets, calendars, clocks…) ───────────────────────── */

const METALS: Record<string, { color: string; roughness: number; metalness: number }> = {
  silver: { color: "#D4D8DD", roughness: 0.22, metalness: 1 },
  gold: { color: "#D8B25C", roughness: 0.24, metalness: 1 },
  black: { color: "#26282B", roughness: 0.32, metalness: 0.65 },
};
const metal = (id = "silver") => {
  const m = METALS[id] ?? METALS.silver;
  return new THREE.MeshPhysicalMaterial({ ...m, clearcoat: 0.6, clearcoatRoughness: 0.15 });
};

/** a rounded rectangle (or circle / heart) outline, centred */
function outline(w: number, h: number, r: number, shape: string = "rectangle") {
  const s = new THREE.Shape();
  if (shape === "circle") {
    s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0);
    return s;
  }
  if (shape === "heart") {
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + w / 2, y + h * 0.05);
    s.bezierCurveTo(x + w * 0.1, y + h * 0.42, x - w * 0.02, y + h * 0.82, x + w * 0.27, y + h * 0.97);
    s.bezierCurveTo(x + w * 0.4, y + h * 1.03, x + w * 0.48, y + h * 0.92, x + w / 2, y + h * 0.8);
    s.bezierCurveTo(x + w * 0.52, y + h * 0.92, x + w * 0.6, y + h * 1.03, x + w * 0.73, y + h * 0.97);
    s.bezierCurveTo(x + w * 1.02, y + h * 0.82, x + w * 0.9, y + h * 0.42, x + w / 2, y + h * 0.05);
    return s;
  }
  const rr = Math.min(r, w / 2, h / 2);
  s.moveTo(-w / 2 + rr, -h / 2);
  s.lineTo(w / 2 - rr, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
  s.lineTo(w / 2, h / 2 - rr);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
  s.lineTo(-w / 2 + rr, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr);
  s.lineTo(-w / 2, -h / 2 + rr);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
  return s;
}

/** a flat face cut to an outline, its texture mapped across the outline's box */
function faceGeo(shape: THREE.Shape, w: number, h: number) {
  const g = new THREE.ShapeGeometry(shape, 48);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

/** a slab cut to an outline, centred on z = 0, with softly rounded edges */
function slabGeo(shape: THREE.Shape, depth: number, bevel = 0.02) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 48 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

/** a fine pebbled grain (normal map), made once */
let leatherGrain: THREE.Texture | null = null;
function grainTex() {
  if (leatherGrain) return leatherGrain;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const pts = Array.from({ length: 160 }, () => [rnd(), rnd(), 0.03 + rnd() * 0.05] as const);
  leatherGrain = normalTex(
      128,
      (x, y) => {
        let v = 0;
        for (const [px, py, r] of pts) {
          const d = Math.hypot(x - px, y - py);
          if (d < r) v = Math.max(v, Math.cos((d / r) * Math.PI * 0.5));
        }
        return v;
      },
      1.4,
      [6, 6],
    );
  return leatherGrain;
}

/** leather: base colour with a fine pebbled grain */
function useLeather(color: string) {
  return useMemo(() => {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, normalMap: grainTex(), normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.4, sheenRoughness: 0.6 });
  }, [color]);
}

/** printed photo surface: full colour, a soft sheen and no white glare */
const printMat = (map: THREE.Texture, gloss = 0.35) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5 - gloss * 0.35, clearcoat: gloss, clearcoatRoughness: 0.3, envMapIntensity: 0.3 });

/* ── water bottle ── */
function BottleModel({ art, w, h, body, variant = "cap" }: { art: HTMLCanvasElement; w: number; h: number; body?: string; variant?: string }) {
  const r = w / (0.82 * 2 * Math.PI);
  const H = h + 3.6;
  const neckR = r * 0.62;
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }, [art]);
  const geo = useMemo(() => {
    const y0 = -H / 2;
    const pts = [new THREE.Vector2(0, y0), new THREE.Vector2(r - 0.18, y0)];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(r - 0.18 + Math.sin(t) * 0.18, y0 + 0.18 - Math.cos(t) * 0.18));
    }
    const shoulder = H / 2 - 1.25;
    pts.push(new THREE.Vector2(r, shoulder));
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      pts.push(new THREE.Vector2(r - (r - neckR) * (1 - Math.cos((t * Math.PI) / 2)), shoulder + Math.sin((t * Math.PI) / 2) * 0.95));
    }
    pts.push(new THREE.Vector2(neckR, H / 2 - 0.1), new THREE.Vector2(neckR * 0.9, H / 2 - 0.1));
    return new THREE.LatheGeometry(pts, 128);
  }, [r, H, neckR]);
  const coat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: body ?? "#F4F4F2", roughness: 0.36, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.25 }), [body]);
  const steel = useMemo(() => metal("silver"), []);
  const plastic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#2C3036", roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 }), []);
  const print = useMemo(() => printMat(map, 0.3), [map]);
  const span = Math.min(w / r, Math.PI * 2 * 0.9);
  const top = H / 2;
  return (
    <group position={[0, -0.45, 0]}>
      <mesh geometry={geo} material={coat} />
      <mesh material={print} position={[0, -0.35, 0]}>
        <cylinderGeometry args={[r + 0.004, r + 0.004, h, 192, 1, true, -span / 2, span]} />
      </mesh>
      {/* steel collar */}
      <mesh position={[0, top - 0.05, 0]} material={steel}>
        <cylinderGeometry args={[neckR * 1.02, neckR * 1.02, 0.12, 64]} />
      </mesh>
      {variant === "cap" && (
        <group position={[0, top + 0.45, 0]}>
          <mesh material={steel}>
            <cylinderGeometry args={[neckR * 1.08, neckR * 1.08, 0.8, 64]} />
          </mesh>
          {/* grip ridges */}
          {Array.from({ length: 36 }, (_, i) => (
            <mesh key={i} position={[Math.sin((i / 36) * Math.PI * 2) * neckR * 1.08, -0.05, Math.cos((i / 36) * Math.PI * 2) * neckR * 1.08]} rotation={[0, (i / 36) * Math.PI * 2, 0]} material={steel}>
              <boxGeometry args={[0.035, 0.55, 0.03]} />
            </mesh>
          ))}
          <mesh position={[0, 0.42, 0]} material={steel}>
            <sphereGeometry args={[neckR * 1.08, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      )}
      {variant !== "cap" && (
        <group position={[0, top + 0.3, 0]}>
          <mesh material={plastic}>
            <cylinderGeometry args={[neckR * 1.1, neckR * 1.12, 0.6, 64]} />
          </mesh>
          <mesh position={[0, 0.32, 0]} material={plastic}>
            <cylinderGeometry args={[neckR * 0.95, neckR * 1.1, 0.12, 64]} />
          </mesh>
          {variant === "sipper" ? (
            <mesh position={[0, 0.62, neckR * 0.35]} rotation={[0.35, 0, 0]} material={plastic}>
              <cylinderGeometry args={[0.16, 0.2, 0.6, 32]} />
            </mesh>
          ) : (
            <mesh position={[0, 0.48, neckR * 0.35]} material={plastic}>
              <boxGeometry args={[neckR * 0.9, 0.2, neckR * 0.9]} />
            </mesh>
          )}
          {/* carry loop */}
          <mesh position={[0, 0.5, -neckR * 0.55]} rotation={[0, Math.PI / 2, 0]} material={coat}>
            <torusGeometry args={[0.42, 0.075, 16, 48, Math.PI]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ── phone case: the phone's own size, corners and camera layout (see data/phone-specs.ts) ── */
function PhoneModel({ art, w, h, variant = "hard", phone }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; phone?: string }) {
  const spec = useMemo(() => phoneSpec(phone), [phone]);
  // the case is a hair bigger than the phone; the print covers its back
  const W = w + 0.1;
  const Hh = h + 0.1;
  const d = 0.42;
  const r = Math.min(W * spec.r + 0.05, W / 2);
  const map = useMemo(() => artTexFrom(art), [art]);
  const shell = useMemo(() => slabGeo(outline(W, Hh, r), d, 0.08), [W, Hh, r]);
  const back = useMemo(() => faceGeo(outline(W - 0.12, Hh - 0.12, Math.max(0.02, r - 0.06)), W - 0.12, Hh - 0.12), [W, Hh, r]);
  const leather = useLeather("#6E4429");
  const rim = useMemo(
    () =>
      variant === "glass"
        ? new THREE.MeshPhysicalMaterial({ color: "#101114", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 })
        : new THREE.MeshPhysicalMaterial({ color: "#F1F2F3", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15 }),
    [variant],
  );
  const face = useMemo(
    () => (variant === "glass" ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.45 }) : printMat(map, variant === "leather" ? 0.1 : 0.45)),
    [map, variant],
  );
  const lensGlass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0b0c0f", roughness: 0.05, clearcoat: 1, metalness: 0.2 }), []);
  const ring = useMemo(() => metal("silver"), []);
  const islandMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#17181b", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), []);
  // camera positions are fractions of the width from the top-left of the back
  const px = (fx: number) => -W / 2 + fx * W;
  const py = (fy: number) => Hh / 2 - fy * W;
  const isl = spec.cam.island;
  const islandGeo = useMemo(() => {
    if (!isl) return null;
    const iw = isl.w * W;
    const ih = isl.h * W;
    const shape = isl.shape === "circle" ? outline(iw, ih, iw, "circle") : outline(iw, ih, isl.shape === "pill" ? Math.min(iw, ih) / 2 : Math.min(iw, ih) * (isl.full ? 0.22 : 0.26));
    return slabGeo(shape, spec.flip ? 0.03 : 0.09, 0.02);
  }, [isl, W, spec.flip]);
  const top = d / 2 + (isl ? (spec.flip ? 0.03 : 0.09) : 0.005);
  return (
    <group>
      <mesh geometry={shell} material={variant === "leather" ? leather : rim} />
      <mesh geometry={back} material={face} position={[0, 0, d / 2 + 0.002]} />
      {/* the camera island (or the cover screen of a flip phone) */}
      {isl && islandGeo && (
        <mesh geometry={islandGeo} position={[px(isl.x + isl.w / 2), py(isl.y + isl.h / 2), d / 2 + (spec.flip ? 0.017 : 0.047)]} material={islandMat} />
      )}
      {spec.cam.lenses.map((l, i) => (
        <group key={i} position={[px(l.x), py(l.y), top]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={ring}>
            <cylinderGeometry args={[l.r * W, l.r * W, 0.06, 40]} />
          </mesh>
          <mesh position={[0, 0, 0.032]} material={lensGlass}>
            <circleGeometry args={[l.r * W * 0.76, 40]} />
          </mesh>
        </group>
      ))}
      {spec.cam.flash && (
        <mesh position={[px(spec.cam.flash.x), py(spec.cam.flash.y), top + 0.002]}>
          <circleGeometry args={[W * 0.03, 24]} />
          <meshStandardMaterial color="#f4f1e6" emissive="#f4efe0" emissiveIntensity={0.3} />
        </mesh>
      )}
    </group>
  );
}

/* ── leather bi-fold wallet, open, the photo behind its window ── */
function WalletModel({ art, w, h, body }: { art: HTMLCanvasElement; w: number; h: number; body?: string }) {
  const colour = body ?? "#A8683A";
  const PW = w + 0.95; // one half: 4.45 in
  const PH = h + 1.1; // 3.6 in tall
  const t = 0.1; // outer leather
  const open = 0.62; // each half turned towards you, like a book standing open
  const r = 0.26; // corner radius
  const leather = useLeather(colour);
  const lining = useLeather(new THREE.Color(colour).multiplyScalar(0.82).getStyle());
  // edge paint: the cut edges are sealed a little darker and glossier
  const edge = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(colour).multiplyScalar(0.55), roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25 }), [colour]);
  const map = useMemo(() => artTexFrom(art), [art]);
  // one half's outline, square at the spine and rounded at the outer corners
  const halfShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -PH / 2);
    s.lineTo(PW - r, -PH / 2);
    s.quadraticCurveTo(PW, -PH / 2, PW, -PH / 2 + r);
    s.lineTo(PW, PH / 2 - r);
    s.quadraticCurveTo(PW, PH / 2, PW - r, PH / 2);
    s.lineTo(0, PH / 2);
    s.lineTo(0, -PH / 2);
    return s;
  }, [PW, PH]);
  const shell = useMemo(() => slabGeo(halfShape, t, 0.03), [halfShape]);
  // stitching: a dashed line just inside the edge, on both faces
  const stitch = useMemo(
    () =>
      canvasTex(1024, Math.round((1024 * PH) / PW), (c) => {
        const W = c.canvas.width;
        const Hc = c.canvas.height;
        const inset = 26;
        const rr = (r / PW) * W;
        c.clearRect(0, 0, W, Hc);
        c.strokeStyle = "rgba(240,226,200,0.9)";
        c.lineWidth = 4;
        c.setLineDash([14, 9]);
        c.beginPath();
        c.moveTo(0, inset);
        c.lineTo(W - inset - rr, inset);
        c.quadraticCurveTo(W - inset, inset, W - inset, inset + rr);
        c.lineTo(W - inset, Hc - inset - rr);
        c.quadraticCurveTo(W - inset, Hc - inset, W - inset - rr, Hc - inset);
        c.lineTo(0, Hc - inset);
        c.stroke();
      }),
    [PW, PH],
  );
  // the debossed mark on the outside
  const mark = useMemo(
    () =>
      canvasTex(512, 256, (c) => {
        c.clearRect(0, 0, 512, 256);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "700 120px Georgia, serif";
        c.fillStyle = "rgba(255,255,255,0.16)";
        c.fillText("H&G", 258, 134);
        c.fillStyle = "rgba(0,0,0,0.38)";
        c.fillText("H&G", 256, 130);
      }),
    [],
  );
  // the photo frame: leather with a rounded window cut out
  const frameGeo = useMemo(() => {
    const s = outline(PW - 0.3, PH - 0.3, 0.18);
    s.holes.push(outline(w, h, 0.12) as unknown as THREE.Path);
    return slabGeo(s, 0.05, 0.012);
  }, [PW, PH, w, h]);
  const windowGeo = useMemo(() => faceGeo(outline(w, h, 0.12), w, h), [w, h]);
  const cardColours = ["#2F5FA8", "#C9A96A", "#C8CDD3"];

  const half = (side: 1 | -1, inside: React.ReactNode) => (
    <group rotation={[0, side * -open, 0]}>
      {/* the half reaches out from the spine (x = 0) */}
      <group scale={[side, 1, 1]}>
        <mesh geometry={shell} material={[leather, edge]} />
        <mesh position={[PW / 2, 0, -t / 2 - 0.002]} rotation={BACK}>
          <planeGeometry args={[PW, PH]} />
          <meshBasicMaterial map={stitch} transparent depthWrite={false} />
        </mesh>
      </group>
      {/* lining and its stitching, facing in */}
      <group position={[(side * PW) / 2, 0, t / 2 + 0.002]}>
        <mesh material={lining}>
          <planeGeometry args={[PW - 0.06, PH - 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.001]} scale={[side, 1, 1]}>
          <planeGeometry args={[PW, PH]} />
          <meshBasicMaterial map={stitch} transparent depthWrite={false} />
        </mesh>
        {inside}
      </group>
    </group>
  );

  return (
    // centred on its middle (the open halves reach towards you), so it turns in place
    <group position={[0, 0, -(PW / 2) * Math.sin(open)]}>
      {/* rounded fold where the halves meet */}
      <mesh position={[0, 0, -0.01]} material={leather}>
        <cylinderGeometry args={[t * 0.75, t * 0.75, PH - 0.02, 32]} />
      </mesh>
      {/* left: three card pockets with cards peeking out */}
      {half(
        -1,
        <group position={[0.08, 0, 0.01]}>
          {[0.62, 0.02, -0.58].map((y, i) => (
            <group key={i} position={[0, y, i * 0.018]}>
              <mesh position={[0, PH * 0.2, -0.004]}>
                <boxGeometry args={[PW - 0.7, 0.5, 0.02]} />
                <meshPhysicalMaterial color={cardColours[i]} roughness={0.3} clearcoat={0.8} metalness={i === 1 ? 0.5 : 0.1} />
              </mesh>
              <mesh material={[lining, edge]} geometry={slabGeo(outline(PW - 0.36, PH * 0.42, 0.06), 0.035, 0.01)} />
            </group>
          ))}
        </group>,
      )}
      {/* right: the photo behind a clear window, in a stitched leather frame */}
      {half(
        1,
        <group position={[0, 0, 0.01]}>
          <mesh position={[0, 0, 0.004]} material={printMat(map, 0.25)}>
            <planeGeometry args={[w + 0.1, h + 0.1]} />
          </mesh>
          <mesh geometry={frameGeo} position={[0, 0, 0.03]} material={[lining, edge]} />
          <mesh geometry={windowGeo} position={[0, 0, 0.032]}>
            <meshPhysicalMaterial transparent opacity={0.1} roughness={0.05} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.4} depthWrite={false} />
          </mesh>
        </group>,
      )}
      {/* debossed mark on the outside of the left half */}
      <group rotation={[0, open, 0]}>
        <mesh position={[-PW / 2, -PH * 0.18, -t / 2 - 0.004]} rotation={BACK}>
          <planeGeometry args={[1.4, 0.7]} />
          <meshBasicMaterial map={mark} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ── calendars: a page with the photo above the month ── */
const MONTH_DAYS = 31;
const FIRST_DOW = 5; // 1 Jan 2027 is a Friday
function calendarPage(art: HTMLCanvasElement, pw: number, ph: number, photoFrac: number, compact = false) {
  return canvasTex(1400, Math.round((1400 * ph) / pw), (c) => {
    const W = c.canvas.width;
    const H = c.canvas.height;
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H);
    // photo, cover-cropped into the top part
    const m = W * 0.045;
    const pwPx = W - 2 * m;
    const phPx = H * photoFrac - m;
    const s = Math.max(pwPx / art.width, phPx / art.height);
    c.save();
    c.beginPath();
    c.rect(m, m, pwPx, phPx);
    c.clip();
    c.drawImage(art, m + (pwPx - art.width * s) / 2, m + (phPx - art.height * s) / 2, art.width * s, art.height * s);
    c.restore();
    // month
    const top = m + phPx + H * 0.03;
    c.fillStyle = "#1b2a41";
    c.textBaseline = "top";
    c.font = `700 ${Math.round(W * (compact ? 0.045 : 0.055))}px Georgia, serif`;
    c.fillText("January", m, top);
    c.fillStyle = "#6b7a90";
    c.font = `500 ${Math.round(W * (compact ? 0.03 : 0.035))}px Georgia, serif`;
    c.textAlign = "right";
    c.fillText("2027", W - m, top + W * 0.012);
    c.textAlign = "left";
    const days = ["S", "M", "T", "W", "T", "F", "S"];
    if (compact) {
      // one strip of dates
      const y = top + W * 0.075;
      const cw = (W - 2 * m) / 16;
      c.font = `600 ${Math.round(W * 0.026)}px Arial, sans-serif`;
      for (let d = 1; d <= 16; d++) {
        const dow = (FIRST_DOW + d - 1) % 7;
        c.fillStyle = dow === 0 ? "#c0392b" : "#1b2a41";
        c.textAlign = "center";
        c.fillText(String(d), m + cw * (d - 0.5), y);
        c.fillStyle = "#9aa6b6";
        c.font = `500 ${Math.round(W * 0.018)}px Arial, sans-serif`;
        c.fillText(days[dow], m + cw * (d - 0.5), y + W * 0.04);
        c.font = `600 ${Math.round(W * 0.026)}px Arial, sans-serif`;
      }
      return;
    }
    const gy = top + W * 0.09;
    const cw = (W - 2 * m) / 7;
    const rh = (H - gy - m) / 6.4;
    c.font = `700 ${Math.round(W * 0.026)}px Arial, sans-serif`;
    c.textAlign = "center";
    days.forEach((d, i) => {
      c.fillStyle = i === 0 ? "#c0392b" : "#6b7a90";
      c.fillText(d, m + cw * (i + 0.5), gy);
    });
    c.strokeStyle = "#e4e8ee";
    c.lineWidth = 2;
    for (let r = 0; r <= 5; r++) {
      c.beginPath();
      c.moveTo(m, gy + rh * 0.55 + r * rh);
      c.lineTo(W - m, gy + rh * 0.55 + r * rh);
      c.stroke();
    }
    c.font = `600 ${Math.round(W * 0.03)}px Arial, sans-serif`;
    for (let d = 1; d <= MONTH_DAYS; d++) {
      const i = FIRST_DOW + d - 1;
      const col = i % 7;
      const row = Math.floor(i / 7);
      c.fillStyle = col === 0 ? "#c0392b" : "#1b2a41";
      c.fillText(String(d), m + cw * (col + 0.5), gy + rh * 0.75 + row * rh);
    }
    c.textAlign = "left";
  });
}

/** twin-loop wire binding along the top edge */
function WireBinding({ width, y, z, gap = 0 }: { width: number; y: number; z: number; gap?: number }) {
  const steel = useMemo(() => metal("silver"), []);
  const n = Math.floor(width / 0.32);
  return (
    <group position={[0, y, z]}>
      {Array.from({ length: n }, (_, i) => {
        const x = -width / 2 + 0.16 + i * 0.32;
        if (gap && Math.abs(x) < gap / 2) return null;
        return (
          <group key={i} position={[x, 0, 0]}>
            {[-0.045, 0.045].map((dx) => (
              <mesh key={dx} position={[dx, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={steel}>
                <torusGeometry args={[0.12, 0.016, 10, 28, Math.PI * 1.6]} />
              </mesh>
            ))}
            <mesh position={[0, -0.02, -0.04]}>
              <circleGeometry args={[0.06, 16]} />
              <meshBasicMaterial color="#3a3f47" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function CalendarModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const page = useMemo(() => calendarPage(art, w, h, 0.56), [art, w, h]);
  const steel = useMemo(() => metal("silver"), []);
  const hanger = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.9, h / 2 - 0.25, 0.02), new THREE.Vector3(0, h / 2 + 0.9, 0.02), new THREE.Vector3(0.9, h / 2 - 0.25, 0.02)], false, "catmullrom", 0.05);
    return new THREE.TubeGeometry(c, 40, 0.02, 8, false);
  }, [h]);
  return (
    <group>
      {/* stiff backing board, then the stack of months */}
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.08]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.03, -0.02]}>
        <boxGeometry args={[w, h - 0.06, 0.06]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={page} roughness={0.55} clearcoat={0.15} clearcoatRoughness={0.5} envMapIntensity={0.3} />
      </mesh>
      <WireBinding width={w} y={h / 2 - 0.12} z={0.02} gap={1.4} />
      <mesh geometry={hanger} material={steel} />
    </group>
  );
}

function DeskCalendarModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const page = useMemo(() => calendarPage(art, w, h, 0.72, true), [art, w, h]);
  const tilt = 16 * DEG;
  const base = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1f2328", roughness: 0.5, clearcoat: 0.4 }), []);
  const back = h * 1.02;
  const top = new THREE.Vector3(0, h * Math.cos(tilt), -h * Math.sin(tilt));
  const backTilt = Math.atan2(1.6 - h * Math.sin(tilt) + 0.2, top.y);
  return (
    <group position={[0, -h / 2, 0.6]}>
      {/* base */}
      <mesh position={[0, -0.05, -1.3]} material={base}>
        <boxGeometry args={[w + 0.3, 0.1, 3.2]} />
      </mesh>
      {/* front pages, leaning back */}
      <group position={[0, 0, 0.2]} rotation={[-tilt, 0, 0]}>
        <mesh position={[0, h / 2, -0.03]} material={base}>
          <boxGeometry args={[w, h, 0.05]} />
        </mesh>
        <mesh position={[0, h / 2, 0.002]}>
          <planeGeometry args={[w, h]} />
          <meshPhysicalMaterial map={page} roughness={0.55} clearcoat={0.15} clearcoatRoughness={0.5} envMapIntensity={0.3} />
        </mesh>
      </group>
      {/* back support */}
      <group position={[0, 0, -2.75]} rotation={[backTilt, 0, 0]}>
        <mesh position={[0, back / 2, 0]} material={base}>
          <boxGeometry args={[w, back, 0.06]} />
        </mesh>
      </group>
      <WireBinding width={w} y={top.y + 0.02} z={top.z + 0.2} />
    </group>
  );
}

/* ── wall clock: the photo is the dial; the hands keep the real time ── */
function ClockModel({ art, w, h, variant = "wood", hands = "black", shape = "circle" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; hands?: string; shape?: string }) {
  const D = Math.min(w, h);
  const R = D / 2;
  const round = shape !== "square" && shape !== "rectangle";
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(D, D, round ? D : D * 0.06, round ? "circle" : "rectangle"), [D, round]);
  const body = useMemo(() => slabGeo(out, variant === "acrylic" ? 0.2 : 0.6, 0.05), [out, variant]);
  const dial = useMemo(() => faceGeo(out, D, D), [out, D]);
  const edge = useMemo(
    () =>
      variant === "acrylic"
        ? new THREE.MeshPhysicalMaterial({ ...glassProps, color: new THREE.Color("#A8D8CC"), opacity: 0.85, emissive: new THREE.Color("#6dbfa8"), emissiveIntensity: 0.15 })
        : new THREE.MeshPhysicalMaterial({ color: "#f3f1ec", roughness: 0.55, clearcoat: 0.3 }),
    [variant],
  );
  const handMat = useMemo(() => (hands === "black" ? new THREE.MeshPhysicalMaterial({ color: "#151618", roughness: 0.35, clearcoat: 0.8 }) : metal(hands)), [hands]);
  const z = (variant === "acrylic" ? 0.1 : 0.3) + 0.004;
  const hRef = useRef<THREE.Group>(null);
  const mRef = useRef<THREE.Group>(null);
  const sRef = useRef<THREE.Group>(null);
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const hr = (d.getHours() % 12) + m / 60;
    if (sRef.current) sRef.current.rotation.z = -(s / 60) * Math.PI * 2;
    if (mRef.current) mRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hRef.current) hRef.current.rotation.z = -(hr / 12) * Math.PI * 2;
  });
  const hand = (len: number, wd: number, back = 0.15) => (
    <mesh position={[0, (len - back * len) / 2, 0]} material={handMat}>
      <boxGeometry args={[wd, len + back * len, 0.03]} />
    </mesh>
  );
  return (
    <group>
      <mesh geometry={body} material={edge} />
      <mesh geometry={dial} position={[0, 0, z]} material={variant === "acrylic" ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.5 }) : printMat(map, 0.45)} />
      {/* hour markers */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const rr = R * (round ? 0.86 : 0.88);
        return (
          <group key={i} position={[Math.sin(a) * rr, Math.cos(a) * rr, z + 0.02]} rotation={[0, 0, -a]}>
            <mesh position={[0, 0, -0.004]}>
              <boxGeometry args={[(i % 3 === 0 ? R * 0.035 : R * 0.022) + 0.05, (i % 3 === 0 ? R * 0.11 : R * 0.07) + 0.05, 0.02]} />
              <meshBasicMaterial color="#000" transparent opacity={0.35} />
            </mesh>
            <mesh>
              <boxGeometry args={[i % 3 === 0 ? R * 0.035 : R * 0.022, i % 3 === 0 ? R * 0.11 : R * 0.07, 0.025]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
      <group position={[0, 0, z + 0.06]}>
        <group ref={hRef}>{hand(R * 0.48, R * 0.045)}</group>
        <group ref={mRef} position={[0, 0, 0.035]}>
          {hand(R * 0.72, R * 0.03)}
        </group>
        <group ref={sRef} position={[0, 0, 0.07]}>
          <mesh position={[0, R * 0.32, 0]}>
            <boxGeometry args={[R * 0.012, R * 0.95, 0.015]} />
            <meshStandardMaterial color="#c0392b" />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]} material={handMat}>
          <cylinderGeometry args={[R * 0.045, R * 0.045, 0.05, 32]} />
        </mesh>
      </group>
    </group>
  );
}

/* ── exam board / writing pad: a board with a steel clip ── */
/** a clear slab: nearly invisible faces, the aqua tint only on the edges (ExtrudeGeometry: group 0 faces, 1 sides) */
const clearSlab = () => [
  new THREE.MeshPhysicalMaterial({ ...glassProps, color: "#ffffff", opacity: 0.08, envMapIntensity: 1.8, depthWrite: false }),
  new THREE.MeshPhysicalMaterial({ ...glassProps, color: new THREE.Color("#A8D8CC"), opacity: 0.85, emissive: new THREE.Color("#6dbfa8"), emissiveIntensity: 0.15 }),
];

function BoardModel({ art, w, h, variant = "mdf" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const t = variant === "acrylic" ? 0.2 : 0.14;
  const shape = useMemo(() => outline(w, h, 0.45), [w, h]);
  const slab = useMemo(() => slabGeo(shape, t, 0.02), [shape, t]);
  const face = useMemo(() => faceGeo(shape, w, h), [shape, w, h]);
  const map = useMemo(() => artTexFrom(art), [art]);
  const edge = useMemo(() => (variant === "acrylic" ? clearSlab() : new THREE.MeshStandardMaterial({ map: woodTex("#9c6f47", "#7a5232", [1, 1], 5), roughness: 0.85 })), [variant]);
  const steel = useMemo(() => metal("silver"), []);
  const cy = h / 2 - 0.85;
  return (
    <group>
      <mesh geometry={slab} material={edge} />
      <mesh geometry={face} position={[0, 0, variant === "acrylic" ? -t / 2 + 0.004 : t / 2 + 0.002]} material={printMat(map, variant === "acrylic" ? 0.1 : 0.4)} />
      {variant === "acrylic" && (
        <mesh geometry={face} position={[0, 0, t / 2 + 0.002]}>
          <meshPhysicalMaterial transparent opacity={0.06} roughness={0.03} clearcoat={1} envMapIntensity={1.2} depthWrite={false} />
        </mesh>
      )}
      {/* clip: base plate, rivets, the sprung lever and its wire pull */}
      <group position={[0, cy, t / 2]}>
        <mesh position={[0, 0.15, 0.03]} material={steel}>
          <boxGeometry args={[3.6, 1.0, 0.06]} />
        </mesh>
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} position={[x, 0.15, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 20]} />
          </mesh>
        ))}
        <mesh position={[0, -0.2, 0.16]} rotation={[-0.32, 0, 0]} material={steel}>
          <boxGeometry args={[3.2, 0.75, 0.05]} />
        </mesh>
        <mesh position={[0, 0.55, 0.22]} rotation={[0, 0, 0]} material={steel}>
          <torusGeometry args={[0.55, 0.035, 12, 40, Math.PI]} />
        </mesh>
      </group>
    </group>
  );
}

/* ── keychain: a tag on a split ring ── */
function KeychainModel({ art, w, h, variant = "metal", finish = "silver", shape = "rectangle" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; finish?: string; shape?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const steel = useMemo(() => metal("silver"), []);
  const t = variant === "wood" ? 0.2 : 0.11;
  const out = useMemo(() => outline(w, h, Math.min(w, h) * 0.14, shape === "square" ? "rectangle" : shape), [w, h, shape]);
  const slab = useMemo(() => slabGeo(out, t, 0.025), [out, t]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  const edge = useMemo(() => (variant === "wood" ? new THREE.MeshStandardMaterial({ map: woodTex("#b88655", "#8a5a33", [1, 1], 9), roughness: 0.75 }) : metal(finish)), [variant, finish]);
  const print = useMemo(() => printMat(map, variant === "wood" ? 0.15 : 0.55), [map, variant]);
  const top = shape === "heart" ? h / 2 - h * 0.1 : h / 2;
  if (variant === "film") return <FilmKeychain art={art} w={w} h={h} />;
  return (
    <group position={[0, -0.55, 0]}>
      <mesh geometry={slab} material={edge} />
      <mesh geometry={face} position={[0, 0, t / 2 + 0.002]} material={print} />
      <mesh geometry={face} position={[0, 0, -t / 2 - 0.002]} rotation={BACK} material={print} />
      {/* hole, jump ring, three links and the key ring */}
      <mesh position={[0, top - 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, t + 0.01, 20]} />
        <meshStandardMaterial color="#2a2c30" />
      </mesh>
      <mesh position={[0, top + 0.02, 0]} rotation={[0, Math.PI / 2, 0]} material={steel}>
        <torusGeometry args={[0.2, 0.03, 12, 40]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, top + 0.32 + i * 0.22, 0]} rotation={[0, i % 2 ? 0 : Math.PI / 2, 0]} material={steel}>
          <torusGeometry args={[0.1, 0.025, 10, 28]} />
        </mesh>
      ))}
      <mesh position={[0, top + 1.42, 0]} rotation={[0, 0.5, 0]} material={steel}>
        <torusGeometry args={[0.62, 0.045, 14, 64]} />
      </mesh>
    </group>
  );
}

function FilmKeychain({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const steel = useMemo(() => metal("silver"), []);
  // the strip of photos pulled out of the canister, gently curling
  const strip = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 80, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + w / 2;
      p.setZ(i, Math.sin(x * 0.55) * 0.35 + x * 0.04);
    }
    g.computeVertexNormals();
    g.translate(w / 2 + 0.55, 0, 0);
    return g;
  }, [w, h]);
  return (
    <group position={[-w / 2 + 0.2, 0, 0]}>
      <mesh rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.6, 0.6, h + 0.5, 48]} />
        <meshPhysicalMaterial color="#1d1f23" roughness={0.35} clearcoat={0.8} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, (s * (h + 0.6)) / 2, 0]} material={steel}>
          <cylinderGeometry args={[0.62, 0.62, 0.1, 48]} />
        </mesh>
      ))}
      <mesh geometry={strip} material={new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.4 })} />
      <mesh position={[0, h / 2 + 0.55, 0]} rotation={[0, Math.PI / 2, 0]} material={steel}>
        <torusGeometry args={[0.18, 0.03, 12, 40]} />
      </mesh>
      <mesh position={[0, h / 2 + 1.35, 0]} rotation={[0, 0.5, 0]} material={steel}>
        <torusGeometry args={[0.6, 0.045, 14, 64]} />
      </mesh>
    </group>
  );
}

/* ── name slips: one on a notebook, a fan of spares beside it ── */
function NameSlipModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const slip = useMemo(() => new THREE.MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 0.35 }), [map]);
  const bw = Math.max(w * 1.8, 5.5);
  const bh = bw * 1.38;
  const cover = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#3d6fa8", roughness: 0.6, clearcoat: 0.2 }), []);
  const one = (key: string | number, pos: [number, number, number], rot = 0) => (
    <group key={key} position={pos} rotation={[0, 0, rot]}>
      <mesh position={[0, 0, -0.006]}>
        <boxGeometry args={[w, h, 0.012]} />
        <meshStandardMaterial color="#fbfbfa" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.002]} material={slip}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
  return (
    <group rotation={[-0.55, 0, 0]}>
      {/* the notebook */}
      <group position={[-bw * 0.3, 0, 0]} rotation={[0, 0, 0.06]}>
        <mesh position={[0, 0, -0.2]} material={cover}>
          <boxGeometry args={[bw, bh, 0.4]} />
        </mesh>
        <mesh position={[0.01, 0, -0.2]}>
          <boxGeometry args={[bw - 0.12, bh - 0.12, 0.36]} />
          <meshStandardMaterial color="#f4f1ea" roughness={0.9} />
        </mesh>
        {one("on-book", [0, -bh * 0.08, 0.012])}
      </group>
      {/* spares, fanned */}
      {[0, 1, 2, 3].map((i) => one(i, [bw * 0.38 + w * 0.15 + i * 0.12, -bh * 0.18 + i * (h * 0.55), 0.01 + i * 0.014], -0.18 + i * 0.1))}
    </group>
  );
}

/* ── home name plate on steel standoffs ── */
function NameplateModel({ art, w, h, variant = "black" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const t = 0.2;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(w, h, 0.25), [w, h]);
  const slab = useMemo(() => slabGeo(out, t, 0.03), [out]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  const body = useMemo(() => {
    if (variant === "clear") return clearSlab();
    if (variant === "wood") return new THREE.MeshStandardMaterial({ map: woodTex("#9a6a40", "#6f4826", [1, 1], 4), roughness: 0.7 });
    return new THREE.MeshPhysicalMaterial({ color: "#111214", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  }, [variant]);
  const inset = Math.min(0.7, Math.min(w, h) * 0.12);
  return (
    <group>
      <mesh geometry={slab} material={body} />
      <mesh
        geometry={face}
        position={[0, 0, variant === "clear" ? -t / 2 + 0.003 : t / 2 + 0.002]}
        material={variant === "clear" ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.3 }) : printMat(map, variant === "wood" ? 0.1 : 0.6)}
      />
      {[
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ].map(([sx, sy]) => (
        <Standoff key={`${sx}${sy}`} x={sx * (w / 2 - inset)} y={sy * (h / 2 - inset)} panelT={t} />
      ))}
    </group>
  );
}

/* ── aluminium photo panel, floating off the wall ── */
function MetalPanelModel({ art, w, h, edge = "silver" }: { art: HTMLCanvasElement; w: number; h: number; edge?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const m = useMemo(() => metal(edge), [edge]);
  return (
    <group>
      <mesh material={m}>
        <boxGeometry args={[w, h, 0.06]} />
      </mesh>
      <mesh position={[0, 0, 0.031]} material={printMat(map, 0.7)}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
      </mesh>
      <mesh position={[0, 0, -0.45]}>
        <boxGeometry args={[w * 0.6, h * 0.6, 0.8]} />
        <meshStandardMaterial color="#3a3d42" roughness={0.6} metalness={0.4} />
      </mesh>
    </group>
  );
}

/**
 * The rounded "belly" mug (Classic White Photo Mug): turned from a smooth profile — a curved
 * base, widest just below the middle, a rim a little narrower — with a big rounded loop handle.
 * The photo is printed on the belly and follows its curve both ways.
 */
function BellyMugModel({ art, w, h, tint, body }: { art: HTMLCanvasElement; w: number; h: number; tint: string; body?: string }) {
  const { r: R, H, band, span } = bellyDims(w, h);
  const wall = 0.11;
  const y0 = -H / 2;
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }, [art]);
  // the profile as (radius fraction, height fraction) samples, rising from the base
  const samples = useMemo(() => new THREE.SplineCurve(BELLY_PROFILE.map(([r, t]) => new THREE.Vector2(r, t))).getPoints(96), []);
  const rAt = useMemo(
    () => (t: number) => {
      for (let i = 1; i < samples.length; i++) {
        const a = samples[i - 1];
        const b = samples[i];
        if (t <= b.y) return a.x + ((b.x - a.x) * (t - a.y)) / Math.max(1e-6, b.y - a.y);
      }
      return samples[samples.length - 1].x;
    },
    [samples],
  );
  const rimR = samples[samples.length - 1].x * R;
  const outer = useMemo(() => {
    const pts = [new THREE.Vector2(0, y0 + 0.05), new THREE.Vector2(samples[0].x * R - 0.06, y0 + 0.05), new THREE.Vector2(samples[0].x * R - 0.02, y0)];
    for (const s of samples) pts.push(new THREE.Vector2(s.x * R, y0 + s.y * H));
    // rounded lip over to the inside
    for (let i = 1; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      pts.push(new THREE.Vector2(rimR - wall / 2 + Math.cos(a) * (wall / 2), y0 + H + Math.sin(a) * 0.05));
    }
    return new THREE.LatheGeometry(pts, 144);
  }, [samples, R, H, y0, rimR]);
  const inner = useMemo(() => {
    const floorT = 0.12;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = 1 - (i / 40) * (1 - floorT - 0.06);
      pts.push(new THREE.Vector2(Math.max(0.05, rAt(t) * R - wall), y0 + t * H));
    }
    const last = pts[pts.length - 1];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(last.x - 0.18 + Math.cos(a) * 0.18, last.y - Math.sin(a) * 0.18));
    }
    pts.push(new THREE.Vector2(0, pts[pts.length - 1].y));
    return new THREE.LatheGeometry(pts, 144);
  }, [rAt, R, H, y0]);
  // the print band on the belly, a hair proud of the glaze
  const print = useMemo(() => {
    const mid = 0.47;
    const half = band / H / 2;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = mid - half + (2 * half * i) / 48;
      pts.push(new THREE.Vector2(rAt(t) * R + 0.004, y0 + t * H));
    }
    return new THREE.LatheGeometry(pts, 192, -span / 2, span);
  }, [rAt, R, H, y0, band, span]);
  // a big rounded loop handle at the back, its ends sunk into the body
  const handle = useMemo(() => {
    const tTop = 0.8;
    const tBot = 0.28;
    const yTop = y0 + tTop * H;
    const yBot = y0 + tBot * H;
    const rTop = rAt(tTop) * R;
    const rBot = rAt(tBot) * R;
    const out = R * 0.6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, yTop, -(rTop - 0.1)),
      new THREE.Vector3(0, yTop + 0.1, -(rTop + out * 0.45)),
      new THREE.Vector3(0, yTop - 0.12, -(R + out * 0.92)),
      new THREE.Vector3(0, (yTop + yBot) / 2 - 0.04, -(R + out * 1.04)),
      new THREE.Vector3(0, yBot + 0.12, -(R + out * 0.85)),
      new THREE.Vector3(0, yBot - 0.06, -(rBot + out * 0.38)),
      new THREE.Vector3(0, yBot, -(rBot - 0.1)),
    ]);
    return new THREE.TubeGeometry(curve, 120, 0.17, 28, false);
  }, [rAt, R, H, y0]);

  const ceramic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: body ?? "#FCFCFB", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), [body]);
  const accent = useMemo(() => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), [tint]);
  const printMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.18, side: THREE.DoubleSide }), [map]);
  return (
    <group>
      <mesh geometry={outer} material={ceramic} />
      <mesh geometry={inner} material={accent} />
      <mesh geometry={print} material={printMaterial} />
      <mesh geometry={handle} material={accent} />
    </group>
  );
}

/** sparkle coating: the colour with fine glitter flecks */
function sparkleTex(color: string) {
  return canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 512);
      let seed = 3;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 2600; i++) {
        c.globalAlpha = 0.15 + rnd() * 0.75;
        c.fillStyle = rnd() > 0.85 ? "#ffffff" : "#d9dce3";
        const s = 0.5 + rnd() * 1.4;
        c.fillRect(rnd() * 512, rnd() * 512, s, s);
      }
      c.globalAlpha = 1;
    },
    true,
    [4, 2],
  );
}

/** heat mask (alpha map): coating fully on in the top half, a soft fade, gone in the bottom half */
function heatMask() {
  const t = canvasTex(
    4,
    1024,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 1024);
      // cold shows only the white half (fully covered); hot slides to the fade, which then sits under the rim
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, "#ffffff");
      g.addColorStop(0.68, "#000000");
      g.addColorStop(1, "#000000");
      c.fillStyle = g;
      c.fillRect(0, 0, 4, 1024);
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(1, 0.5);
  t.offset.set(0, 0.5); // starts cold: the coating covers everything
  return t;
}

/**
 * The Magic Photo Cup: a straight 11 oz cup with a heart-shaped handle and a white inside.
 * Cold, a sparkle coating hides the photos; hot, it melts away from the bottom up and leaves a
 * soft dark fade under the rim, like the real thing with a hot drink inside.
 */
function MagicCupModel({ art, w, h, coat = "#1B1B1F", hot }: { art: HTMLCanvasElement; w: number; h: number; coat?: string; hot: boolean }) {
  const { r, H, span } = mugShape(w, h);
  const wall = 0.11;
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }, [art]);
  const outer = useMemo(() => {
    const y0 = -H / 2;
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, y0 + 0.04), new THREE.Vector2(r - 0.32, y0 + 0.04), new THREE.Vector2(r - 0.26, y0)];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(r - 0.12 + Math.sin(t) * 0.12, y0 + 0.12 - Math.cos(t) * 0.12));
    }
    pts.push(new THREE.Vector2(r, H / 2 - 0.05));
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI;
      pts.push(new THREE.Vector2(r - wall / 2 + Math.cos(t) * (wall / 2), H / 2 - 0.05 + Math.sin(t) * 0.05));
    }
    return new THREE.LatheGeometry(pts, 128);
  }, [r, H]);
  const inner = useMemo(() => {
    const ri = r - wall;
    const pts: THREE.Vector2[] = [new THREE.Vector2(ri, H / 2 - 0.05), new THREE.Vector2(ri, -H / 2 + 0.45)];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(ri - 0.15 + Math.cos(t) * 0.15, -H / 2 + 0.45 - Math.sin(t) * 0.15));
    }
    pts.push(new THREE.Vector2(0, -H / 2 + 0.3));
    return new THREE.LatheGeometry(pts, 128);
  }, [r, H]);
  // heart handle: tilted so the lobes rise outward and the point tucks into the lower body
  const handle = useMemo(() => {
    const s = 0.95;
    const a = -Math.PI / 4;
    const u0 = r + 0.62;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const hx = (16 * Math.sin(t) ** 3) / 17;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
      const u = (hx * Math.cos(a) - hy * Math.sin(a)) * s;
      const y = (hx * Math.sin(a) + hy * Math.cos(a)) * s;
      pts.push(new THREE.Vector3(0, y + 0.05, -(u0 + u)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, 0.13, 20, true);
  }, [r]);

  const ceramic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#FAFAF8", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), []);
  const inside = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#F6F6F3", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), []);
  const handleMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: coat, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }), [coat]);
  const printMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.18 }), [map]);
  const sparkle = useMemo(() => sparkleTex(coat), [coat]);
  const mask = useMemo(() => heatMask(), []);
  const coatingRef = useRef<THREE.MeshPhysicalMaterial>(null);
  // the heat: the coating's window slides down as the drink warms the cup
  useFrame((_, dt) => {
    const m = coatingRef.current?.alphaMap;
    if (!m) return;
    const target = hot ? 0.02 : 0.5;
    m.offset.y += (target - m.offset.y) * Math.min(1, dt * 1.4);
  });

  return (
    <group>
      <mesh geometry={outer} material={ceramic} />
      <mesh geometry={inner} material={inside} />
      <mesh material={printMaterial}>
        <cylinderGeometry args={[r + 0.003, r + 0.003, h, 192, 1, true, -span / 2, span]} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[r + 0.008, r + 0.008, H - 0.12, 192, 1, true]} />
        <meshPhysicalMaterial ref={coatingRef} map={sparkle} alphaMap={mask} transparent roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.2} depthWrite={false} />
      </mesh>
      <mesh geometry={handle} material={handleMat} />
    </group>
  );
}

/* ── gallery wall: five framed photos, laid out as the set is hung ── */
function GalleryModel({ art, w, h, slots, tone }: { art: HTMLCanvasElement; w: number; h: number; slots: { x: number; y: number; w: number; h: number }[]; tone?: string }) {
  // each frame gets its own part of the design
  const pieces = useMemo(
    () =>
      slots.map((s) => {
        const c = document.createElement("canvas");
        c.width = Math.max(2, Math.round(s.w * art.width));
        c.height = Math.max(2, Math.round(s.h * art.height));
        c.getContext("2d")!.drawImage(art, s.x * art.width, s.y * art.height, s.w * art.width, s.h * art.height, 0, 0, c.width, c.height);
        return { c, pw: s.w * w, ph: s.h * h, cx: (s.x + s.w / 2) * w - w / 2, cy: h / 2 - (s.y + s.h / 2) * h };
      }),
    [art, slots, w, h],
  );
  // spread the frames a little so the mouldings sit apart, as on a real wall
  const k = 1.3;
  return (
    <group>
      {pieces.map((p, i) => (
        <group key={i} position={[p.cx * k, p.cy * k, 0]}>
          <FrameModel art={p.c} w={p.pw} h={p.ph} white={tone === "white"} wood={tone === "wood"} face={0.7} />
        </group>
      ))}
    </group>
  );
}

/* ── birch wood block: the photo printed straight onto the wood, a little grain showing ── */
function WoodBlockModel({ art, w, h, shape = "rectangle" }: { art: HTMLCanvasElement; w: number; h: number; shape?: string }) {
  const T = 0.75;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(w, h, Math.min(w, h) * 0.04, shape === "square" ? "rectangle" : shape), [w, h, shape]);
  const block = useMemo(() => slabGeo(out, T, 0.04), [out]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  const birch = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex("#ead3ad", "#c9a679", [1, 1], 6), roughness: 0.7 }), []);
  // only the grain lines, on a clear background, so a little wood shows through the print
  const grain = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        c.clearRect(0, 0, 256, 256);
        let r = 12 * 9301 + 49297;
        const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
        for (let i = 0; i < 46; i++) {
          const y0 = rnd() * 256;
          c.strokeStyle = "#8a6a45";
          c.globalAlpha = 0.25 + rnd() * 0.4;
          c.lineWidth = 0.6 + rnd() * 1.6;
          c.beginPath();
          for (let x = 0; x <= 256; x += 8) c.lineTo(x, y0 + Math.sin(x / (20 + rnd() * 30) + i) * 2.4);
          c.stroke();
        }
      }),
    [],
  );
  return (
    <group position={[0, 0, 0]}>
      <mesh geometry={block} material={birch} />
      <mesh geometry={face} position={[0, 0, T / 2 + 0.002]} material={printMat(map, 0.15)} />
      {/* the natural grain showing faintly through the print */}
      <mesh geometry={face} position={[0, 0, T / 2 + 0.004]}>
        <meshBasicMaterial map={grain} transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ── a small print on board, resting on a wooden easel ── */
function EaselModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex("#d7b483", "#a77d4c", [1, 1], 8), roughness: 0.65 }), []);
  const tilt = 0.26;
  const bottom = -h / 2 - 0.55;
  const legH = (h + 0.85) / Math.cos(tilt); // reaches just above the board
  const legX = w * 0.34; // feet apart; the legs meet at the top
  const lean = Math.atan((legX - 0.08) / legH);
  return (
    <group position={[0, 0.25, 0]}>
      {/* two front legs leaning back, meeting at the top */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[(sx * (legX + 0.08)) / 2, bottom + (legH * Math.cos(tilt)) / 2, -0.2 - (legH * Math.sin(tilt)) / 2]} rotation={[-tilt, 0, sx * lean]} material={wood}>
          <boxGeometry args={[0.16, legH, 0.12]} />
        </mesh>
      ))}
      {/* back leg */}
      <mesh position={[0, bottom + legH * 0.4, -0.75 - legH * 0.18]} rotation={[0.42, 0, 0]} material={wood}>
        <boxGeometry args={[0.16, legH * 0.85, 0.12]} />
      </mesh>
      {/* ledge the board rests on */}
      <mesh position={[0, -h / 2 - 0.12, 0.02]} rotation={[-tilt, 0, 0]} material={wood}>
        <boxGeometry args={[w * 0.95, 0.12, 0.42]} />
      </mesh>
      {/* the board with its glossy print */}
      <group rotation={[-tilt, 0, 0]} position={[0, 0.05, 0]}>
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[w, h, 0.12]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.001]} material={printMat(map, 0.6)}>
          <planeGeometry args={[w, h]} />
        </mesh>
      </group>
    </group>
  );
}

/* ── royal monogram nameplate: a mirror-acrylic initial with the name in a band across it ── */
const MONO_TONES: Record<string, { face: string; edge: string }> = {
  gold: { face: "#E2BE62", edge: "#9C7A2A" },
  silver: { face: "#DDE1E6", edge: "#8C939B" },
  rose: { face: "#E7AE98", edge: "#A86F5D" },
};

/** a white-on-clear cut-out mask (alpha map) of some text */
function textMask(text: string, w: number, h: number, font: string, spacing = 0) {
  const t = canvasTex(
    w,
    h,
    (c) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = font;
      if (spacing) c.letterSpacing = `${spacing}px`;
      // shrink to fit the width
      const m = c.measureText(text);
      if (m.width > w * 0.92) {
        const px = parseFloat(font.match(/(\d+)px/)?.[1] ?? "100");
        c.font = font.replace(/\d+px/, `${Math.floor((px * w * 0.92) / m.width)}px`);
      }
      c.fillText(text, w / 2, h * 0.53);
    },
    false,
  );
  return t;
}

function MonogramModel({ w, h, label = "", tone = "gold" }: { w: number; h: number; label?: string; tone?: string }) {
  const name = label.trim() || "Your Name";
  const letter = name[0].toUpperCase();
  const S = Math.min(w, h) * 0.95;
  const T = 0.22; // mirror acrylic thickness
  const colours = MONO_TONES[tone] ?? MONO_TONES.gold;
  const letterMask = useMemo(() => textMask(letter, 1024, 1024, `700 900px Georgia, "Times New Roman", serif`), [letter]);
  const nameMask = useMemo(() => textMask(name.toUpperCase(), 2048, 256, `700 190px Georgia, "Times New Roman", serif`, 22), [name]);
  const mirror = useMemo(
    // polished but not a pure mirror, so the colour reads from the front as well as at an angle
    () => new THREE.MeshPhysicalMaterial({ color: colours.face, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, emissive: colours.face, emissiveIntensity: 0.12, alphaMap: letterMask, alphaTest: 0.5, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
    [colours.face, letterMask],
  );
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: colours.edge, metalness: 0.9, roughness: 0.3, alphaMap: letterMask, alphaTest: 0.5, side: THREE.DoubleSide }), [colours.edge, letterMask]);
  const nameMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: colours.face, metalness: 0.45, roughness: 0.25, clearcoat: 1, emissive: colours.face, emissiveIntensity: 0.35, alphaMap: nameMask, alphaTest: 0.5, envMapIntensity: 1.6 }),
    [colours.face, nameMask],
  );
  const bandH = S * 0.18;
  const layers = 12;
  return (
    <group>
      {/* clear back plate on steel standoffs */}
      <group position={[0, 0, -T - 0.55]}>
        <mesh material={clearSlab()}>
          <primitive object={slabGeo(outline(w, h, 0.3), 0.12, 0.02)} attach="geometry" />
        </mesh>
        {[
          [-1, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
        ].map(([sx, sy]) => (
          <Standoff key={`${sx}${sy}`} x={sx * (w / 2 - 0.6)} y={sy * (h / 2 - 0.6)} panelT={0.12} />
        ))}
      </group>
      {/* the initial: a mirror face over a stack of cut layers that make its thickness */}
      <mesh material={mirror} position={[0, 0, 0.001]}>
        <planeGeometry args={[S, S]} />
      </mesh>
      {Array.from({ length: layers }, (_, i) => (
        <mesh key={i} material={edge} position={[0, 0, -((i + 1) / layers) * T]}>
          <planeGeometry args={[S, S]} />
        </mesh>
      ))}
      {/* the name band across it: glossy black acrylic, the name in the same mirror finish */}
      <mesh position={[0, -S * 0.03, 0.09]}>
        <primitive object={slabGeo(outline(S * 1.04, bandH, bandH * 0.18), 0.12, 0.02)} attach="geometry" />
        <meshPhysicalMaterial color="#161618" roughness={0.12} clearcoat={1} clearcoatRoughness={0.04} />
      </mesh>
      <mesh material={nameMat} position={[0, -S * 0.03, 0.152]}>
        <planeGeometry args={[S * 0.98, bandH * 0.98]} />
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

/* ═════════════════════ everyday gifts (cushions, coasters, stationery, apparel…) ═════════════════════ */

/** a U-shaped neck pillow's centre-line radius and tube radius for a print w × h (inches) */
function neckDims(w: number, h: number) {
  // about 12 in across with a 4 in thick tube and a 4 in opening, like a real travel pillow
  const R = Math.max(4, w / (1.35 * Math.PI));
  return { R, tube: Math.max(1.7, Math.min(R * 0.47, h * 0.45)) };
}

/** projects a geometry's texture straight from the front (x, y), so a photo reads flat across it */
function frontUV(g: THREE.BufferGeometry, half: number) {
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * half) + 0.5, p.getY(i) / (2 * half) + 0.5);
  uv.needsUpdate = true;
  return g;
}

/**
 * A printed layer over a curved soft surface: the photo is projected from the front and fades out
 * where the surface turns away, so it never smears along the sides (vertex alpha from the normal).
 */
function frontDecal(g: THREE.BufferGeometry, half: number) {
  const d = frontUV(g.clone(), half);
  d.computeVertexNormals();
  const n = d.attributes.normal;
  const col = new Float32Array(n.count * 4);
  for (let i = 0; i < n.count; i++) {
    const a = Math.min(1, Math.max(0, (n.getZ(i) - 0.12) / 0.5));
    col.set([1, 1, 1, a * a * (3 - 2 * a)], i * 4);
  }
  d.setAttribute("color", new THREE.BufferAttribute(col, 4));
  return d;
}

/** soft fabric: a fine knit normal, velvety sheen, no plastic shine */
function fabricMat(opts: { map?: THREE.Texture; color?: string; w: number; h: number; side?: THREE.Side }) {
  return new THREE.MeshPhysicalMaterial({
    map: opts.map ?? null,
    color: opts.color ?? "#ffffff",
    roughness: 0.88,
    sheen: 0.8,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color("#ffffff"),
    // a fine knit, about 20 threads per inch: it softens the light like cloth without drawing a grid
    normalMap: normalTex(64, (x, y) => 0.5 * Math.sin(x * Math.PI * 8) * Math.cos(y * Math.PI * 8), 1.4, [opts.w * 2.5, opts.h * 2.5]),
    normalScale: new THREE.Vector2(0.12, 0.12),
    side: opts.side ?? THREE.FrontSide,
    envMapIntensity: 0.25,
  });
}

/** paper: matte with a faint tooth */
const paperMat = (map?: THREE.Texture, color = "#ffffff") => new THREE.MeshStandardMaterial({ map: map ?? null, color, roughness: 0.82, envMapIntensity: 0.25 });

/** the edge of a stack of paper: fine horizontal lines */
const pageEdgeTex = (lines = 60) =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#f7f5f0";
    c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < lines; i++) {
      c.fillStyle = i % 2 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.6)";
      c.fillRect(0, (i * 256) / lines, 64, 256 / lines / 2);
    }
  });

/** cork: warm brown with dark and light granules */
const corkTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b98a5a";
    c.fillRect(0, 0, 256, 256);
    let r = 31;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = rnd() > 0.5 ? "rgba(90,55,25,0.45)" : "rgba(235,200,150,0.45)";
      c.beginPath();
      c.arc(rnd() * 256, rnd() * 256, 0.6 + rnd() * 1.8, 0, Math.PI * 2);
      c.fill();
    }
  }, true, [2, 2]);

/** a mesh that lies flat on the table, face up, front edge toward the viewer */
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/* ── cushion (square, or a U-shaped neck pillow) ── */
function CushionModel({ art, w, h, variant = "square", body }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; body?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const front = useMemo(() => fabricMat({ map, w, h }), [map, w, h]);
  const back = useMemo(() => fabricMat({ color: body ?? "#f4f1ec", w, h }), [w, h, body]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 72, 72);
    const p = g.attributes.position;
    const m = Math.min(w, h);
    const T = m * 0.21;
    const f = (u: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.55);
    const corners = [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const u = (2 * x) / w;
      const v = (2 * y) / h;
      // soft creases fanning in from each corner, where the cover gathers round the filling
      let crease = 0;
      for (const [cx, cy] of corners) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        crease += Math.exp(-d / (m * 0.22)) * Math.sin(Math.atan2(dy, dx) * 9) * m * 0.012;
      }
      // the sides pull in towards their middles and the corners stay pointed, like a filled cushion
      p.setXYZ(i, x * (1 - 0.08 * (1 - v * v)), y * (1 - 0.08 * (1 - u * u)), T * f(u) * f(v) + crease * f(u * 0.98) * f(v * 0.98));
    }
    g.computeVertexNormals();
    return g;
  }, [w, h]);
  const piping = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = 160;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 4;
      const side = Math.floor(t);
      const s = t - side;
      const [u, v] = side === 0 ? [-1 + 2 * s, -1] : side === 1 ? [1, -1 + 2 * s] : side === 2 ? [1 - 2 * s, 1] : [-1, 1 - 2 * s];
      pts.push(new THREE.Vector3((u * w) / 2 * (1 - 0.07 * (1 - v * v)), (v * h) / 2 * (1 - 0.07 * (1 - u * u)), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, Math.min(w, h) * 0.012, 10, true);
  }, [w, h]);
  const plush = useMemo(() => new THREE.MeshPhysicalMaterial({ color: body ?? "#f3f1ee", roughness: 0.95, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ffffff"), envMapIntensity: 0.2 }), [body]);
  const printed = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.9, sheen: 0.6, sheenRoughness: 0.5, envMapIntensity: 0.2 }),
    [map],
  );
  const neck = useMemo(() => {
    if (variant !== "neck") return null;
    // a fat U, open at the top, a little flatter front to back, with rounded ends
    const arc = 1.35 * Math.PI;
    const { R, tube } = neckDims(w, h);
    const turn = -(Math.PI / 2 + arc / 2);
    const depth = 0.8;
    const half = R + tube;
    const body = new THREE.TorusGeometry(R, tube, 48, 140, arc);
    body.rotateZ(turn);
    body.scale(1, 1, depth);
    body.computeVertexNormals();
    const ends = [turn, turn + arc].map((a) => {
      const g = new THREE.SphereGeometry(tube, 40, 28);
      g.scale(1, 1, depth);
      g.translate(R * Math.cos(a), R * Math.sin(a), 0);
      return g;
    });
    return { body, ends, decals: [body, ...ends].map((g) => frontDecal(g, half)) };
  }, [variant, w, h]);
  if (neck)
    return (
      <group>
        <mesh geometry={neck.body} material={plush} />
        {neck.ends.map((g, i) => (
          <mesh key={i} geometry={g} material={plush} />
        ))}
        {/* the photo, printed across the front */}
        {neck.decals.map((g, i) => (
          <mesh key={`d${i}`} geometry={g} material={printed} />
        ))}
      </group>
    );
  return (
    <group rotation={[-0.08, 0, 0]}>
      <mesh geometry={geo} material={front} />
      <mesh geometry={geo} material={back} rotation={[0, Math.PI, 0]} />
      <mesh geometry={piping} material={back} />
    </group>
  );
}

/* ── coasters: a pair, printed face with a cork back ── */
function CoasterModel({ art, w, h, variant = "round" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const d = Math.min(w, h);
  const t = 0.22;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(d, d, d * 0.12, variant === "square" ? "rectangle" : "circle"), [d, variant]);
  const slab = useMemo(() => slabGeo(out, t, 0.03), [out]);
  const face = useMemo(() => faceGeo(out, d, d), [out, d]);
  const cork = useMemo(() => new THREE.MeshStandardMaterial({ map: corkTex(), roughness: 0.95 }), []);
  const print = useMemo(() => printMat(map, 0.6), [map]);
  const one = (key: string, pos: [number, number, number], rot: [number, number, number]) => (
    <group key={key} position={pos} rotation={rot}>
      <mesh geometry={slab} material={cork} />
      <mesh geometry={face} position={[0, 0, t / 2 + 0.002]} material={print} />
    </group>
  );
  return (
    <group>
      {one("back", [d * 0.32, 0, -0.9], [-0.12, -0.35, 0])}
      {one("front", [-d * 0.12, 0, 0], [-0.14, 0.12, 0])}
    </group>
  );
}

/* ── small flat pieces: fridge magnet, acrylic magnet, photo tile, phone grip, pin badge ── */
function MagnetModel({ art, w, h, variant = "flat" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const round = variant === "grip" || variant === "badge";
  const W = round ? Math.min(w, h) : w;
  const H = round ? Math.min(w, h) : h;
  const t = variant === "tile" ? 0.55 : variant === "acrylic" ? 0.22 : variant === "grip" ? 0.2 : variant === "badge" ? 0.12 : 0.1;
  const out = useMemo(() => outline(W, H, variant === "tile" ? 0.06 : Math.min(W, H) * 0.08, round ? "circle" : "rectangle"), [W, H, variant, round]);
  const slab = useMemo(() => slabGeo(out, t, variant === "tile" ? 0.04 : 0.02), [out, t, variant]);
  const face = useMemo(() => faceGeo(out, W, H), [out, W, H]);
  const print = useMemo(() => printMat(map, variant === "tile" ? 0.2 : 0.7), [map, variant]);
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: variant === "tile" ? "#151515" : "#1d1d1f", roughness: 0.85 }), [variant]);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ ...glassProps, opacity: 0.18, color: "#ffffff" }), []);
  const dome = useMemo(() => {
    if (variant !== "badge") return null;
    const r = W / 2;
    const R = r * 2.2;
    const a = Math.asin(r / R);
    const g = new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, a);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, -R * Math.cos(a));
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    return g;
  }, [variant, W, H]);
  const steel = useMemo(() => metal("silver"), []);

  if (variant === "badge" && dome)
    return (
      <group>
        <mesh geometry={dome} position={[0, 0, 0.02]} material={print} />
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} material={steel}>
          <cylinderGeometry args={[W / 2 + 0.03, W / 2 + 0.03, 0.08, 64]} />
        </mesh>
        {/* the pin on the back */}
        <mesh position={[0, 0, -0.12]} rotation={[0, 0, Math.PI / 2]} material={steel}>
          <cylinderGeometry args={[0.025, 0.025, W * 0.7, 12]} />
        </mesh>
      </group>
    );
  return (
    <group position={variant === "grip" ? [0, -W * 0.7, 0] : undefined} rotation={variant === "grip" ? [0.15, -0.42, 0] : undefined}>
      <mesh geometry={slab} material={variant === "acrylic" ? glass : rubber} />
      {variant === "acrylic" ? (
        <mesh geometry={face} position={[0, 0, -t / 2 + 0.02]} material={printMat(map, 0.2)} />
      ) : (
        <mesh geometry={face} position={[0, 0, t / 2 + 0.002]} material={print} />
      )}
      {variant === "acrylic" && <mesh geometry={face} position={[0, 0, -t / 2 + 0.015]} rotation={BACK} material={rubber} />}
      {variant === "grip" && (
        <>
          {/* the disc's rim */}
          <mesh material={rubber}>
            <torusGeometry args={[W / 2, t / 2, 16, 64]} />
          </mesh>
          <GripStand W={W} t={t} />
        </>
      )}
    </group>
  );
}

/** a phone grip's pop-out stand (an accordion of rings) and the phone back it is stuck to */
function GripStand({ W, t }: { W: number; t: number }) {
  const rubber = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#2a2b30", roughness: 0.45, clearcoat: 0.4 }), []);
  const phone = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#d9dde3", roughness: 0.18, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0d0e10", roughness: 0.05, clearcoat: 1, metalness: 0.3 }), []);
  const steel = useMemo(() => metal("silver"), []);
  const PW = W * 1.95;
  const PH = W * 4.05;
  const PT = 0.34;
  const stand = W * 0.55;
  const back = -t / 2 - stand;
  const body = useMemo(() => slabGeo(outline(PW, PH, W * 0.28), PT, 0.08), [PW, PH, W]);
  const bump = useMemo(() => slabGeo(outline(W * 0.82, W * 0.82, W * 0.16), 0.1, 0.03), [W]);
  // the grip sits a little below the middle of the phone
  const py = W * 0.7;
  return (
    <group>
      {/* the accordion: rings stepping out from the phone to the disc */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0, back + stand / 8 + i * (stand / 4)]} rotation={[Math.PI / 2, 0, 0]} material={rubber}>
          <cylinderGeometry args={[W * (i % 2 ? 0.3 : 0.4), W * (i % 2 ? 0.4 : 0.3), stand / 4, 48]} />
        </mesh>
      ))}
      <mesh position={[0, 0, back + 0.03]} rotation={[Math.PI / 2, 0, 0]} material={rubber}>
        <cylinderGeometry args={[W * 0.36, W * 0.36, 0.06, 48]} />
      </mesh>
      {/* the phone, seen from the back */}
      <group position={[0, py, back - PT / 2]}>
        <mesh geometry={body} material={phone} />
        <group position={[-PW / 2 + W * 0.58, PH / 2 - W * 0.58, PT / 2 + 0.05]}>
          <mesh geometry={bump} material={glass} />
          {[
            [-0.17, 0.17],
            [0.17, 0.17],
            [-0.17, -0.17],
          ].map(([x, y], i) => (
            <group key={i} position={[x * W, y * W, 0.06]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={steel}>
                <cylinderGeometry args={[W * 0.13, W * 0.13, 0.05, 32]} />
              </mesh>
              <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={glass}>
                <cylinderGeometry args={[W * 0.1, W * 0.1, 0.02, 32]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ── mouse pad: a rubber pad with a fabric top and a stitched edge, lying on the desk ── */
function MousepadModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const t = 0.14;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(w, h, 0.4), [w, h]);
  const slab = useMemo(() => slabGeo(out, t, 0.03), [out]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  const top = useMemo(() => fabricMat({ map, w, h }), [map, w, h]);
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: "#202022", roughness: 0.9 }), []);
  const stitch = useMemo(() => {
    const pts = out.getSpacedPoints(240).map((p) => new THREE.Vector3(p.x, p.y, t / 2 + 0.005));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.035, 8, true);
  }, [out]);
  return (
    <group rotation={FLAT}>
      <mesh geometry={slab} material={rubber} />
      <mesh geometry={face} position={[0, 0, t / 2 + 0.002]} material={top} />
      <mesh geometry={stitch}>
        <meshStandardMaterial color="#2a2a2d" roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ── hardcover photo book or notebook, standing ── */
function BookModel({ art, w, h, variant = "photobook" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const notebook = variant === "notebook";
  const T = notebook ? 0.7 : 0.55;
  const board = 0.1;
  const map = useMemo(() => artTexFrom(art), [art]);
  const cover = useMemo(() => printMat(map, notebook ? 0.1 : 0.45), [map, notebook]);
  const binding = useMemo(() => new THREE.MeshStandardMaterial({ color: notebook ? "#2d3a4f" : "#ece8e1", roughness: 0.6 }), [notebook]);
  const pages = useMemo(() => {
    const t = pageEdgeTex(90);
    return [paperMat(t), paperMat(), paperMat(t), paperMat(t), paperMat(), paperMat()];
  }, []);
  return (
    // a little turned, so the rounded spine and the page edges show like a book on a shelf
    <group rotation={[0.05, -0.5, 0]}>
      {/* covers */}
      <mesh position={[0.02, 0, T / 2 - board / 2]} material={binding}>
        <boxGeometry args={[w, h, board]} />
      </mesh>
      <mesh position={[0.02, 0, T / 2 + 0.002]} material={cover}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0.02, 0, -T / 2 + board / 2]} material={binding}>
        <boxGeometry args={[w, h, board]} />
      </mesh>
      {/* the page block, set in from the covers */}
      <mesh position={[0.06, 0, 0]} material={pages}>
        <boxGeometry args={[w - 0.16, h - 0.22, T - board * 2]} />
      </mesh>
      {/* rounded spine */}
      <mesh position={[-w / 2 + 0.02, 0, 0]} rotation={[0, 0, 0]} material={binding}>
        <cylinderGeometry args={[T / 2, T / 2, h, 32, 1, false, Math.PI, Math.PI]} />
      </mesh>
      {notebook && (
        <>
          {/* elastic band and ribbon marker */}
          <mesh position={[w / 2 - 0.55, 0, 0]}>
            <boxGeometry args={[0.18, h + 0.02, T + 0.04]} />
            <meshStandardMaterial color="#1c1c1e" roughness={0.7} />
          </mesh>
          <mesh position={[w * 0.1, -h / 2 - 0.6, 0]}>
            <boxGeometry args={[0.16, 1.3, 0.02]} />
            <meshStandardMaterial color="#b3262e" roughness={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** the back of an envelope: the flap and its fold lines */
const envelopeBackTex = (w: number, h: number) =>
  canvasTex(512, Math.round((512 * h) / w), (c) => {
    const W = c.canvas.width;
    const H = c.canvas.height;
    c.fillStyle = "#f6f3ec";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(0,0,0,0.18)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(W / 2, H * 0.55);
    c.lineTo(W, 0);
    c.moveTo(0, H);
    c.lineTo(W * 0.42, H * 0.48);
    c.moveTo(W, H);
    c.lineTo(W * 0.58, H * 0.48);
    c.stroke();
  });

/* ── printed paper: letterheads, pads and bill books, visiting cards, envelopes, stickers ── */
function PaperModel({ art, w, h, variant = "letterhead" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const print = useMemo(() => paperMat(map), [map]);
  const edge = useMemo(() => paperMat(pageEdgeTex(40)), []);
  const plain = useMemo(() => paperMat(), []);
  const back = useMemo(() => (variant === "envelope" ? paperMat(envelopeBackTex(w, h)) : plain), [variant, w, h, plain]);
  const stack = (T: number, mats: THREE.Material[] = [edge, edge, edge, edge, plain, plain]) => (
    <mesh position={[0, 0, -T / 2]} material={mats}>
      <boxGeometry args={[w, h, T]} />
    </mesh>
  );
  const sheet = (key: string, pos: [number, number, number], rz: number, faceMat: THREE.Material = print) => (
    <group key={key} position={pos} rotation={[0, 0, rz]}>
      <mesh material={faceMat}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
  let body: React.ReactNode;
  if (variant === "pad") {
    const T = 0.45;
    body = (
      <>
        {stack(T)}
        {sheet("top", [0, 0, 0.002], 0)}
        {/* the glued binding strip along the top */}
        <mesh position={[0, h / 2 - 0.2, -T / 2 + 0.02]}>
          <boxGeometry args={[w + 0.02, 0.42, T + 0.06]} />
          <meshStandardMaterial color="#7d1f24" roughness={0.55} />
        </mesh>
      </>
    );
  } else if (variant === "cards") {
    body = (
      <>
        {stack(0.35)}
        {sheet("top", [0, 0, 0.002], 0)}
        {sheet("a", [w * 0.55, -h * 0.25, 0.04], -0.22)}
        {sheet("b", [-w * 0.45, h * 0.35, 0.03], 0.16)}
      </>
    );
  } else if (variant === "envelope") {
    body = (
      <>
        <group position={[w * 0.22, h * 0.28, -0.05]} rotation={[0, 0, 0.12]}>
          <mesh material={back}>
            <planeGeometry args={[w, h]} />
          </mesh>
        </group>
        <mesh position={[0, 0, -0.03]} material={plain}>
          <boxGeometry args={[w, h, 0.05]} />
        </mesh>
        {sheet("front", [0, 0, 0.0], 0)}
      </>
    );
  } else if (variant === "stickers") {
    const out = outline(w, h, Math.min(w, h) * 0.18);
    const border = outline(w + 0.3, h + 0.3, Math.min(w, h) * 0.2);
    body = (
      <>
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[w * 2.3, h * 1.7, 0.02]} />
          <meshStandardMaterial color="#e9eaec" roughness={0.6} />
        </mesh>
        {[
          [-w * 0.55, 0, 0],
          [w * 0.62, h * 0.1, 0.3],
        ].map(([x, y, r], i) => (
          <group key={i} position={[x, y, 0]} rotation={[0, 0, r]}>
            <mesh geometry={faceGeo(border, w + 0.3, h + 0.3)} position={[0, 0, -0.005]}>
              <meshPhysicalMaterial color="#ffffff" roughness={0.3} clearcoat={0.6} />
            </mesh>
            <mesh geometry={faceGeo(out, w, h)} material={printMat(map, 0.7)} />
          </group>
        ))}
      </>
    );
  } else {
    body = (
      <>
        {stack(0.22)}
        {sheet("loose", [w * 0.05, -h * 0.03, 0.01], -0.06)}
      </>
    );
  }
  return <group rotation={FLAT}>{body}</group>;
}

/** draws one jigsaw edge from (x0,y0) to (x1,y1); the knob bulges to the left of the direction when s = 1 */
function jigsawEdge(p: { lineTo: (x: number, y: number) => void; bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => void }, x0: number, y0: number, x1: number, y1: number, s: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const nx = -dy * s;
  const ny = dx * s;
  const at = (t: number, k: number): [number, number] => [x0 + dx * t + nx * k, y0 + dy * t + ny * k];
  p.lineTo(...at(0.36, 0));
  p.bezierCurveTo(...at(0.42, 0.02), ...at(0.3, 0.22), ...at(0.5, 0.24));
  p.bezierCurveTo(...at(0.7, 0.22), ...at(0.58, 0.02), ...at(0.64, 0));
  p.lineTo(x1, y1);
}

/* ── jigsaw puzzle: the finished picture with its cut lines, one piece lifted out ── */
function PuzzleModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const t = 0.1;
  const cols = Math.max(4, Math.round(w / 1.6));
  const rows = Math.max(3, Math.round(h / 1.6));
  const cw = w / cols;
  const ch = h / rows;
  const knob = (i: number, j: number, k: number) => (((i * 7 + j * 13 + k * 5) % 2) === 0 ? 1 : -1);
  const pi = Math.floor(cols * 0.65);
  const pj = Math.floor(rows * 0.4);
  const map = useMemo(() => artTexFrom(art), [art]);
  const cuts = useMemo(
    () =>
      canvasTex(1024, Math.round((1024 * h) / w), (c) => {
        const W = c.canvas.width;
        const H = c.canvas.height;
        const sx = W / w;
        const sy = H / h;
        c.clearRect(0, 0, W, H);
        c.strokeStyle = "rgba(20,20,20,0.55)";
        c.lineWidth = 2;
        const P = { lineTo: (x: number, y: number) => c.lineTo(x * sx, H - y * sy), bezierCurveTo: (a: number, b: number, d: number, e: number, f: number, g: number) => c.bezierCurveTo(a * sx, H - b * sy, d * sx, H - e * sy, f * sx, H - g * sy) };
        for (let i = 1; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            c.beginPath();
            c.moveTo(i * cw * sx, H - j * ch * sy);
            jigsawEdge(P, i * cw, j * ch, i * cw, (j + 1) * ch, knob(i, j, 1));
            c.stroke();
          }
        for (let j = 1; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            c.beginPath();
            c.moveTo(i * cw * sx, H - j * ch * sy);
            jigsawEdge(P, i * cw, j * ch, (i + 1) * cw, j * ch, knob(i, j, 2));
            c.stroke();
          }
      }),
    [w, h, cols, rows, cw, ch],
  );
  // the lifted piece, cut to its knobs; its picture is the same patch of the photo
  const piece = useMemo(() => {
    const s = new THREE.Shape();
    const x0 = pi * cw;
    const y0 = pj * ch;
    s.moveTo(x0, y0);
    jigsawEdge(s, x0, y0, x0 + cw, y0, -knob(pi, pj, 2));
    jigsawEdge(s, x0 + cw, y0, x0 + cw, y0 + ch, -knob(pi + 1, pj, 1));
    jigsawEdge(s, x0 + cw, y0 + ch, x0, y0 + ch, knob(pi, pj + 1, 2));
    jigsawEdge(s, x0, y0 + ch, x0, y0, knob(pi, pj, 1));
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 24 });
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w, p.getY(i) / h);
    g.translate(-x0 - cw / 2, -y0 - ch / 2, -t / 2);
    return g;
  }, [pi, pj, cw, ch, w, h]);
  const card = useMemo(() => new THREE.MeshStandardMaterial({ map: boardTex("#cfc6b8", w, h), roughness: 0.9 }), [w, h]);
  const print = useMemo(() => printMat(map, 0.2), [map]);
  return (
    <group rotation={FLAT}>
      <mesh position={[0, 0, -t / 2]} material={card}>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      <mesh position={[0, 0, 0.002]} material={print}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={cuts} transparent depthWrite={false} />
      </mesh>
      {/* the gap where the piece came out */}
      <mesh position={[-w / 2 + (pi + 0.5) * cw, -h / 2 + (pj + 0.5) * ch, 0.006]}>
        <planeGeometry args={[cw * 0.98, ch * 0.98]} />
        <meshStandardMaterial color="#b9ad9b" roughness={0.95} />
      </mesh>
      <group position={[w / 2 + cw * 0.2, -h / 2 + ch * 0.2, t * 0.6]} rotation={[0, 0, -0.35]}>
        <mesh geometry={piece} material={[print, card]} />
      </group>
    </group>
  );
}

/* ── the crew-neck T-shirt, from the studio photos in public/models (front and back) ──
 * Each photo becomes a softly rounded panel: the shirt is cut out by the photo's own outline and
 * puffed by the distance from its edge, so it turns like a garment while keeping the photo's real
 * folds and light. The customer's design is multiplied into the chest, so the folds shade the ink. */
const TEE_FRONT = "/models/tshirt-front.png";
const TEE_BACK = "/models/tshirt-back.png";
/** height ÷ width of the cut-out photos */
const TEE_ASPECT = 1222 / 1024;
/** the chest is about 60% of the photo's width (the rest is sleeves) */
const TEE_CHEST = 0.6;

function useLoadedImage(url: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let live = true;
    const i = new Image();
    i.onload = () => live && setImg(i);
    i.src = url;
    return () => {
      live = false;
    };
  }, [url]);
  return img;
}

/** a panel shaped by a cut-out photo: flat outside, rising softly from the edge inwards */
function puffedPanel(img: HTMLImageElement, GW: number, GH: number, T: number, k: number) {
  const NX = 170;
  const NY = Math.round((NX * GH) / GW);
  const c = document.createElement("canvas");
  c.width = NX;
  c.height = NY;
  const x2 = c.getContext("2d")!;
  x2.drawImage(img, 0, 0, NX, NY);
  const a = x2.getImageData(0, 0, NX, NY).data;
  const D = new Float32Array(NX * NY);
  for (let i = 0; i < NX * NY; i++) D[i] = a[i * 4 + 3] > 127 ? 1e9 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= NX || y >= NY ? 0 : D[y * NX + x]);
  for (let y = 0; y < NY; y++)
    for (let x = 0; x < NX; x++) {
      const i = y * NX + x;
      if (D[i]) D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
  for (let y = NY - 1; y >= 0; y--)
    for (let x = NX - 1; x >= 0; x--) {
      const i = y * NX + x;
      if (D[i]) D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }
  // smooth the distance steps (a few box-blur passes inside the shirt), so the surface rises without terraces
  for (let pass = 0; pass < 4; pass++) {
    const src = D.slice();
    for (let y = 1; y < NY - 1; y++)
      for (let x = 1; x < NX - 1; x++) {
        const i = y * NX + x;
        if (!src[i]) continue;
        D[i] = (src[i - NX - 1] + src[i - NX] + src[i - NX + 1] + src[i - 1] + src[i] + src[i + 1] + src[i + NX - 1] + src[i + NX] + src[i + NX + 1]) / 9;
      }
  }
  const cell = GW / NX;
  const geo = new THREE.PlaneGeometry(GW, GH, 200, Math.round((200 * GH) / GW));
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const fx = (p.getX(i) / GW + 0.5) * NX - 0.5;
    const fy = (0.5 - p.getY(i) / GH) * NY - 0.5;
    const x0 = Math.max(0, Math.min(NX - 2, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(NY - 2, Math.floor(fy)));
    const tx = Math.min(1, Math.max(0, fx - x0));
    const ty = Math.min(1, Math.max(0, fy - y0));
    const v = (q: number, r: number) => D[r * NX + q];
    const d = ((v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty) * cell;
    p.setZ(i, d > 0 ? T * (1 - Math.exp(-d / k)) : 0);
  }
  geo.computeVertexNormals();
  return geo;
}

/** the photo tinted to the shirt's colour, with the design printed on the chest (front only) */
function teeTexture(img: HTMLImageElement, colour: string, art?: HTMLCanvasElement, print?: { x: number; y: number; w: number; h: number }) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0);
  if (colour.toLowerCase() !== "#ffffff" && colour.toLowerCase() !== "#f5f5f2") {
    x.globalCompositeOperation = "multiply";
    x.fillStyle = colour;
    x.fillRect(0, 0, c.width, c.height);
  }
  if (art && print) {
    // ink on cotton: multiplied in, so the photo's folds and shadows show through the design
    x.globalCompositeOperation = "multiply";
    x.drawImage(art, print.x, print.y, print.w, print.h);
  }
  // keep the shirt's outline
  x.globalCompositeOperation = "destination-in";
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

/**
 * Where the shirt's body sits in a cut-out photo: across, the middle between its sides below the
 * sleeves; down, the middle between the bottom of the collar and the hem (pixels).
 */
function teeBody(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0);
  const a = x.getImageData(0, 0, c.width, c.height).data;
  const solid = (px: number, py: number) => a[(py * c.width + px) * 4 + 3] > 127;
  const W = c.width;
  const H = c.height;
  // the body's sides, on a row well below the sleeves
  const row = Math.round(H * 0.75);
  let left = 0;
  let right = W - 1;
  while (left < W && !solid(left, row)) left++;
  while (right > 0 && !solid(right, row)) right--;
  const cx = (left + right) / 2;
  // down the middle: the collar's opening ends where the shirt turns solid again; the hem is the last solid pixel
  let y = 0;
  while (y < H && !solid(Math.round(cx), y)) y++;
  while (y < H && solid(Math.round(cx), y)) y++;
  let top = y;
  while (top < H && !solid(Math.round(cx), top)) top++;
  if (top >= H * 0.4) top = Math.round(H * 0.1); // no opening found: the collar sits about a tenth of the way down
  let hem = H - 1;
  while (hem > 0 && !solid(Math.round(cx), hem)) hem--;
  // the eye reads the centre of a shirt a touch above its exact middle (the hem is plain fabric)
  return { cx, cy: top + (hem - top) * 0.44 };
}

/** photo-lit cloth: mostly the photo's own light, with a little real light so it reads as it turns */
const teeMat = (map: THREE.Texture) =>
  new THREE.MeshStandardMaterial({ map, color: new THREE.Color(0.42, 0.42, 0.42), emissive: new THREE.Color("#ffffff"), emissiveMap: map, emissiveIntensity: 0.66, roughness: 0.95, alphaTest: 0.5, envMapIntensity: 0.15 });

function PhotoTeeModel({ art, w, h, body }: { art: HTMLCanvasElement; w: number; h: number; body?: string }) {
  const front = useLoadedImage(TEE_FRONT);
  const back = useLoadedImage(TEE_BACK);
  const W = Math.max(w * 2.1, 18);
  const GW = W / TEE_CHEST;
  const GH = GW * TEE_ASPECT;
  const colour = body ?? "#ffffff";
  const built = useMemo(() => {
    if (!front || !back) return null;
    // a body-deep shirt: about 4 in out front and back at the chest, rounding off to the seams
    const T = W * 0.21;
    const k = W * 0.13;
    // the print: in the middle of the shirt's body (measured from the photo, which isn't quite symmetrical)
    const body = teeBody(front);
    const pw = Math.min(w, W * 0.46);
    const ph = (pw * h) / w;
    const s = front.width / GW;
    const print = { x: body.cx - (pw * s) / 2, y: body.cy - (ph * s) / 2, w: pw * s, h: ph * s };
    return {
      frontGeo: puffedPanel(front, GW, GH, T, k),
      backGeo: puffedPanel(back, GW, GH, T, k),
      frontMat: teeMat(teeTexture(front, colour, art, print)),
      backMat: teeMat(teeTexture(back, colour)),
    };
  }, [front, back, art, w, h, W, GW, GH, colour]);
  if (!built) return null;
  return (
    <group>
      <mesh geometry={built.frontGeo} material={built.frontMat} />
      {/* the back photo on the far side, facing out */}
      <mesh geometry={built.backGeo} material={built.backMat} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

/** the moon's surface: grey with soft craters */
const moonTex = () =>
  canvasTex(1024, 512, (c) => {
    c.fillStyle = "#d9d4c8";
    c.fillRect(0, 0, 1024, 512);
    let r = 77;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 26; i++) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "rgba(120,112,100,0.35)");
      g.addColorStop(1, "rgba(120,112,100,0)");
      c.save();
      c.translate(rnd() * 1024, rnd() * 512);
      c.scale(40 + rnd() * 140, 30 + rnd() * 90);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    for (let i = 0; i < 380; i++) {
      const x = rnd() * 1024;
      const y = rnd() * 512;
      const s = 2 + rnd() * 9;
      c.strokeStyle = "rgba(90,84,74,0.35)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(x, y, s, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.beginPath();
      c.arc(x - s * 0.25, y - s * 0.25, s * 0.6, 0, Math.PI * 2);
      c.fill();
    }
  });

/** the photo as an LED engraving: its edges and highlights glowing ice-blue on clear acrylic */
function engravedArt(art: HTMLCanvasElement) {
  const W = Math.min(art.width, 768);
  const H = Math.round((W * art.height) / art.width);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  x.drawImage(art, 0, 0, W, H);
  const src = x.getImageData(0, 0, W, H);
  const out = x.createImageData(W, H);
  const lum = (i: number) => (src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11) / 255;
  for (let y = 1; y < H - 1; y++)
    for (let xx = 1; xx < W - 1; xx++) {
      const i = (y * W + xx) * 4;
      const gx = lum(i + 4) - lum(i - 4);
      const gy = lum(i + W * 4) - lum(i - W * 4);
      const v = Math.min(1, Math.hypot(gx, gy) * 3.2 + Math.pow(lum(i), 2.2) * 0.55);
      out.data[i] = 190 * v + 40;
      out.data[i + 1] = 228 * v + 20;
      out.data[i + 2] = 255;
      out.data[i + 3] = 255 * v;
    }
  x.putImageData(out, 0, 0);
  return artTexFrom(c);
}

/** the photo faded out towards its edges, so it blends into the lamp */
function fadedArt(art: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = art.width;
  c.height = art.height;
  const x = c.getContext("2d")!;
  x.drawImage(art, 0, 0);
  x.globalCompositeOperation = "destination-in";
  const g = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.3, c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.52);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  return artTexFrom(c);
}

/** a soft warm glow, brightest in the middle (drawn behind a lit lamp) */
function haloTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,214,150,0.55)");
  g.addColorStop(0.35, "rgba(255,190,110,0.22)");
  g.addColorStop(1, "rgba(255,170,80,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** the printed heart (render.ts shapePath) as a 3D outline, so the panel is cut exactly round the print */
function printHeart(w: number, h: number) {
  const P = (x: number, y: number): [number, number] => [x * w - w / 2, h / 2 - y * h];
  const s = new THREE.Shape();
  s.moveTo(...P(0.5, 1));
  s.bezierCurveTo(...P(0.1, 0.72), ...P(-0.02, 0.38), ...P(0.12, 0.16));
  s.bezierCurveTo(...P(0.26, -0.02), ...P(0.46, 0.04), ...P(0.5, 0.28));
  s.bezierCurveTo(...P(0.54, 0.04), ...P(0.74, -0.02), ...P(0.88, 0.16));
  s.bezierCurveTo(...P(1.02, 0.38), ...P(0.9, 0.72), ...P(0.5, 1));
  return s;
}

/**
 * The photo lamp: a thick acrylic panel cut to the chosen shape (square, round or heart), the photo
 * printed on its face and lit from the walnut base's LED strip below.
 */
function GlowPanelLamp({ art, w, h, shape, lit }: { art: HTMLCanvasElement; w: number; h: number; shape: string; lit: boolean }) {
  const t = 0.32;
  const kind = shape === "heart" ? "heart" : shape === "circle" ? "circle" : "rectangle";
  const out = useMemo(() => (kind === "heart" ? printHeart(w, h) : outline(w, h, Math.min(w, h) * 0.05, kind)), [w, h, kind]);
  const slab = useMemo(() => slabGeo(out, t, 0.05), [out]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  const map = useMemo(() => artTexFrom(art), [art]);
  const halo = useMemo(() => haloTex(), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex("#6e4a2c", "#3f2816", [1, 1], 5), roughness: 0.5 }), []);
  const bw = Math.max(w * 0.82, 3.2);
  const bh = 1.15;
  const bd = 2.3;
  // the panel stands 0.35 deep in the base's slot (a heart stands on its tip)
  const by = -h / 2 + (kind === "heart" ? 0.25 : 0.35) - bh / 2;
  return (
    <group position={[0, 0.6, 0]}>
      {lit && (
        <mesh position={[0, 0.2, -0.9]}>
          <planeGeometry args={[Math.max(w, h) * 2.6, Math.max(w, h) * 2.6]} />
          <meshBasicMaterial map={halo} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {/* the acrylic panel, its edges catching the LED light */}
      <mesh geometry={slab}>
        <meshPhysicalMaterial {...glassProps} opacity={0.4} color="#fff4e2" emissive={lit ? "#ffc678" : "#000000"} emissiveIntensity={lit ? 0.45 : 0} />
      </mesh>
      {/* the photo, glowing when the lamp is on */}
      <mesh geometry={face} position={[0, 0, t / 2 + 0.006]}>
        <meshStandardMaterial map={map} transparent emissive="#ffffff" emissiveMap={map} emissiveIntensity={lit ? 0.8 : 0} roughness={0.35} />
      </mesh>
      {/* a frosted, warm back */}
      <mesh geometry={face} position={[0, 0, -t / 2 - 0.006]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial color={lit ? "#ffe3b6" : "#e9e5dd"} emissive="#ffc27a" emissiveIntensity={lit ? 0.55 : 0} roughness={0.8} />
      </mesh>
      {/* the walnut base with its LED slot and a small switch */}
      <mesh position={[0, by, 0]} material={wood}>
        <boxGeometry args={[bw, bh, bd]} />
      </mesh>
      <mesh position={[0, by + bh / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[bw * 0.88, t + 0.14]} />
        <meshBasicMaterial color={lit ? "#ffd697" : "#241c16"} toneMapped={false} />
      </mesh>
      <mesh position={[bw / 2 - 0.55, by - 0.1, bd / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.08, 24]} />
        <meshStandardMaterial color={lit ? "#9fe0ff" : "#555"} emissive={lit ? "#58c4ff" : "#000"} emissiveIntensity={lit ? 1.2 : 0} />
      </mesh>
      {lit && <pointLight position={[0, by + bh, 3.2]} intensity={3.2} distance={Math.max(w, h) * 3.5} color="#ffd59a" />}
    </group>
  );
}

/* ── lamps: a glowing moon with the photo on its face, the photo panel lamp, or an LED acrylic lamp ── */
function LampModel({ art, w, h, variant = "moon", shape = "square", lit = true }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; shape?: string; lit?: boolean }) {
  const moon = useMemo(() => moonTex(), []);
  const photo = useMemo(() => fadedArt(art), [art]);
  const engraved = useMemo(() => (variant === "illusion" ? engravedArt(art) : null), [art, variant]);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex("#b98a5c", "#7c5431", [1, 1], 3), roughness: 0.6 }), []);
  const R = Math.min(w, h) / 2 + 0.6;
  const cap = useMemo(() => {
    const a = 0.62;
    const g = new THREE.SphereGeometry(R * 1.004, 64, 64, Math.PI / 2 - a, a * 2, Math.PI / 2 - a, a * 2);
    const rc = R * Math.sin(a);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * rc) + 0.5, p.getY(i) / (2 * rc) + 0.5);
    return g;
  }, [R]);
  // a round moon lamp is the moon; square and heart lamps are a lit photo panel on a wooden base
  if (variant === "panel" || (variant === "moon" && shape !== "circle")) return <GlowPanelLamp art={art} w={w} h={h} shape={shape} lit={lit} />;
  if (variant === "illusion")
    return (
      <group position={[0, 0.6, 0]}>
        <mesh>
          <boxGeometry args={[w, h, 0.2]} />
          <meshPhysicalMaterial {...glassProps} opacity={0.12} color="#dfefff" />
        </mesh>
        {/* the engraving, lit from below */}
        <mesh position={[0, 0, 0.11]}>
          <planeGeometry args={[w * 0.94, h * 0.94]} />
          <meshBasicMaterial map={engraved} transparent opacity={lit ? 1 : 0.18} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, -h / 2 - 0.55, 0]}>
          <boxGeometry args={[w * 0.75, 1.1, 1.7]} />
          <meshStandardMaterial color="#111113" roughness={0.45} />
        </mesh>
        <mesh position={[0, -h / 2 - 0.02, 0]}>
          <boxGeometry args={[w * 0.6, 0.06, 0.3]} />
          <meshBasicMaterial color="#9fd4ff" />
        </mesh>
      </group>
    );
  return (
    <group position={[0, 0.5, 0]}>
      <mesh>
        <sphereGeometry args={[R, 96, 64]} />
        <meshStandardMaterial map={moon} emissive="#ffcf8a" emissiveMap={moon} emissiveIntensity={lit ? 0.55 : 0} roughness={0.95} />
      </mesh>
      <mesh geometry={cap}>
        <meshStandardMaterial map={photo} transparent emissive="#ffd9a0" emissiveMap={photo} emissiveIntensity={lit ? 0.35 : 0} roughness={0.95} depthWrite={false} />
      </mesh>
      {lit && <pointLight position={[0, 0, R * 1.8]} intensity={4} distance={R * 6} color="#ffd59a" />}
      {/* the wooden stand */}
      <mesh position={[0, -R - 0.2, 0]} material={wood}>
        <cylinderGeometry args={[R * 0.55, R * 0.6, 0.5, 48]} />
      </mesh>
      <mesh position={[0, -R + 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={wood}>
        <torusGeometry args={[R * 0.42, 0.12, 12, 48]} />
      </mesh>
    </group>
  );
}

/* ── Christmas ornament: a glazed ceramic disc on a satin ribbon ── */
function OrnamentModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const d = Math.min(w, h);
  const t = 0.2;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(d, d, 0, "circle"), [d]);
  const slab = useMemo(() => slabGeo(out, t, 0.06), [out]);
  const face = useMemo(() => faceGeo(out, d, d), [out, d]);
  const gold = useMemo(() => metal("gold"), []);
  const ribbon = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#b3152b", roughness: 0.35, sheen: 1, sheenColor: new THREE.Color("#ff8090") }), []);
  return (
    <group position={[0, -0.9, 0]}>
      <mesh geometry={slab}>
        <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh geometry={face} position={[0, 0, t / 2 + 0.002]} material={printMat(map, 0.9)} />
      <mesh position={[0, 0, 0]} material={gold}>
        <torusGeometry args={[d / 2, 0.05, 12, 96]} />
      </mesh>
      <mesh position={[0, d / 2 + 0.95, 0]} scale={[0.55, 1, 0.25]} material={ribbon}>
        <torusGeometry args={[1, 0.12, 12, 48]} />
      </mesh>
    </group>
  );
}

/* ── tags: a leather luggage tag with its strap, or an acrylic car charm on a cord ── */
function TagModel({ art, w, h, variant = "luggage" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const charm = variant === "charm";
  const t = charm ? 0.22 : 0.16;
  const map = useMemo(() => artTexFrom(art), [art]);
  const out = useMemo(() => outline(w, h, Math.min(w, h) * (charm ? 0.3 : 0.12)), [w, h, charm]);
  const inner = useMemo(() => outline(w - 0.35, h - 0.6, Math.min(w, h) * 0.08), [w, h]);
  const slab = useMemo(() => slabGeo(out, t, 0.04), [out, t]);
  const leather = useLeather("#5b3a24");
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ ...glassProps, opacity: 0.2 }), []);
  const steel = useMemo(() => metal(charm ? "gold" : "silver"), [charm]);
  const strap = useMemo(() => {
    const pts = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return new THREE.Vector3(Math.sin(a) * 0.5, h / 2 + 1.6 + Math.cos(a) * 1.9 - 0.3, Math.sin(a * 2) * 0.1);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, charm ? 0.05 : 0.14, 10, true);
  }, [h, charm]);
  return (
    <group position={[0, -1.2, 0]}>
      <mesh geometry={slab} material={charm ? glass : leather} />
      {charm ? (
        <mesh geometry={faceGeo(out, w, h)} position={[0, 0, 0]} material={printMat(map, 0.3)} />
      ) : (
        <mesh geometry={faceGeo(inner, w - 0.35, h - 0.6)} position={[0, -0.15, t / 2 + 0.003]} material={printMat(map, 0.35)} />
      )}
      <mesh position={[0, h / 2 - 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
        <torusGeometry args={[0.16, 0.05, 10, 32]} />
      </mesh>
      <mesh geometry={strap} material={charm ? new THREE.MeshStandardMaterial({ color: "#c0392b", roughness: 0.6 }) : leather} />
      {charm && (
        <mesh position={[0, h / 2 + 3.6, 0]} material={steel}>
          <sphereGeometry args={[0.28, 24, 16]} />
        </mesh>
      )}
    </group>
  );
}

/* ── fabric: a blanket hanging over a wooden rail, or a car sun shade ── */
function FabricModel({ art, w, h, variant = "blanket" }: { art: HTMLCanvasElement; w: number; h: number; variant?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const shade = variant === "sunshade";
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 96, 96);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      if (shade) p.setZ(i, -((x * x) / (w * w)) * w * 0.18);
      else {
        // folds grow towards the hem; the top hangs straight from the rail
        const down = (h / 2 - y) / h;
        const amp = 0.08 + Math.pow(down, 1.3) * Math.min(w, h) * 0.05;
        p.setZ(i, amp * Math.sin((x / w) * Math.PI * 7 + down * 1.5) + amp * 0.4 * Math.sin((x / w) * Math.PI * 13));
      }
    }
    g.computeVertexNormals();
    return g;
  }, [w, h, shade]);
  const cloth = useMemo(() => (shade ? printMat(map, 0.25) : fabricMat({ map, w, h, side: THREE.DoubleSide })), [map, w, h, shade]);
  const binding = useMemo(() => {
    if (!shade) return null;
    const pts: THREE.Vector3[] = [];
    const n = 200;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 4;
      const side = Math.floor(t);
      const s = t - side;
      const [u, v] = side === 0 ? [-1 + 2 * s, -1] : side === 1 ? [1, -1 + 2 * s] : side === 2 ? [1 - 2 * s, 1] : [-1, 1 - 2 * s];
      const x = (u * w) / 2;
      pts.push(new THREE.Vector3(x, (v * h) / 2, -((x * x) / (w * w)) * w * 0.18));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 400, 0.12, 8, true);
  }, [shade, w, h]);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex("#a8794c", "#6e4a2a", [1, 1], 8), roughness: 0.55 }), []);
  return (
    <group>
      <mesh geometry={geo} material={cloth} />
      {shade && binding ? (
        <>
          <mesh geometry={binding}>
            <meshStandardMaterial color="#1b1b1d" roughness={0.8} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * w * 0.32, h / 2 - 0.9, -((w * 0.32) ** 2 / (w * w)) * w * 0.18 + 0.15]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.55, 0.65, 0.25, 32]} />
              <meshPhysicalMaterial {...glassProps} opacity={0.35} color="#e6f1ff" />
            </mesh>
          ))}
        </>
      ) : (
        <mesh position={[0, h / 2 + 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={wood}>
          <cylinderGeometry args={[0.45, 0.45, w + 2.5, 32]} />
        </mesh>
      )}
    </group>
  );
}

/* ── pen stand: a printed cup with pens in it ── */
function PenstandModel({ art, w, h }: { art: HTMLCanvasElement; w: number; h: number }) {
  const r = Math.max(1.4, w / (2 * Math.PI));
  const map = useMemo(() => {
    const t = artTexFrom(art);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }, [art]);
  const print = useMemo(() => new THREE.MeshPhysicalMaterial({ map, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }), [map]);
  const inside = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f2f0ec", roughness: 0.6, side: THREE.BackSide }), []);
  const pens = ["#1f4fbf", "#c0392b", "#1b1b1d"];
  return (
    <group position={[0, -0.8, 0]}>
      <mesh material={print}>
        <cylinderGeometry args={[r, r, h, 96, 1, true, -Math.PI, Math.PI * 2]} />
      </mesh>
      <mesh material={inside}>
        <cylinderGeometry args={[r * 0.95, r * 0.95, h, 64, 1, true]} />
      </mesh>
      <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.975, r * 0.03, 10, 96]} />
        <meshStandardMaterial color="#f7f5f1" roughness={0.4} />
      </mesh>
      <mesh position={[0, -h / 2 + 0.05, 0]}>
        <cylinderGeometry args={[r, r, 0.1, 64]} />
        <meshStandardMaterial color="#efece7" roughness={0.6} />
      </mesh>
      {pens.map((c, i) => (
        <group key={c} position={[(i - 1) * r * 0.4, h / 2 - 0.5, (i % 2 ? -0.3 : 0.2) * r]} rotation={[0.12 * (i - 1), 0, (i - 1) * 0.22]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 5.2, 16]} />
            <meshStandardMaterial color={c} roughness={0.35} />
          </mesh>
          <mesh position={[0, 4.4, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.6, 16]} />
            <meshStandardMaterial color="#d8dbe0" metalness={1} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ── boxes: a kids' tiffin, a gift hamper, an earbuds case, a wall charging holder ── */
function BoxModel({ art, w, h, variant = "hamper", body }: { art: HTMLCanvasElement; w: number; h: number; variant?: string; body?: string }) {
  const map = useMemo(() => artTexFrom(art), [art]);
  const print = useMemo(() => printMat(map, 0.5), [map]);
  const out = useMemo(() => outline(w, h, Math.min(w, h) * (variant === "earbuds" ? 0.35 : 0.12)), [w, h, variant]);
  const face = useMemo(() => faceGeo(out, w, h), [out, w, h]);
  if (variant === "tiffin") {
    const D = Math.max(2.2, Math.min(w, h) * 0.45);
    const lid = slabGeo(outline(w + 0.2, h + 0.2, Math.min(w, h) * 0.18), 0.5, 0.15);
    const base = slabGeo(outline(w, h, Math.min(w, h) * 0.16), D, 0.15);
    const colour = body ?? "#4f9fe0";
    return (
      <group rotation={FLAT}>
        <mesh geometry={base} position={[0, 0, -D / 2 - 0.25]}>
          <meshPhysicalMaterial color={colour} roughness={0.35} clearcoat={0.5} />
        </mesh>
        <mesh geometry={lid}>
          <meshPhysicalMaterial color="#ffffff" roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh geometry={face} position={[0, 0, 0.252]} scale={[0.92, 0.88, 1]} material={print} />
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * (w / 2 + 0.16), 0, -0.3]}>
            <boxGeometry args={[0.2, h * 0.35, 0.9]} />
            <meshPhysicalMaterial color={colour} roughness={0.3} clearcoat={0.5} />
          </mesh>
        ))}
      </group>
    );
  }
  if (variant === "earbuds") {
    const D = Math.min(w, h) * 0.5;
    const shell = slabGeo(out, D, Math.min(D * 0.22, Math.min(w, h) * 0.12));
    return (
      <group>
        <mesh geometry={shell}>
          <meshPhysicalMaterial color={body ?? "#fbfbfb"} roughness={0.25} clearcoat={0.8} />
        </mesh>
        <mesh geometry={face} position={[0, 0, D / 2 + 0.003]} scale={[0.95, 0.95, 1]} material={printMat(map, 0.8)} />
        <mesh position={[0, h * 0.18, 0]}>
          <boxGeometry args={[w * 1.002, 0.02, D * 1.002]} />
          <meshStandardMaterial color="#b9bcc2" />
        </mesh>
        <mesh position={[0, -h * 0.2, D / 2 + 0.01]}>
          <sphereGeometry args={[0.05, 12, 8]} />
          <meshBasicMaterial color="#5be37d" />
        </mesh>
      </group>
    );
  }
  if (variant === "holder") {
    const D = 1.1;
    return (
      <group>
        <mesh position={[0, h * 0.18, -D / 2 - 0.08]}>
          <boxGeometry args={[w, h * 1.4, 0.16]} />
          <meshPhysicalMaterial color="#f4f4f2" roughness={0.4} clearcoat={0.3} />
        </mesh>
        {/* the phone resting in the pocket */}
        <mesh position={[0, h * 0.42, -D * 0.55]}>
          <boxGeometry args={[w * 0.72, h * 1.1, 0.35]} />
          <meshPhysicalMaterial color="#17181b" roughness={0.2} clearcoat={1} />
        </mesh>
        {/* the open pocket: front, sides and bottom */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[w, h, 0.1]} />
          <meshPhysicalMaterial color="#f7f7f5" roughness={0.35} clearcoat={0.4} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * (w / 2 - 0.05), 0, -D / 2]}>
            <boxGeometry args={[0.1, h, D]} />
            <meshPhysicalMaterial color="#f7f7f5" roughness={0.35} clearcoat={0.4} />
          </mesh>
        ))}
        <mesh position={[0, -h / 2 + 0.05, -D / 2]}>
          <boxGeometry args={[w, 0.1, D]} />
          <meshPhysicalMaterial color="#f7f7f5" roughness={0.35} clearcoat={0.4} />
        </mesh>
        <mesh geometry={face} position={[0, 0, 0.053]} material={print} />
      </group>
    );
  }
  // gift hamper: a lidded box, ribbon, bow and the printed card on the front
  const D = Math.max(w, h) * 0.75;
  const kraft = new THREE.MeshStandardMaterial({ map: boardTex(body ?? "#c9a27a", w, D), roughness: 0.85 });
  const satin = new THREE.MeshPhysicalMaterial({ color: "#b5162f", roughness: 0.3, sheen: 1, sheenColor: new THREE.Color("#ff7a8a") });
  const H = h + 1.4;
  return (
    <group>
      <mesh material={kraft}>
        <boxGeometry args={[w + 2, H, D]} />
      </mesh>
      <mesh position={[0, H / 2 + 0.15, 0]} material={kraft}>
        <boxGeometry args={[w + 2.25, 0.9, D + 0.25]} />
      </mesh>
      <mesh position={[0, 0.2, 0]} material={satin}>
        <boxGeometry args={[0.7, H + 1.0, D + 0.3]} />
      </mesh>
      <mesh position={[0, H / 2 + 0.62, 0]} material={satin}>
        <boxGeometry args={[w + 2.3, 0.06, 0.7]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.75, H / 2 + 1.05, 0]} rotation={[Math.PI / 2, 0, k * 0.5]} scale={[1, 1, 0.55]} material={satin}>
          <torusGeometry args={[0.7, 0.17, 12, 40]} />
        </mesh>
      ))}
      <mesh geometry={face} position={[0, -0.2, D / 2 + 0.01]} material={print} />
    </group>
  );
}

/**
 * The everyday-gift models: how big they are on screen, the camera's height (degrees; a high camera
 * for things lying on a desk) and where their floor shadow sits.
 */
function extraFit(model: ProductModel | undefined, w: number, h: number, variant?: string): { size: [number, number]; lift?: number; floor?: number } | undefined {
  const m = Math.min(w, h);
  switch (model) {
    case "cushion": {
      if (variant === "neck") {
        const { R, tube } = neckDims(w, h);
        return { size: [2 * (R + tube) + 0.4, 2 * (R + tube) + 0.4], lift: 8, floor: -(R + tube) };
      }
      return { size: [w + 0.6, h + 0.6], lift: 6, floor: -h / 2 };
    }
    case "coaster":
      return { size: [m * 1.55, m * 1.05], lift: 9, floor: -m / 2 };
    case "magnet":
      if (variant === "grip") return { size: [m * 2.4 + 0.6, m * 4.05 + 0.8] };
      return variant === "badge" ? { size: [m + 0.4, m + 0.4] } : { size: [w + 0.3, h + 0.3] };
    case "mousepad":
      return { size: [w + 0.5, h * 0.78], lift: 34, floor: -0.09 };
    case "book":
      return { size: [w + 0.8, h + (variant === "notebook" ? 1.6 : 0.4)], lift: 8, floor: -h / 2 };
    case "paper":
      if (variant === "cards") return { size: [w * 2.6, h * 1.7], lift: 34, floor: -0.36 };
      if (variant === "stickers") return { size: [w * 2.4, h * 1.4], lift: 34, floor: -0.05 };
      if (variant === "envelope") return { size: [w * 1.35, h * 1.05], lift: 34, floor: -0.08 };
      return { size: [w * 1.15, h * 0.8], lift: 34, floor: variant === "pad" ? -0.5 : -0.24 };
    case "puzzle":
      return { size: [w * 1.3, h * 0.82], lift: 34, floor: -0.11 };
    case "tshirt": {
      const W = Math.max(w * 2.1, 18);
      const GW = W / TEE_CHEST;
      return { size: [GW * 1.04, GW * TEE_ASPECT * 1.04] };
    }
    case "lamp": {
      if (variant === "illusion") return { size: [w + 0.6, h + 2.4], lift: 8, floor: -h / 2 - 0.5 };
      if (variant === "panel") return { size: [Math.max(w * 0.82, 3.2) + 1.6, h + 2.6], lift: 7, floor: 0.6 - h / 2 + 0.35 - 1.15 };
      const R = m / 2 + 0.6;
      return { size: [2 * R + 1, 2 * R + 1.6], lift: 8, floor: 0.05 - R };
    }
    case "ornament":
      return { size: [m + 0.8, m + 2.6] };
    case "tag":
      return { size: [w + 0.8, h + 5.4] };
    case "fabric":
      return variant === "sunshade" ? { size: [w + 0.6, h + 0.6] } : { size: [w + 3, h + 1.4] };
    case "penstand": {
      const r = Math.max(1.4, w / (2 * Math.PI));
      return { size: [2 * r + 2.4, h + 5.2], lift: 12, floor: -0.8 - h / 2 };
    }
    case "box": {
      if (variant === "tiffin") return { size: [w + 0.8, h * 0.9 + 1], lift: 34, floor: -(Math.max(2.2, m * 0.45) + 0.5) };
      if (variant === "earbuds") return { size: [w + 0.4, h + 0.4], lift: 8, floor: -h / 2 };
      if (variant === "holder") return { size: [w + 0.4, h * 1.75] };
      return { size: [w + 2.6, h + 3.8], lift: 14, floor: -(h + 1.4) / 2 };
    }
  }
  return undefined;
}

/** overall outer size of a finish, for fitting the camera and placing the contact shadow */
/** the product models this viewer can build besides the wall finishes */
export type ProductModel =
  | "mug"
  | "bottle"
  | "phone"
  | "wallet"
  | "calendar"
  | "desk-calendar"
  | "clock"
  | "board"
  | "keychain"
  | "nameslip"
  | "nameplate"
  | "frame"
  | "gallery"
  | "woodblock"
  | "easel"
  | "monogram"
  | "cushion"
  | "coaster"
  | "magnet"
  | "mousepad"
  | "book"
  | "paper"
  | "puzzle"
  | "tshirt"
  | "lamp"
  | "ornament"
  | "tag"
  | "fabric"
  | "penstand"
  | "box";
/** models that stand on a table (a floor shadow and a camera a little higher) */
const STANDING: Partial<Record<ProductModel, number>> = { mug: 13, bottle: 9, "desk-calendar": 12, wallet: 14, woodblock: 9, easel: 10 };

function outerSize(finish: FinishId | undefined, w: number, h: number, model?: ProductModel, variant?: string) {
  const extra = extraFit(model, w, h, variant);
  if (extra) return extra.size;
  if (model === "mug") {
    const { r, H } = mugShape(w, h, variant);
    // the three-panel mug stands on a coaster wider than the mug
    if (variant === "panel") return [r * 3.2, H + 0.25];
    return [r * 2 + 1.1, H];
  }
  if (model === "bottle") {
    const r = w / (0.82 * 2 * Math.PI);
    return [r * 2 + 1.4, h + 5.2];
  }
  if (model === "phone") return [w + 0.9, h + 0.6];
  if (model === "wallet") return [(w + 0.95) * 2 * Math.cos(0.62) + 0.3, h + 1.4];
  if (model === "calendar") return [w + 0.8, h + 1.8];
  if (model === "desk-calendar") return [w + 0.8, h * 1.05];
  if (model === "clock") return [Math.min(w, h) + 0.8, Math.min(w, h) + 0.8];
  if (model === "board") return [w + 0.6, h + 0.6];
  if (model === "keychain") return variant === "film" ? [w + 2, h + 2.6] : [Math.max(w, 1.6) + 0.8, h + 2.8];
  if (model === "nameslip") {
    const bw = Math.max(w * 1.8, 5.5);
    return [bw * 1.35 + w, bw * 1.2];
  }
  if (model === "nameplate") return [w + 0.8, h + 0.8];
  if (model === "frame") return variant === "metal" ? [w + 0.4, h + 0.4] : [w + 2.1, h + 2.1];
  if (model === "gallery") return [w * 1.3 + 2, h * 1.3 + 2];
  if (model === "woodblock") return [w + 0.6, h];
  if (model === "easel") return [w + 0.8, h + 1.1];
  if (model === "monogram") return [w + 1, h + 1];
  if (finish === "black" || finish === "white") return [w + 2.1, h + 2.1];
  if (finish === "floating") return [w * 1.1, h + w * 0.1];
  return [w, h];
}

/** places the camera for the default pose and fits the object to the view */
function Rig({ ow, oh, lift = 4 }: { ow: number; oh: number; lift?: number }) {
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
    cam.position.setFromSpherical(new THREE.Spherical(dist, (90 - lift) * DEG, 12 * DEG));
    cam.near = dist / 50;
    cam.far = dist * 10;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    (controls as { update?: () => void } | null)?.update?.();
  }, [get, width, height, ow, oh, lift]);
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

export default function Viewer3D({
  art,
  finish,
  w,
  h,
  model,
  tint = "#FFFFFF",
  body,
  variant: variantIn,
  ids = {},
  shape,
  phone,
  label,
  slots,
  sides = 1,
  sideButtons = true,
  turnTo,
}: {
  art: string;
  finish?: FinishId;
  w: number;
  h: number;
  model?: ProductModel;
  /** which build of the model, e.g. "sipper", "glass", "wood" (see data/product-profiles.ts) */
  variant?: string;
  /** the chosen option ids, e.g. { hands: "gold", frame: "wood", finish: "black" } */
  ids?: Record<string, string>;
  /** the print's outline (clocks and keychains can be round, square or heart) */
  shape?: string;
  /** phone cases: the phone model id (each has its own size and camera layout) */
  phone?: string;
  /** name-only products (the monogram nameplate): the name to show */
  label?: string;
  /** where each photo sits in the design (0–1), for multi-frame sets */
  slots?: { x: number; y: number; w: number; h: number }[];
  tint?: string;
  /** mugs: the outside colour when the whole mug is coloured (white otherwise) */
  body?: string;
  /** mugs: how many photos go round it (two = one each side), for the side buttons */
  sides?: number;
  /** mugs: the side to face, controlled from outside (the three-panel mug turns to the panel being edited) */
  turnTo?: number;
  /** show the Photo 1 / Photo 2 buttons (off on the product page) */
  sideButtons?: boolean;
}) {
  // a round moon lamp is the moon; a square or heart one is the lit photo panel lamp
  const variant = model === "lamp" && variantIn === "moon" && shape && shape !== "circle" ? "panel" : variantIn;
  const [lampOn, setLampOn] = useState(true);
  const [ow, oh] = outerSize(finish, w, h, model, variant);
  const mug = model === "mug";
  const fit = extraFit(model, w, h, variant);
  const standing = model ? (STANDING[model] ?? fit?.lift) : undefined;
  const [side, setSide] = useState(0);
  const magic = mug && variant === "magic-heart";
  const [hot, setHot] = useState(false);
  // mugs: each photo's centre turned to face you; one photo sits a little turned so the handle shows
  const mugSpan = mug ? mugShape(w, h, variant).span : 0;
  // the belly mug turns a little further for each photo so its handle shows beside the body
  const extra = variant === "belly" ? 0.4 : 0;
  const panel = mug && variant === "panel";
  // the three-panel mug: each panel's centre turned to face you, the side panels a little further so the handle shows
  const mugAngles = panel ? [mugSpan / 3 + 0.3, 0, -mugSpan / 3 - 0.3] : sides >= 2 ? [mugSpan / 4 + extra, -mugSpan / 4 - extra] : [0.95];
  const sideLabels = panel ? ["Left", "Front", "Right"] : mugAngles.map((_, i) => `Photo ${i + 1}`);
  const [boxRef, artPx] = useArtPixels(ow, oh, w, h);
  const artCanvas = useArtCanvas(art, w / h, artPx);
  const key = `${model ?? finish}-${variant ?? ""}-${phone ?? ""}-${w}-${h}`;
  const [shownKey, setShownKey] = useState<string | null>(null);
  // a short "building" state on every change of finish or size, then a 250 ms fade-in
  useEffect(() => {
    if (!artCanvas) return;
    const t = window.setTimeout(() => setShownKey(key), 380);
    return () => window.clearTimeout(t);
  }, [key, artCanvas]);
  const ready = !!artCanvas && shownKey === key;
  useEffect(() => {
    if (!magic || !ready) return;
    const t = window.setTimeout(() => setHot(true), 1800);
    return () => window.clearTimeout(t);
  }, [magic, ready]);
  const cool = finish === "white";

  return (
    <div
      ref={boxRef}
      className="relative size-full cursor-grab active:cursor-grabbing"
      style={{
        // lamps are shown lit, in a dim room
        background: model === "lamp"
          ? lampOn
            ? "radial-gradient(ellipse 80% 75% at 50% 40%, #3a3530 0%, #1d1b19 60%, #0f0e0d 100%)"
            : "radial-gradient(ellipse 85% 80% at 50% 32%, #E7E4DF 0%, #D3CFC8 55%, #BEB9B1 100%)"
          : cool
            ? "radial-gradient(ellipse 85% 80% at 50% 32%, #C9D1DC 0%, #B4BFCD 55%, #9FACBE 100%)"
          : "radial-gradient(ellipse 85% 80% at 50% 32%, #EEF0F2 0%, #DDE0E4 55%, #CDD1D7 100%)",
      }}
    >
      {/* soft drop shadow down-right, separated from the piece (a mug stands on the floor instead) */}
      <div
        hidden={!!standing || model === "keychain" || model === "nameslip" || model === "tag" || model === "ornament" || model === "tshirt" || (model === "magnet" && variant === "grip")}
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
              {!finish && !model && <PlainModel art={artCanvas} w={w} h={h} />}
              {model === "bottle" && <BottleModel art={artCanvas} w={w} h={h} body={body} variant={variant} />}
              {model === "phone" && <PhoneModel art={artCanvas} w={w} h={h} variant={variant} phone={phone} />}
              {model === "wallet" && <WalletModel art={artCanvas} w={w} h={h} body={body} />}
              {model === "calendar" && <CalendarModel art={artCanvas} w={w} h={h} />}
              {model === "desk-calendar" && <DeskCalendarModel art={artCanvas} w={w} h={h} />}
              {model === "clock" && <ClockModel art={artCanvas} w={w} h={h} variant={variant} hands={ids.hands} shape={shape} />}
              {model === "board" && <BoardModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "keychain" && <KeychainModel art={artCanvas} w={w} h={h} variant={variant} finish={ids.finish} shape={shape} />}
              {model === "nameslip" && <NameSlipModel art={artCanvas} w={w} h={h} />}
              {model === "nameplate" && <NameplateModel art={artCanvas} w={w} h={h} variant={ids.plate ?? variant} />}
              {model === "frame" &&
                (variant === "metal" ? (
                  <MetalPanelModel art={artCanvas} w={w} h={h} edge={ids.edge} />
                ) : (
                  <FrameModel art={artCanvas} w={w} h={h} white={ids.frame === "white"} wood={ids.frame === "wood"} glitter={variant === "glitter"} />
                ))}
              {model === "gallery" && slots && <GalleryModel art={artCanvas} w={w} h={h} slots={slots} tone={ids.frame} />}
              {model === "woodblock" && <WoodBlockModel art={artCanvas} w={w} h={h} shape={shape} />}
              {model === "easel" && <EaselModel art={artCanvas} w={w} h={h} />}
              {model === "monogram" && <MonogramModel w={w} h={h} label={label} tone={ids.finish} />}
              {model === "cushion" && <CushionModel art={artCanvas} w={w} h={h} variant={variant} body={body} />}
              {model === "coaster" && <CoasterModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "magnet" && <MagnetModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "mousepad" && <MousepadModel art={artCanvas} w={w} h={h} />}
              {model === "book" && <BookModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "paper" && <PaperModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "puzzle" && <PuzzleModel art={artCanvas} w={w} h={h} />}
              {model === "tshirt" && <PhotoTeeModel art={artCanvas} w={w} h={h} body={body} />}
              {model === "lamp" && <LampModel art={artCanvas} w={w} h={h} variant={variant} shape={shape} lit={lampOn} />}
              {model === "ornament" && <OrnamentModel art={artCanvas} w={w} h={h} />}
              {model === "tag" && <TagModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "fabric" && <FabricModel art={artCanvas} w={w} h={h} variant={variant} />}
              {model === "penstand" && <PenstandModel art={artCanvas} w={w} h={h} />}
              {model === "box" && <BoxModel art={artCanvas} w={w} h={h} variant={variant} body={body} />}
            </Swing>
            {mug && (
              <MugTurn angle={mugAngles[Math.min(turnTo ?? side, mugAngles.length - 1)]}>
                {variant === "belly" ? (
                  <BellyMugModel art={artCanvas} w={w} h={h} tint={tint} body={body} />
                ) : variant === "magic-heart" ? (
                  <MagicCupModel art={artCanvas} w={w} h={h} coat={body} hot={hot} />
                ) : (
                  <MugModel art={artCanvas} w={w} h={h} tint={tint} body={body} />
                )}
              </MugTurn>
            )}
            {panel && <MarbleCoaster r={mugShape(w, h).r} H={mugShape(w, h).H} />}
            {standing ? (
              <ContactShadows position={[0, fit?.floor !== undefined ? fit.floor - 0.005 : (model === "bottle" ? -(h + 3.6) / 2 - 0.45 : model === "desk-calendar" ? -h / 2 - 0.1 : model === "wallet" ? -(h + 1.1) / 2 : model === "woodblock" ? -h / 2 : model === "easel" ? -h / 2 - 0.3 : panel ? -oh / 2 - 0.11 : -oh / 2) - 0.005, 0]} opacity={0.75} scale={ow * 2} blur={1.8} far={1.5} resolution={512} />
            ) : (
              <ContactShadows position={[0, -oh / 2 - 0.6, 0]} opacity={0.3} scale={Math.max(ow, oh) * 2.2} blur={2.6} far={oh} />
            )}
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
            <Rig ow={ow} oh={oh} lift={standing ?? 4} />
          </Canvas>
        )}
      </div>
      {magic && ready && (
        <div className="absolute right-3 top-3 flex rounded-full bg-white/85 p-1 shadow-[0_6px_20px_-8px_rgba(29,53,87,0.35)] ring-1 ring-black/5 backdrop-blur" role="group" aria-label="Drink temperature">
          {[
            { on: !hot, label: "Cold", set: false },
            { on: hot, label: "Hot drink", set: true },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              aria-pressed={b.on}
              onClick={() => setHot(b.set)}
              className={`h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${b.on ? "bg-brand text-white" : "text-ink hover:bg-black/5"}`}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
      {mug && ready && sideButtons && turnTo === undefined && mugAngles.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center">
          <div className="flex rounded-full bg-white/85 p-1 shadow-[0_6px_20px_-8px_rgba(29,53,87,0.35)] ring-1 ring-black/5 backdrop-blur" role="group" aria-label="Turn the mug">
            {mugAngles.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={side === i}
                onClick={() => setSide(i)}
                className={`h-8 rounded-full px-4 text-[13px] font-semibold transition-colors ${side === i ? "bg-brand text-white" : "text-ink hover:bg-black/5"}`}
              >
                {sideLabels[i]}
              </button>
            ))}
          </div>
        </div>
      )}
      {model === "lamp" && ready && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center">
          <div className="flex rounded-full bg-white/90 p-1 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.5)] ring-1 ring-black/5 backdrop-blur" role="group" aria-label="Lamp light">
            {[
              { on: true, label: "Light on" },
              { on: false, label: "Light off" },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                aria-pressed={lampOn === b.on}
                onClick={() => setLampOn(b.on)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${lampOn === b.on ? (b.on ? "bg-amber-400 text-[#2a1d08]" : "bg-[#1d2327] text-white") : "text-ink hover:bg-black/5"}`}
              >
                <span className={`size-2 rounded-full ${b.on ? "bg-amber-300 shadow-[0_0_8px_2px_rgba(251,191,36,0.8)]" : "bg-gray-400"}`} aria-hidden="true" />
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#ECEAE7]">
          <p className="text-[13px] text-[#9CA3AF]">Building the 3D view...</p>
        </div>
      )}
    </div>
  );
}
