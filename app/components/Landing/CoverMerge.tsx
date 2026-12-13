"use client";

/**
 * v4 hero scene: a scroll-driven cover flow.
 *
 * Five source playlists start fanned out like a cover flow, with soft floor
 * reflections. As the visitor scrolls, the stage pins and the covers slide
 * together into one stack, which then becomes a single managed playlist
 * wearing a real PlaylistFox cover. Two captions crossfade with it.
 *
 * Scroll progress lives in a ref (no React re-renders per scroll event) and
 * the scene eases toward it every frame. Source covers are drawn on canvases
 * at runtime; the merged cover is a real one from /public/covers.
 *
 * Loaded only on the client through Hero3D (next/dynamic, ssr: false).
 */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const SOURCES: { name: string; colors: [string, string] }[] = [
  { name: "Fresh Finds", colors: ["#3B5BDB", "#74C0FC"] },
  { name: "Late Night Drive", colors: ["#3a1c71", "#b05fd8"] },
  { name: "Deep Focus", colors: ["#1f6f5c", "#8fd3b6"] },
  { name: "Indie Sleaze", colors: ["#b0244f", "#ff8fa8"] },
  { name: "Gym, Loud", colors: ["#1a1512", "#cc5500"] },
];
const MERGED_COVER = "/covers/cloud-nine.jpg";
const N = SOURCES.length;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before a, 1 after b, smooth in between. */
const range = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- canvas-drawn textures ---------- */

function canvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  color = true,
) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';

/** A playlist cover in the style of editorial playlists: gradient + title. */
function sourceCover(name: string, [a, b]: [string, string]) {
  return canvasTexture(512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // soft light bloom, top right
    const r = ctx.createRadialGradient(s * 0.8, s * 0.15, 0, s * 0.8, s * 0.15, s * 0.7);
    r.addColorStop(0, "rgba(255,255,255,0.35)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, s, s);
    // fine grain so it doesn't read as a flat fill
    const img = ctx.getImageData(0, 0, s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 14;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
    // title
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText("PLAYLIST", 40, 64);
    ctx.fillStyle = "#fff";
    ctx.font = `700 64px ${FONT}`;
    const words = name.split(" ");
    const lines = words.length > 2 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : words.length === 2 && name.length > 11 ? words : [name];
    lines.reverse().forEach((line, k) => ctx.fillText(line, 40, s - 48 - k * 70));
  });
}

/** Rounded-corner mask, optionally fading to nothing (for reflections). */
function roundedMask(fade: boolean) {
  return canvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, s, s);
      if (fade) {
        // the reflection plane is mirrored, so the canvas bottom sits next to
        // the card: brightest there, gone by the middle
        const g = ctx.createLinearGradient(0, s, 0, s * 0.62);
        g.addColorStop(0, "#fff");
        g.addColorStop(1, "#000");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = "#fff";
      }
      ctx.beginPath();
      ctx.roundRect(0, 0, s, s, s * 0.08);
      ctx.fill();
    },
    false,
  );
}

/* ---------- one card with its floor reflection ---------- */

type CardHandle = {
  group: THREE.Group;
  card: THREE.MeshBasicMaterial;
  mirror: THREE.MeshBasicMaterial;
};

function Card({
  map,
  size,
  mask,
  fade,
  onReady,
}: {
  map: THREE.Texture;
  size: number;
  mask: THREE.Texture;
  fade: THREE.Texture;
  onReady: (h: CardHandle) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const card = useRef<THREE.MeshBasicMaterial>(null);
  const mirror = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    if (group.current && card.current && mirror.current) {
      onReady({ group: group.current, card: card.current, mirror: mirror.current });
    }
  }, [onReady]);

  return (
    <group ref={group}>
      <mesh>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial
          ref={card}
          map={map}
          alphaMap={mask}
          transparent
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -size - 0.04, 0]} scale={[1, -1, 1]}>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial
          ref={mirror}
          map={map}
          alphaMap={fade}
          transparent
          opacity={0.22}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* ---------- the scene ---------- */

function Scene({
  progress,
}: {
  progress: React.MutableRefObject<number>;
}) {
  const { size, camera, pointer } = useThree();
  const narrow = size.width < 640;
  const CARD = narrow ? 1.25 : 1.7;

  const fox = useTexture(MERGED_COVER);
  fox.colorSpace = THREE.SRGBColorSpace;
  const covers = useMemo(() => SOURCES.map((s) => sourceCover(s.name, s.colors)), []);
  const mask = useMemo(() => roundedMask(false), []);
  const fade = useMemo(() => roundedMask(true), []);

  const sources = useRef<(CardHandle | null)[]>(Array(N).fill(null));
  const merged = useRef<CardHandle | null>(null);
  const root = useRef<THREE.Group>(null);
  const p = useRef(0);

  useEffect(() => {
    camera.position.set(0, 0.35, narrow ? 11 : 7.2);
    camera.lookAt(0, -0.35, 0);
  }, [camera, narrow]);

  useFrame((state, dt) => {
    p.current += (progress.current - p.current) * Math.min(1, dt * 6);
    const v = p.current;
    const t = state.clock.elapsedTime;
    const stack = range(0.05, 0.55, v);
    const merge = range(0.5, 0.85, v);
    const step = narrow ? 0.5 : 1.42;

    sources.current.forEach((h, i) => {
      if (!h) return;
      const c = i - (N - 1) / 2;
      const idle = Math.sin(t * 0.9 + i * 1.3) * 0.05 * (1 - stack);
      // fanned cover flow -> neat stack -> tucked behind the merged cover
      const x = THREE.MathUtils.lerp(c * step, c * 0.04, stack);
      const z = THREE.MathUtils.lerp(-Math.abs(c) * 0.7, -0.05 * Math.abs(c) - 0.02 * i, stack) - merge * 0.5;
      const ry = THREE.MathUtils.lerp(-c * 0.55, 0, stack);
      const rz = THREE.MathUtils.lerp(0, c * 0.05, stack);
      h.group.position.set(x, idle + c * 0.02 * stack, z);
      h.group.rotation.set(0, ry, rz);
      h.group.scale.setScalar(1 - merge * 0.12);
      const o = 1 - range(0, 0.55, merge);
      h.card.opacity = o;
      h.mirror.opacity = 0.22 * o;
    });

    const m = merged.current;
    if (m) {
      const s = 0.75 + merge * 0.4;
      m.group.position.set(0, Math.sin(t * 0.9) * 0.04 * merge, 0.15 + merge * 0.45);
      m.group.rotation.set(0, (1 - merge) * 0.9, 0);
      m.group.scale.setScalar(s);
      const mo = range(0.15, 0.6, merge);
      m.card.opacity = mo;
      m.mirror.opacity = 0.22 * mo;
    }

    if (root.current) {
      root.current.rotation.y = THREE.MathUtils.lerp(root.current.rotation.y, pointer.x * 0.12, 0.05);
      root.current.rotation.x = THREE.MathUtils.lerp(root.current.rotation.x, -pointer.y * 0.05, 0.05);
    }
  });

  return (
    <group ref={root}>
      {covers.map((map, i) => (
        <Card
          key={i}
          map={map}
          size={CARD}
          mask={mask}
          fade={fade}
          onReady={(h) => {
            sources.current[i] = h;
          }}
        />
      ))}
      <Card
        map={fox}
        size={CARD}
        mask={mask}
        fade={fade}
        onReady={(h) => {
          merged.current = h;
        }}
      />
    </group>
  );
}

/* ---------- pinned stage + captions ---------- */

export default function CoverMerge() {
  const wrap = useRef<HTMLDivElement>(null);
  const capA = useRef<HTMLDivElement>(null);
  const capB = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const update = () => {
      const el = wrap.current;
      if (!el) return;
      // Reduced motion: no pinning, just show the finished merge.
      const v = reduced
        ? 1
        : clamp01(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - window.innerHeight));
      progress.current = v;
      if (capA.current) capA.current.style.opacity = String(1 - range(0.25, 0.45, v));
      if (capB.current) capB.current.style.opacity = String(range(0.65, 0.85, v));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [reduced]);

  return (
    <div ref={wrap} className={reduced ? "relative" : "relative h-[220vh]"}>
      <div
        className={
          reduced
            ? "relative h-[460px] sm:h-[560px]"
            : "sticky top-12 h-[calc(100svh-3rem)] max-h-[820px] min-h-[460px]"
        }
        role="img"
        aria-label="Five playlist covers slide together into one playlist as you scroll"
      >
        <Canvas dpr={[1, 2]} camera={{ fov: 32 }} gl={{ antialias: true, alpha: true }}>
          <Suspense fallback={null}>
            <Scene progress={progress} />
          </Suspense>
        </Canvas>

        <div className="pointer-events-none absolute inset-x-0 bottom-[6%] px-5 text-center">
          <div ref={capA} className="transition-opacity duration-150">
            <p className="text-mk-ink text-[clamp(1.5rem,3vw,2.25rem)] font-semibold tracking-[-0.02em]">
              Five playlists I love.
            </p>
            <p className="text-mk-gray mt-1 text-[15px]">Keep scrolling.</p>
          </div>
          <div
            ref={capB}
            className="absolute inset-x-0 top-0 opacity-0 transition-opacity duration-150"
          >
            <p className="text-mk-ink text-[clamp(1.5rem,3vw,2.25rem)] font-semibold tracking-[-0.02em]">
              One playlist that keeps up with all of them.
            </p>
            <p className="text-mk-gray mt-1 text-[15px]">
              Friday Rotation, with a cover the fox painted.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
