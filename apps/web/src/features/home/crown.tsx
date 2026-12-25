"use client";
import { useEffect, useState, useRef } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { silver } from "./silver";

export function Crown() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const manual = useRef(false);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const ctrl = new AbortController();
    const { signal } = ctrl;
    let renderer: ReturnType<typeof silver> = null;
    let visible = false,
      loading = false,
      frame = 0,
      last = 0,
      spin = 0,
      tilt = 0;
    let hand: { x: number; y: number; spin: number; tilt: number } | null = null;
    const draw = () => {
      renderer?.draw(spin, tilt);
      canvas.setAttribute(
        "aria-valuenow",
        String(Math.round(((((spin * 180) / Math.PI) % 360) + 360) % 360)),
      );
    };
    const tick = (now: number) => {
      frame = 0;
      if (!visible || document.hidden || manual.current || hand || !renderer) return;
      if (now - last >= 1000 / 30) {
        spin += Math.min(now - last, 48) * 0.00036;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (frame) cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    refresh.current = resume;
    function preference() {
      manual.current = motion.matches;
      setPaused(motion.matches);
      resume();
    }
    preference();
    motion.addEventListener("change", preference, { signal });
    document.addEventListener("visibilitychange", resume, { signal });
    async function load() {
      if (loading || !canvas) return;
      loading = true;
      try {
        const response = await fetch("/edition/crown.bin", { signal });
        if (!response.ok) return;
        const buffer = await response.arrayBuffer();
        if (signal.aborted) return;
        renderer = silver(canvas, buffer);
        if (!renderer) return;
        draw();
        setReady(true);
        resume();
      } catch {
        /* Keep the rendered still when the GPU or network is unavailable. */
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible && !renderer) void load();
      resume();
    });
    observer.observe(canvas);
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        renderer = null;
        setReady(false);
      },
      { signal },
    );
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        hand = { x: e.clientX, y: e.clientY, spin, tilt };
      },
      { signal },
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (!hand || !e.isPrimary) return;
        spin = hand.spin + (e.clientX - hand.x) * 0.009;
        tilt = Math.max(-0.65, Math.min(0.45, hand.tilt + (e.clientY - hand.y) * 0.005));
        draw();
      },
      { signal },
    );
    canvas.addEventListener(
      "lostpointercapture",
      () => {
        hand = null;
        resume();
      },
      { signal },
    );
    canvas.addEventListener(
      "keydown",
      (e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        spin =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? Math.PI * 2 - 0.018
              : spin + ((e.key === "ArrowLeft" ? -1 : 1) * Math.PI) / 12;
        draw();
      },
      { signal },
    );
    return () => {
      ctrl.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      renderer?.dispose();
    };
  }, []);
  return (
    <div className="briars" data-ready={ready}>
      <canvas
        width={924}
        height={738}
        ref={ref}
        role={ready ? "slider" : "img"}
        aria-label="Silver crown of thorns"
        aria-valuemin={ready ? 0 : undefined}
        aria-valuemax={ready ? 360 : undefined}
        tabIndex={ready ? 0 : undefined}
      />
      {ready && (
        <button
          type="button"
          onClick={() => {
            manual.current = !paused;
            setPaused(!paused);
            refresh.current();
          }}
          aria-label={paused ? "Play rotation" : "Pause rotation"}
        >
          {paused ? <PlayIcon size={15} /> : <PauseIcon size={15} />} <span>Drag to rotate</span>
        </button>
      )}
    </div>
  );
}
