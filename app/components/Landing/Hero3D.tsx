"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Client wrapper for the 3D hero. three.js only loads in the browser
 * (ssr: false), after the rest of the page, so it never blocks first paint.
 * If WebGL isn't available, `fallback` (the 2D hero shot) renders instead.
 */
const Placeholder = () => <div className="h-[460px] w-full sm:h-[560px]" />;

const CoverMerge = dynamic(() => import("./CoverMerge"), {
  ssr: false,
  loading: Placeholder,
});

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Hero3D({ fallback }: { fallback: ReactNode }) {
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => setWebgl(hasWebGL()), []);

  if (webgl === null) return <Placeholder />;
  if (!webgl) return <>{fallback}</>;
  return <CoverMerge />;
}
