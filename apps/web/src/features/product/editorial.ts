import type { ProductSummary } from "@/shared";

export const campaignSlugs = ["still-the-storm", "thorns-to-lilies", "torn-veil"];

export function editorialImage({ collection, slug }: ProductSummary) {
  return collection.slug === "behold" && campaignSlugs.includes(slug)
    ? `/edition/${slug}.webp`
    : null;
}
