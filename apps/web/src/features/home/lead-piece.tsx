"use client";

import { ScriptureQuote } from "@awebound/brand";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { useSwipe } from "@/lib/use-swipe";
import { pieceHref, type ProductSummary } from "@/shared";

/** Each plate turns like a printed card. Its reverse shows the whole garment. */
export function LeadPiece({ pieces }: { pieces: ProductSummary[] }) {
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const step = useCallback(
    (dir: number) => {
      setIndex((i) => (i + dir + pieces.length) % pieces.length);
      setBack(false);
    },
    [pieces.length],
  );
  useSwipe(ref, step);
  const piece = pieces[index]!;
  return (
    <section id="inside" className="lead" ref={ref} aria-labelledby="lead-title">
      <div className="aw-container lead-in">
        <button
          type="button"
          className="print-card"
          key={piece.slug}
          aria-label={back ? "Show artwork" : "Show whole garment"}
          aria-pressed={back}
          onClick={() => setBack(!back)}
        >
          <span className="print-sides">
            {/* eslint-disable-next-line @next/next/no-img-element -- catalog close-up */}
            <img src={piece.media.detail} alt={`Detail of ${piece.name}`} loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element -- catalog cutout */}
            <img src={piece.media.piece} alt={piece.image.alt} loading="lazy" />
          </span>
          <span className="print-toggle">{back ? "Flip to artwork" : "Flip to garment"}</span>
        </button>
        <div className="lead-words">
          <h2 id="lead-title" className="aw-h2">
            Behind the print
          </h2>

          <div aria-live="polite">
            <ScriptureQuote {...piece.scripture} size="lg" />
            <Link href={pieceHref(piece.slug)} className="inline-shop">
              {piece.name} <ArrowRightIcon size={19} />
            </Link>
          </div>
          {pieces.length > 1 && (
            <div className="print-nav">
              <button type="button" aria-label="Previous print" onClick={() => step(-1)}>
                <ArrowLeftIcon size={18} />
              </button>
              <span>
                {index + 1} / {pieces.length}
              </span>
              <button type="button" aria-label="Next print" onClick={() => step(1)}>
                <ArrowRightIcon size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
