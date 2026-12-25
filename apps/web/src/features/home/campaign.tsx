"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  PauseIcon,
  PlayIcon,
} from "@/components/icons";
import { Sheet } from "@/components/sheet";
import { priceLabel, shopCanonical } from "@/features/catalog/query";
import { QuickContents } from "@/features/product/quick-shop";
import { useSwipe } from "@/lib/use-swipe";
import type { ProductDetail, Release } from "@/shared";

interface Look {
  product: ProductDetail;
  photo: string | null;
}

const number = (value: number) => String(value).padStart(2, "0");

export function Campaign({
  release,
  slides,
}: {
  release: Pick<Release, "name" | "slug"> | null;
  slides: Look[];
}) {
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [reading, setReading] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const look = slides[index];
  const piece = look?.product;
  const count = slides.length;
  const change = useCallback(
    (step: number) => {
      if (count < 2 || open) return;
      setPaused(true);
      setIndex((i) => (i + count + step) % count);
    },
    [count, open],
  );
  useSwipe(ref, change);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => setReduced(motion.matches);
    preference();
    motion.addEventListener("change", preference);
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = (entry?.intersectionRatio ?? 0) >= 0.45;
        update();
      },
      { threshold: [0, 0.45] },
    );
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", preference);
    };
  }, []);

  const playing = count > 1 && visible && !reduced && !paused && !reading && !open;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), 11000);
    return () => clearTimeout(timer);
  }, [count, playing, index]);

  // Pointer and scroll offsets are composited on separate depth planes. The loop
  // stops as soon as the pointer settles. React doesn't rerender on animation frames.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || open) return;
    let frame = 0,
      dx = 0,
      dy = 0,
      x = 0,
      y = 0;
    function draw() {
      x += (dx - x) * 0.09;
      y += (dy - y) * 0.09;
      el!.style.setProperty("--drift", x.toFixed(2) + "px");
      el!.style.setProperty("--lift", y.toFixed(2) + "px");
      frame = Math.abs(dx - x) + Math.abs(dy - y) > 0.12 ? requestAnimationFrame(draw) : 0;
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      dx = ((e.clientX - r.left) / r.width - 0.5) * 22;
      dy = ((e.clientY - r.top) / r.height - 0.5) * 11;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const reset = () => {
      dx = 0;
      dy = 0;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", reset);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      el.style.removeProperty("--drift");
      el.style.removeProperty("--lift");
    };
  }, [reduced, open]);

  return (
    <>
      <section
        className="campaign"
        data-playing={playing}
        data-studio={!look?.photo}
        ref={ref}
        aria-labelledby="campaign-title"
        onFocus={(e) => {
          if (e.target.matches(":focus-visible:not(.campaign-play)")) setPaused(true);
        }}
      >
        <div className="street" aria-hidden="true">
          <div className="city" />
        </div>
        <div className="poster-type" aria-hidden="true" />
        <div className="campaign-models" aria-hidden="true">
          {slides.map(({ photo, product }, i) => {
            const scene = photo && !failed.includes(photo) ? photo : null;
            return (
              <div
                key={product.slug}
                className="campaign-frame"
                data-active={index === i}
                data-studio={!scene}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local editorial cutout */}
                <img
                  src={scene ?? product.media.piece}
                  alt=""
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                  onError={() => {
                    if (scene) setFailed((items) => [...items, scene]);
                  }}
                />
              </div>
            );
          })}
        </div>
        <div key={index} className="ink-pass" aria-hidden="true" />
        <div
          className="campaign-copy"
          onPointerEnter={(e) => setReading(e.pointerType === "mouse")}
          onPointerLeave={() => setReading(false)}
        >
          <div className="campaign-series">
            {release?.name ?? "Awebound"}
            {piece && (
              <>
                <span />
                {piece.scripture.reference}
              </>
            )}
          </div>
          <h1 id="campaign-title" key={piece?.slug} data-long={(piece?.name.length ?? 0) > 18}>
            {piece?.name ?? "Christian apparel"}
          </h1>
          <Link href={shopCanonical(release?.slug)} className="campaign-cta">
            {release ? "Shop the drop" : "Shop all"} <ArrowUpRightIcon size={20} />
          </Link>
        </div>
        {piece && (
          <button
            type="button"
            className="campaign-shop"
            aria-haspopup="dialog"
            aria-label={`Quick shop ${piece.name}`}
            onPointerEnter={(e) => setReading(e.pointerType === "mouse")}
            onPointerLeave={() => setReading(false)}
            onClick={() => {
              setPaused(true);
              setOpen(true);
            }}
          >
            <span aria-hidden="true" className="campaign-plus" />
            <span className="tag-copy">
              {piece.category.cut}
              <strong>{priceLabel(piece)}</strong>
            </span>
          </button>
        )}
        {count > 1 && (
          <div className="campaign-controls" role="group" aria-label="Campaign photos">
            <div className="filmstrip">
              {slides.map(({ product, photo }, i) => (
                <button
                  type="button"
                  key={product.slug}
                  aria-label={`Show ${product.name}`}
                  aria-pressed={index === i}
                  onClick={() => change(i - index)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- same file as main campaign */}
                  <img
                    alt=""
                    src={photo && !failed.includes(photo) ? photo : product.media.piece}
                  />
                </button>
              ))}
            </div>
            <div className="filmstrip-controls">
              <button type="button" aria-label="Previous piece" onClick={() => change(-1)}>
                <ArrowLeftIcon size={22} />
              </button>
              <span aria-live={playing ? "off" : "polite"}>
                {number(index + 1)} <i>/</i> {number(count)}
              </span>
              <button type="button" aria-label="Next piece" onClick={() => change(1)}>
                <ArrowRightIcon size={22} />
              </button>
              {!reduced && (
                <button
                  type="button"
                  className="campaign-play"
                  aria-label={paused ? "Play" : "Pause"}
                  onClick={() => setPaused(!paused)}
                >
                  {paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
      {piece && (
        <Sheet id="look" title={piece.name} open={open} onClose={() => setOpen(false)}>
          {open && <QuickContents piece={piece} close={() => setOpen(false)} />}
        </Sheet>
      )}
    </>
  );
}
