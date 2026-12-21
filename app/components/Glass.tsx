"use client";

import { useEffect, useId, useRef } from "react";

// Encode sampling offsets in red and green. Inside the curved rim the
// surface normal is vertical, so the backdrop passes through unchanged.
export function rimMap(width: number, height: number, radius: number, scale: number) {
  const canvas = document.createElement("canvas");
  const density = Math.min(1, 1024 / Math.max(width, height));
  const w = canvas.width = Math.max(1, Math.round(width * density));
  const h = canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pixels = ctx.createImageData(w, h);
  const rim = Math.min(22, radius * 0.52);
  for (let y = 0; y < h; y++) {
    const dy = (y + 0.5) * height / h - height / 2;
    const ny = Math.sign(dy) * Math.max(0, Math.abs(dy) - height / 2 + radius);
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5) * width / w - width / 2;
      const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) - width / 2 + radius);
      const distance = Math.sqrt(nx * nx + ny * ny);
      const depth = radius - distance;
      let offset = 0;
      if (depth >= 0 && depth < rim && distance > 0) {
        const angle = Math.asin(1 - depth / rim);
        const refracted = Math.asin(Math.sin(angle) / 1.5);
        offset = -Math.min(scale / 2, rim * Math.tan(angle - refracted)) / distance;
      }
      const i = (y * w + x) * 4;
      pixels.data[i] = 128 + 254 * nx * offset / scale;
      pixels.data[i + 1] = 128 + 254 * ny * offset / scale;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

// Decorative layer only. Keep controls and their focus rings outside the filter.
export function Glass() {
  const id = "glass" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const layer = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = layer.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const reduced = matchMedia("(prefers-reduced-transparency: reduce)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const image = el.querySelector("feImage")!;
    const displacement = el.querySelector("feDisplacementMap")!;
    const supported = /Chrome\/|Chromium\//.test(navigator.userAgent)
      && CSS.supports("backdrop-filter", "url(#glass)");
    let timer: number;
    const render = () => {
      el.style.removeProperty("backdrop-filter");
      const { clientWidth: w, clientHeight: h } = el;
      if (!supported || reduced.matches || !w || !h) return;
      const radius = Math.min(w / 2, h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius));
      const scale = Math.min(32, radius);
      if (!scale) return;
      const map = rimMap(w, h, radius, scale);
      if (!map) return;
      displacement.setAttribute("scale", String(scale));
      image.setAttribute("href", map);
      el.style.backdropFilter = "url(#" + id + ") blur(var(--glass-blur))";
    };
    const glint = (event: PointerEvent) => {
      if (motion.matches || reduced.matches) return;
      const bounds = host.getBoundingClientRect();
      el.style.setProperty("--light", 100 * (event.clientX - bounds.left) / bounds.width + "%");
    };
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(render, 90);
    });
    observer.observe(el);
    reduced.addEventListener("change", render);
    host.addEventListener("pointermove", glint);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      reduced.removeEventListener("change", render);
      host.removeEventListener("pointermove", glint);
    };
  }, [id]);

  return <span className="glass-layer" ref={layer} aria-hidden="true">
    <svg width="0" height="0" className="absolute">
      <defs>
        <filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage width="100%" height="100%" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  </span>;
}
