"use client";

import { useEffect, useState } from "react";
import type { PhotoSlot } from "@/data/types";

/**
 * The product's photos laid into the layout's photo spaces (cover-cropped, in order, each photo used
 * once; spaces without a photo stay empty), as one picture for the 3D preview.
 */
export function useArrangedPhotos(urls: string[], slots: PhotoSlot[], aspect: number) {
  const [art, setArt] = useState<string>();
  const sig = `${urls.join("|")}#${slots.map((x) => [x.x, x.y, x.w, x.h].map((n) => n.toFixed(3)).join(",")).join(";")}#${aspect.toFixed(3)}`;
  useEffect(() => {
    if (!urls.length || slots.length < 2) return;
    let live = true;
    const load = (u: string) =>
      new Promise<HTMLImageElement | null>((done) => {
        const img = new window.Image();
        if (/^https?:/.test(u)) img.crossOrigin = "anonymous";
        img.onload = () => done(img);
        img.onerror = () => done(null);
        img.src = u;
      });
    void Promise.all(urls.map(load)).then((imgs) => {
      if (!live) return;
      const pics = imgs.filter((x): x is HTMLImageElement => !!x);
      if (!pics.length) return;
      const W = aspect >= 1 ? 1600 : Math.round(1600 * aspect);
      const H = aspect >= 1 ? Math.round(1600 / aspect) : 1600;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      x.fillStyle = "#ffffff";
      x.fillRect(0, 0, W, H);
      slots.forEach((sl, i) => {
        const dw = sl.w * W;
        const dh = sl.h * H;
        const img = pics[i];
        if (!img) {
          // no photo for this space yet: leave it empty
          x.fillStyle = "#eef1f5";
          x.fillRect(sl.x * W, sl.y * H, dw, dh);
          return;
        }
        // cover-crop the photo into its space
        const sc = Math.max(dw / img.naturalWidth, dh / img.naturalHeight);
        const sw = dw / sc;
        const sh = dh / sc;
        x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, sl.x * W, sl.y * H, dw, dh);
      });
      try {
        setArt(c.toDataURL("image/jpeg", 0.9));
      } catch {
        setArt(undefined);
      }
    });
    return () => {
      live = false;
    };
    // the signature covers the photos, the layout and the shape
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return urls.length && slots.length > 1 ? art : undefined;
}

