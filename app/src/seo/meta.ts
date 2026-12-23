/**
 * Page metadata builders — ported from v2/lib/seo/metadata.ts (same titles,
 * same descriptions, same canonical/OG/Twitter composition; the Next
 * Metadata type replaced by this tree's plain HeadTags). Only the builders
 * Slice 2 templates need are ported; slug-template builders arrive with
 * their slices.
 */
import { imageUrl } from "../lib/images";
import { formatFriendlyDate, proseCommonName, shortCommonName } from "../lib/format";
import { ZERO_SELLER_TITLE } from "../lib/zero-seller";
import { SITE_NAME, SITE_URL } from "../site";

export function clip(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).trim()}…`;
}

export interface OgImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  /** MIME type of the served file (pinned by the builder that produced the URL). */
  type?: string;
}

/** Generated OG card (`/og/{kind}/{slug}`, 1200×630 PNG). */
export function ogImage(kind: "variety" | "seller" | "crop" | "site", slug: string, alt: string): OgImage {
  return { url: `${SITE_URL}/og/${kind}/${slug}`, width: 1200, height: 630, alt, type: "image/png" };
}

/**
 * Own-work variety or crop illustration as the share image: the stored media
 * path rendered as a 1120-wide scale-down transformation from our own image
 * CDN. The transformation format is pinned to JPEG, so the type is fixed;
 * an SVG path bypasses transformations and keeps its own type. 1120×2240 is
 * the illustration standard.
 */
export function mediaOgImage(path: string, alt: string): OgImage {
  const url = imageUrl(path, { width: 1120 });
  return { url, width: 1120, height: 2240, alt, type: url.includes("/cdn-cgi/image/") ? "image/jpeg" : "image/svg+xml" };
}

/**
 * Plain head tags for one page (rendered by the route's +Head). og:url (the
 * page's canonical) and og:image (the share image) stay separate fields —
 * v2's openGraph.url vs images[0].url — so the two can never collapse.
 */
export interface HeadTags {
  /** Full document title, template already applied. */
  title: string;
  description: string;
  canonical: string;
  robots: string;
  og: {
    /** The page's canonical URL (og:url). */
    url: string;
    /** The share image URL (og:image) — never the canonical. */
    image: string;
    width: number;
    height: number;
    alt: string;
    /** MIME type of the served file (pinned by the builder that produced the URL). */
    type?: string;
    title: string;
    description: string;
  };
  twitter: { card: "summary_large_image"; title: string; description: string; image: string };
}

export function pageHead(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  follow?: boolean;
  og?: OgImage;
  absoluteTitle?: boolean;
}): HeadTags {
  const image = opts.og ?? ogImage("site", "default", SITE_NAME);
  const canonical = opts.path === "/" ? SITE_URL : `${SITE_URL}${opts.path}`;
  const title = opts.absoluteTitle ? opts.title : `${opts.title} | ${SITE_NAME}`;
  const robots = opts.noindex ? `noindex, ${opts.follow ?? true ? "follow" : "nofollow"}` : "index, follow";
  return {
    title,
    description: opts.description,
    canonical,
    robots,
    og: {
      url: canonical,
      image: image.url,
      width: image.width,
      height: image.height,
      alt: image.alt,
      ...(image.type ? { type: image.type } : {}),
      title: opts.title,
      description: opts.description,
    },
    twitter: { card: "summary_large_image", title: opts.title, description: opts.description, image: image.url },
  };
}

const sellerCount = (n: number) => (n === 0 ? ZERO_SELLER_TITLE : `${n} Seller${n === 1 ? "" : "s"}`);

/** "Where to buy" intent, written from facts: variety, crop, and the number of sellers listing it. */
export function varietyTitle(v: {
  varietyName: string;
  plant: { commonName: string };
  listings: { seller: { slug: string } }[];
}): string {
  const n = new Set(v.listings.map((l) => l.seller.slug)).size;
  return `${v.varietyName} ${shortCommonName(v.plant.commonName)} Seeds — Where to Buy (${sellerCount(n)})`;
}

const DESCRIPTION_MAX = 160;

/** Exact Wren clause (48 chars): the only optional element of Templates A and B. Never clipped. */
const DIRECTORY_CLAUSE = "Sellers list packet sizes in The Flower Seed Directory.";

/** Exact Wren clause (61 chars): renders immediately after the head in Template C. */
const HONESTY_CLAUSE = "No US sellers currently list this variety. Join the waitlist.";

/** Template B closing when a packet range rendered. */
const EACH_LISTING_CLOSING = "Each listing links out to buy.";

/**
 * Abbreviations whose trailing period never ends a sentence (lowercased, no
 * period). Real catalog prose hits "Co." — a naive first-period split would
 * emit the dangling fragment "Offered by Hudson Valley Seed Co." When in
 * doubt this list merges (a merged candidate fails the fit check and the
 * variety falls back to Template B/C), which is always safe: fragments are
 * the defect, fallbacks are always valid.
 */
const SENTENCE_ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "st", "ave", "blvd", "rd",
  "co", "inc", "ltd", "corp", "llc", "jr", "sr", "vs", "no", "nos",
  "fig", "p", "pp", "vol", "dept", "est", "approx",
  "ft", "in", "oz", "lb", "lbs", "yd", "gal", "qt", "pt", "tbsp", "tsp", "fl",
]);

const CLOSING_MARKS = new Set(['"', "'", "”", "’", ")", "]"]);

/**
 * The first sentence of prose, whole, or null when there is no prose. A
 * terminator ends the sentence only when it is not a decimal point, not an
 * abbreviation period, and is followed by a space or the end of the string.
 * Prose with no terminator at all is one sentence (terminated).
 */
function firstSentence(prose: string): string | null {
  const t = prose.replace(/\s+/g, " ").trim();
  if (!t) return null;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]!;
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    if (ch === "." && i > 0 && i + 1 < t.length && /\d/.test(t[i - 1]!) && /\d/.test(t[i + 1]!)) continue;
    if (ch === ".") {
      const word = /([A-Za-z]+)$/.exec(t.slice(0, i))?.[1]?.toLowerCase();
      if (word && SENTENCE_ABBREVIATIONS.has(word)) continue;
    }
    let j = i + 1;
    while (j < t.length && (t[j] === "." || t[j] === "!" || t[j] === "?")) j++;
    while (j < t.length && CLOSING_MARKS.has(t[j]!)) j++;
    if (j < t.length && t[j] !== " ") continue;
    return t.slice(0, j);
  }
  return `${t}.`;
}

/**
 * Variety meta/OG/Twitter description: composed from Wren's templates, never
 * from the answer — no seller roster, no seller names. One string feeds all
 * three description fields via pageHead. ≤160 chars by construction: every
 * optional element is admitted only if it fits whole; clip() stays purely
 * as a safety net.
 *
 * Template A (sellers ≥ 1, first prose sentence fits whole): head + prose +
 * directory clause (the clause only if it also fits whole). Template B
 * (sellers ≥ 1, prose absent or unusable): head + seller-count clause +
 * packet range when computable from actual listings (else omitted) +
 * closing. Template C (zero sellers): head + honesty/waitlist clause + prose
 * when it fits.
 */
export function varietyDescription(v: {
  varietyName: string;
  plant: { commonName: string; latinName: string | null };
  description: string | null;
  listings: { seller: { slug: string }; packetSizes: { seedCount: number | null }[] }[];
}): string {
  const crop = shortCommonName(v.plant.commonName);
  // Index access, not `.at(-1)`: Array.prototype.at is missing in Safari 13.
  const lastWord = (s: string) => {
    const words = s.trim().split(/\s+/);
    return words[words.length - 1] ?? "";
  };
  // The crop word is added only when the variety name does not already end with it
  // (case-insensitive check on the final word): "Cinnamon Basil" + Basil → "Cinnamon Basil seeds".
  const head = `${v.varietyName}${lastWord(v.varietyName).toLowerCase() === lastWord(crop).toLowerCase() ? "" : ` ${crop}`} seeds`;
  const headBlock = `${head}${v.plant.latinName ? ` (${v.plant.latinName})` : ""}.`;

  const sellers = new Set(v.listings.map((l) => l.seller.slug)).size;
  const prose = v.description ? firstSentence(v.description) : null;
  const joined = (...parts: string[]) => parts.join(" ");

  if (sellers === 0) {
    // Template C: the clause renders immediately after the head; prose follows
    // in the remaining space, sentence-or-nothing.
    const base = joined(headBlock, HONESTY_CLAUSE);
    if (prose && joined(base, prose).length <= DESCRIPTION_MAX) return clip(joined(base, prose));
    return clip(base);
  }
  if (prose && joined(headBlock, prose).length <= DESCRIPTION_MAX) {
    // Template A: prose is never shortened for the clause; the clause is the only optional element.
    const base = joined(headBlock, prose);
    if (joined(base, DIRECTORY_CLAUSE).length <= DESCRIPTION_MAX) return clip(joined(base, DIRECTORY_CLAUSE));
    return clip(base);
  }
  // Template B: the count clause is the only form in which a count appears (singular agreement).
  const count = `Listed by ${sellers} US seller${sellers === 1 ? "" : "s"} in The Flower Seed Directory.`;
  const base = joined(headBlock, count);
  const seedCounts = v.listings.flatMap((l) => l.packetSizes.map((p) => p.seedCount).filter((n): n is number => n !== null));
  if (seedCounts.length > 0) {
    const min = Math.min(...seedCounts);
    const max = Math.max(...seedCounts);
    const range = min === max ? `Packets of ${min} seeds.` : `Packets from ${min} to ${max} seeds.`;
    // The range renders only with its closing (the closing form is fixed by the range's presence).
    if (joined(base, range, EACH_LISTING_CLOSING).length <= DESCRIPTION_MAX) return clip(joined(base, range, EACH_LISTING_CLOSING));
  }
  if (joined(base, DIRECTORY_CLAUSE).length <= DESCRIPTION_MAX) return clip(joined(base, DIRECTORY_CLAUSE));
  return clip(base);
}

export function sellerTitle(s: { name: string }): string {
  return `${s.name} — Flower Seed Seller`;
}

/**
 * Seller meta/OG/Twitter description (Bea §3.3 + the m-5 port item): the
 * head sentence plus the description's first sentence whole when it fits
 * — composed to a complete sentence, never the mid-word clip. Both
 * branches end at a sentence boundary by construction (clip() is never
 * called: the m-5 clip is structurally impossible).
 */
export function sellerDescription(s: {
  name: string;
  location: string | null;
  varietyCount: number;
  description: string | null;
}): string {
  const where = s.location ? ` in ${s.location}` : "";
  const head = `${s.name}${where}: ${s.varietyCount} flower seed ${s.varietyCount === 1 ? "variety" : "varieties"} listed, each with its stock state and the date it was last checked.`;
  const prose = s.description ? firstSentence(s.description) : null;
  if (prose && `${head} ${prose}`.length <= DESCRIPTION_MAX) return `${head} ${prose}`;
  return head;
}

/**
 * Crop meta/OG/Twitter description (v2's crop generateMetadata, verbatim):
 * counts with the Latin name and the trustworthy last-updated date where
 * the data carries one. Always ends at a sentence boundary.
 */
export function cropDescription(c: {
  varietyCount: number;
  commonName: string;
  latinName: string | null;
  varietiesWithSellers: number;
  lastUpdated: string | null;
}): string {
  const lastUpdatedFriendly = formatFriendlyDate(c.lastUpdated);
  return `${c.varietyCount === 1 ? "1 variety" : `${c.varietyCount} varieties`} of ${proseCommonName(c.commonName)}${c.latinName ? ` (${c.latinName})` : ""} cataloged; ${c.varietiesWithSellers} sold by sellers in the directory.${lastUpdatedFriendly ? ` Last updated ${lastUpdatedFriendly}.` : ""}`;
}

export function seriesTitle(s: { name: string; cropCommonName: string; varietyCount: number; varietiesWithSellers: number }): string {
  const crop = shortCommonName(s.cropCommonName);
  return `${s.name} ${crop} Series — ${s.varietyCount === 1 ? "1 Variety" : `${s.varietyCount} Varieties`}, ${s.varietiesWithSellers} With Sellers`;
}

export function seriesDescription(s: {
  name: string;
  cropCommonName: string;
  latinName: string | null;
  varietyCount: number;
  varietiesWithSellers: number;
}): string {
  return `The ${s.name} series of ${proseCommonName(s.cropCommonName)}${s.latinName ? ` (${s.latinName})` : ""}: ${s.varietyCount === 1 ? "1 variety" : `${s.varietyCount} varieties`} cataloged, ${s.varietiesWithSellers} sold by sellers in the directory.`;
}

/** /state/{slug}: an absolute title (no site-name template suffix). */
export function stateTitle(st: { code: string; name: string; slug: string; sellerCount: number }): string {
  return `Seed sellers in ${st.name} — The Flower Seed Directory`;
}

export function stateDescription(st: { code: string; name: string; slug: string; sellerCount: number }): string {
  const n = st.sellerCount;
  return clip(
    `${n} ${n === 1 ? "farm or seed company" : "farms and seed companies"} in ${st.name} ${n === 1 ? "lists" : "list"} flower seed with The Flower Seed Directory, with the varieties they carry and when each listing was last checked.`,
  );
}
