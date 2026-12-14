"use client";

/**
 * v4 hero scene: "every playlist, in one place" as something you can watch.
 *
 * Playlist covers orbit a spinning record with the fox on its label, and small
 * glowing "songs" stream from each cover into the record. The whole scene
 * leans toward the cursor and a cover grows when hovered. Every texture is
 * either a local cover in /public or drawn on a canvas at runtime, so nothing
 * is fetched from a CDN.
 *
 * Loaded only on the client through Hero3D (next/dynamic, ssr: false).
 */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const BRAND = "#cc5500";

// Real generated covers first, then a few gradient stand-ins for source
// playlists, alternated so the orbit mixes the two.
const COVER_URLS = [
  "/covers/cloud-nine.jpg",
  "/covers/stargazer.jpg",
  "/covers/garage-anthems.jpg",
];
const GRADIENTS: [string, string][] = [
  ["#3B5BDB", "#74C0FC"],
  ["#7048B6", "#D0A9EE"],
  ["#2F9E6E", "#B2E6C5"],
];

const ORBIT_RADIUS = 4.1;
const TILE = 1.0;
const SONGS = 54;

/* ---------- canvas-drawn textures ---------- */

function canvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** White rounded square on black: rounds the tile corners via alphaMap. */
function roundedAlpha() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(0, 0, s, s, s * 0.12);
    ctx.fill();
  });
}

function gradientCover([a, b]: [string, string]) {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/** Vinyl face: fine concentric grooves plus a soft light sweep. */
function grooveTexture() {
  return canvasTexture(1024, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(0, 0, s, s);
    for (let r = c; r > c * 0.38; r -= 3) {
      ctx.strokeStyle = r % 2 ? "#2c2c2c" : "#161616";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const sheen = ctx.createConicGradient(0, c, c);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.1, "rgba(255,255,255,0.16)");
    sheen.addColorStop(0.2, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    sheen.addColorStop(0.6, "rgba(255,255,255,0.16)");
    sheen.addColorStop(0.7, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
  });
}

/* ---------- record ---------- */

function Record({ reduced }: { reduced: boolean }) {
  const spin = useRef<THREE.Group>(null);
  const logo = useTexture("/logo.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  const grooves = useMemo(grooveTexture, []);

  useFrame((_, dt) => {
    if (!reduced && spin.current) spin.current.rotation.y -= dt * 0.5;
  });

  return (
    <group rotation={[0.55, 0, 0]}>
      <group ref={spin}>
        {/* disc body */}
        <mesh castShadow>
          <cylinderGeometry args={[1.8, 1.8, 0.07, 96]} />
          <meshStandardMaterial color="#161616" roughness={0.45} metalness={0.2} />
        </mesh>
        {/* grooved top face */}
        <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.8, 96]} />
          <meshStandardMaterial map={grooves} roughness={0.4} metalness={0.15} />
        </mesh>
        {/* orange label ring + fox label */}
        <mesh position={[0, 0.038, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.68, 64]} />
          <meshStandardMaterial color={BRAND} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.57, 64]} />
          <meshStandardMaterial map={logo} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 24]} />
          <meshStandardMaterial color="#e9e4de" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      <Html position={[0, -0.15, 2.05]} center distanceFactor={4.2} zIndexRange={[10, 0]}>
        <div className="font-mk flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-[#1d1d1f] shadow-[0_6px_20px_rgba(0,0,0,0.12)] ring-1 ring-black/5 backdrop-blur">
          <span className="bg-ok animate-softpulse h-2 w-2 rounded-full" />
          Friday Rotation · 3 new songs
        </div>
      </Html>
    </group>
  );
}

/* ---------- orbiting covers + streaming songs ---------- */

function Orbit({ reduced }: { reduced: boolean }) {
  const { size } = useThree();
  // Narrow screens: a tighter ring so every cover stays in frame.
  const radius = size.width < 640 ? 2.75 : ORBIT_RADIUS;
  const photos = useTexture(COVER_URLS);
  photos.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  const alpha = useMemo(roundedAlpha, []);
  const maps = useMemo(() => {
    const grads = GRADIENTS.map(gradientCover);
    return photos.flatMap((p, i) => [p, grads[i]]);
  }, [photos]);

  const tiles = useRef<(THREE.Mesh | null)[]>([]);
  const positions = useMemo(
    () => maps.map(() => new THREE.Vector3()),
    [maps],
  );
  const [hovered, setHovered] = useState<number | null>(null);
  const { camera } = useThree();

  // Songs: each one rides from a cover into the record's center.
  const songs = useRef<THREE.InstancedMesh>(null);
  const songState = useMemo(
    () =>
      Array.from({ length: SONGS }, (_, i) => ({
        from: i % 6,
        t: Math.random(),
        speed: 0.18 + Math.random() * 0.14,
        lift: 0.6 + Math.random() * 0.9,
      })),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const ctrl = useMemo(() => new THREE.Vector3(), []);
  const center = useMemo(() => new THREE.Vector3(0, 0.1, 0), []);
  const time = useRef(0);

  useFrame((_, dt) => {
    if (!reduced) time.current += dt;
    const n = maps.length;

    tiles.current.forEach((m, i) => {
      if (!m) return;
      const a = (i / n) * Math.PI * 2 + time.current * 0.12;
      const bob = Math.sin(time.current * 0.8 + i * 1.7) * 0.15;
      const z = Math.sin(a) * radius * 0.55;
      m.position.set(Math.cos(a) * radius, 0.45 - z * 0.42 + bob, z);
      m.lookAt(camera.position);
      const target = hovered === i ? 1.22 : 1;
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, target, 0.15));
      positions[i].copy(m.position);
    });

    if (!songs.current) return;
    songState.forEach((s, i) => {
      if (!reduced) s.t += dt * s.speed;
      if (s.t >= 1) s.t -= 1;
      const p = positions[s.from];
      ctrl.set(p.x * 0.45, p.y + s.lift, p.z * 0.45);
      // quadratic bezier: cover -> control -> record center
      const u = 1 - s.t;
      dummy.position.set(
        u * u * p.x + 2 * u * s.t * ctrl.x + s.t * s.t * center.x,
        u * u * p.y + 2 * u * s.t * ctrl.y + s.t * s.t * center.y,
        u * u * p.z + 2 * u * s.t * ctrl.z + s.t * s.t * center.z,
      );
      const grow = Math.min(s.t * 6, 1) * Math.min((1 - s.t) * 5, 1);
      dummy.scale.setScalar(0.5 + grow * 0.7);
      dummy.updateMatrix();
      songs.current!.setMatrixAt(i, dummy.matrix);
    });
    songs.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {maps.map((map, i) => (
        <mesh
          key={i}
          ref={(m) => {
            tiles.current[i] = m;
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(i);
          }}
          onPointerOut={() => setHovered((h) => (h === i ? null : h))}
        >
          <planeGeometry args={[TILE, TILE]} />
          <meshStandardMaterial
            map={map}
            alphaMap={alpha}
            transparent
            roughness={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <instancedMesh ref={songs} args={[undefined, undefined, SONGS]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial
          color="#ff9a4d"
          emissive={BRAND}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </instancedMesh>
    </>
  );
}

/* ---------- camera + cursor lean ---------- */

function Rig({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const { camera, size, pointer } = useThree();

  useEffect(() => {
    // Pull back on narrow screens so the whole orbit fits.
    const z = size.width < 640 ? 10.5 : 8.6;
    camera.position.set(0, 3, z);
    camera.lookAt(0, 0.55, 0);
  }, [camera, size.width]);

  useFrame(() => {
    if (!group.current) return;
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      pointer.x * 0.35,
      0.05,
    );
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      -pointer.y * 0.08,
      0.05,
    );
  });

  return <group ref={group}>{children}</group>;
}

export default function PlaylistOrbit() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <div
      className="relative h-[340px] w-full sm:h-[520px]"
      role="img"
      aria-label="Playlist covers orbiting a spinning record, with songs flowing from each cover into it"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 36, position: [0, 2.6, 9] }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.9} />
        <hemisphereLight args={["#ffffff", "#f3e6da", 0.6]} />
        <directionalLight position={[3, 6, 5]} intensity={1.4} />
        <pointLight position={[0, 1.2, 0]} color={BRAND} intensity={6} distance={6} />
        <Suspense fallback={null}>
          <Rig>
            <Record reduced={reduced} />
            <Orbit reduced={reduced} />
          </Rig>
        </Suspense>
      </Canvas>
    </div>
  );
}
