"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightIcon } from "@/components/icons";
import { Sheet } from "@/components/sheet";
import { loadQuickShop } from "@/server/actions";
import { pieceHref, type ProductDetail, type ProductSummary } from "@/shared";
import { ProductPurchase } from "./product-purchase";

export function QuickContents({ piece, close }: { piece: ProductDetail; close: () => void }) {
  return (
    <div className="quick-buy">
      <Link href={pieceHref(piece.slug)} className="quick-picture" onClick={close}>
        {/* eslint-disable-next-line @next/next/no-img-element -- catalog artwork */}
        <img src={piece.media.piece} alt={piece.image.alt} />
      </Link>
      <ProductPurchase product={piece} onAdded={close} />
      <Link href={pieceHref(piece.slug)} className="inline-shop" onClick={close}>
        View piece and story <ArrowRightIcon size={18} />
      </Link>
    </div>
  );
}

/** Request variants only when the shopper opens a piece. Keep the dialog outside card styles. */
export function QuickShop({ slug, name }: Pick<ProductSummary, "slug" | "name">) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [piece, setPiece] = useState<ProductDetail | null>();
  const close = () => setOpen(false);

  async function show() {
    setOpen(true);
    setPiece(undefined);
    try {
      const result = await loadQuickShop(slug);
      setPiece(result.ok ? result.data : null);
    } catch {
      setPiece(null);
    }
  }

  return (
    <>
      <button
        type="button"
        className="grid-quick"
        onClick={show}
        aria-label={`Quick shop ${name}`}
        aria-haspopup="dialog"
      >
        <span aria-hidden="true">+</span>
      </button>
      {open &&
        createPortal(
          <Sheet open={open} id={`pick-${id}`} title={name} onClose={close}>
            {piece === undefined ? (
              <p role="status">Loading sizes…</p>
            ) : piece ? (
              <QuickContents piece={piece} close={close} />
            ) : (
              <p role="alert">
                Sizes couldn’t load.{" "}
                <Link className="inline-shop" href={pieceHref(slug)} onClick={close}>
                  View this piece <ArrowRightIcon size={18} />
                </Link>
              </p>
            )}
          </Sheet>,
          document.body,
        )}
    </>
  );
}
