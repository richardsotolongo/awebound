import { campaignSlugs, editorialImage } from "@/features/product/editorial";
import { JsonLd } from "@/components/json-ld";
import { EMPTY_LIST } from "@/features/catalog/query";
import { ArchiveIntro } from "@/features/home/archive-intro";
import { Campaign } from "@/features/home/campaign";
import { Lineup } from "@/features/home/lineup";
import { LeadPiece } from "@/features/home/lead-piece";
import { Founder } from "@/features/home/founder";
import { siteUrl } from "@/lib/env";
import { SITE, SOCIAL, pageMeta } from "@/lib/site";
import { getEntitlement } from "@/server/archive/entitlements";
import { getArchiveOffer, getArchivePreview } from "@/server/archive/offer";
import { getLatestRelease, getProduct, searchProducts, withFallback } from "@/server/catalog";
import { sessionUserId } from "@/server/session";
import { plateCss } from "@/shared";

export const metadata = pageMeta({ path: "/" });

// Rendered per visit for the signed-in state of My Archive; the catalog is still cached for a
// minute (server/fourthwall.ts).
export const dynamic = "force-dynamic";

/** Who Awebound is, for search engines and AI assistants, with its own profiles as `sameAs`. */
const STORE = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${siteUrl}/#store`,
      name: SITE.name,
      url: siteUrl,
      logo: `${siteUrl}/apple-icon.png`,
      description: SITE.description,
      slogan: SITE.tagline,
      email: SITE.contactEmail,
      sameAs: SOCIAL.map((s) => s.href),
    },
    {
      "@type": "WebSite",
      name: SITE.name,
      url: siteUrl,
      publisher: { "@id": `${siteUrl}/#store` },
    },
  ],
};

// Campaign photos belong to specific designs. A new release works with catalog photos alone.

export default async function Home() {
  const release = await withFallback(getLatestRelease, null);
  const list = release
    ? await withFallback(
        () => searchProducts({ collection: [release.slug], pageSize: 48 }),
        EMPTY_LIST,
      )
    : EMPTY_LIST;
  const pieces = list.items;
  const primary = pieces.find((p) => p.featured) ?? pieces[0];
  const photographed =
    release?.slug === "behold"
      ? campaignSlugs.filter((slug) => pieces.some((p) => p.slug === slug))
      : [];
  const selection = photographed.length ? photographed : primary ? [primary.slug] : [];
  const [products, offer, preview, userId] = await Promise.all([
    Promise.all(selection.map((slug) => withFallback(() => getProduct(slug), null))),
    getArchiveOffer(),
    getArchivePreview(),
    sessionUserId(),
  ]);
  const slides = products
    .filter((p) => p !== null)
    .map((product) => ({
      product,
      photo: editorialImage(product),
    }));
  const piece = slides[0]?.product;
  // The card previewed beside My Archive: a published one, or the lead piece's public fields
  // (name, reference, what its art shows) until a design is published.
  const card =
    preview ??
    (piece
      ? {
          designKey: "",
          slug: piece.slug,
          name: piece.name,
          scriptureReference: piece.scripture.reference,
          publicPreview: piece.story.art,
          wallpapers: [],
        }
      : null);
  const previewPiece =
    pieces.find((p) => p.slug === card?.slug) ??
    (card ? await withFallback(() => getProduct(card.slug), null) : null);
  const previewPlate = previewPiece?.plate;
  // A member who owns the previewed design reads that it is open, not that it opens with a purchase.
  const ownsPreview =
    userId && card?.designKey
      ? Boolean(await withFallback(() => getEntitlement(userId, card.designKey), null))
      : false;

  return (
    <>
      <Campaign release={release} slides={slides} />
      {release && pieces.length > 0 ? <Lineup pieces={pieces} release={release} /> : null}
      {pieces.length > 0 ? <LeadPiece pieces={pieces} /> : null}
      <Founder />
      <ArchiveIntro
        offer={offer}
        preview={card}
        plate={previewPlate ? plateCss(previewPlate) : null}
        signedIn={Boolean(userId)}
        owned={ownsPreview}
        garment={previewPiece?.media.piece ?? null}
        saved={pieces
          .slice(0, 3)
          .map((s) => ({ slug: s.slug, plate: plateCss(s.plate), garment: s.media.piece }))}
      />

      <JsonLd data={STORE} />
    </>
  );
}
