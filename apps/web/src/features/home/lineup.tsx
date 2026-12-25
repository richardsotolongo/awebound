"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRightIcon } from "@/components/icons";
import { shopCanonical } from "@/features/catalog/query";
import { ReleaseCard } from "@/features/release/release-card";
import type { ProductSummary, Release } from "@/shared";

/** Give each cut a place in the first row, then fill it in release order. */
function featured(pieces: ProductSummary[]) {
  const picks = new Map<string, ProductSummary>();
  for (const name of ["still-the-storm", "thorns-to-lilies", "torn-veil", "lambs-mark"]) {
    const item = pieces.find((p) => p.slug === name);
    if (item) picks.set(name, item);
  }
  for (const p of pieces) {
    if (!picks.has(p.category.slug)) picks.set(p.category.slug, p);
  }
  return Array.from(new Set([...picks.values(), ...pieces])).slice(0, 4);
}

export function Lineup({ pieces, release }: { pieces: ProductSummary[]; release: Release }) {
  const [category, setCategory] = useState("");
  const categories = Array.from(new Map(pieces.map((p) => [p.category.slug, p.category.name])));
  const shown = category ? pieces.filter((p) => p.category.slug === category) : featured(pieces);
  return (
    <section id="pieces" className="lineup" data-theme="light" aria-labelledby="lineup-title">
      <div className="aw-container">
        <header className="lineup-head">
          <h2 id="lineup-title" className="aw-h2">
            The collection
          </h2>
          <div className="lineup-cuts" role="group" aria-label="Show pieces">
            <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>
              Featured
            </button>
            {categories.map(([slug, name]) => (
              <button
                key={slug}
                type="button"
                aria-pressed={category === slug}
                onClick={() => setCategory(slug)}
              >
                {name}
              </button>
            ))}
          </div>
          <Link href={shopCanonical(release.slug)} className="inline-shop">
            View all <ArrowUpRightIcon size={18} />
          </Link>
        </header>
        <ul className="lineup-grid" aria-live="polite" aria-label={`${release.name} pieces`}>
          {shown.map((p) => (
            <li key={p.slug}>
              <ReleaseCard product={p} tile />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
