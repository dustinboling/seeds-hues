/**
 * Crop A–Z derivation: the ONE per-mode key set the bar letters, group
 * headings, and group membership all render from (bar/group integrity is
 * structural — a live letter guarantees a section and vice versa, in both
 * modes). Pure functions over the index payload; the page, the server
 * floor (+data), and the tests share them.
 *
 * Modes: Common sorts by commonName (today's flat localeCompare order,
 * grouped — concatenation reproduces the flat list exactly). Latin sorts
 * every crop by its Latin name when recorded, else its common name, split
 * into genus + remainder (the hybrid "×" ignored) + common-name tie-break,
 * case-insensitively. Fallback crops interleave by string inside their
 * common-initial sections — never sectioned off, never given a Latin line.
 */
import type { ApiCrop } from "../../data/types";
import { plural, proseCommonName } from "../../lib/format";

export type CropSortMode = "common" | "latin";

/**
 * The mode a query string renders: exactly `?sort=latin` selects Latin;
 * absence or any other value (incl. casing) renders Common. Forgiving by
 * ruling — there is no `?sort=common`.
 */
export function parseCropSortMode(search: string): CropSortMode {
  return new URLSearchParams(search).get("sort") === "latin" ? "latin" : "common";
}

/** The canonical shareable URL for a mode (Common carries no param). */
export function cropSortHref(mode: CropSortMode): string {
  return mode === "latin" ? "/crop?sort=latin" : "/crop";
}

/**
 * The recorded Latin name, trimmed — null when unrecorded or blank. A
 * Latin name is never invented: blank reads as unrecorded, the same as
 * the six null crops.
 */
export function recordedLatinName(crop: Pick<ApiCrop, "latinName">): string | null {
  const latin = crop.latinName?.trim();
  return latin ? latin : null;
}

/** How many crops have no Latin name recorded (the note's {n}, derived). */
export function latinFallbackCount(crops: ApiCrop[]): number {
  return crops.filter((crop) => recordedLatinName(crop) === null).length;
}

/** The genus: the recorded Latin name's first whitespace-delimited word. */
export function latinGenus(crop: ApiCrop): string | null {
  const latin = recordedLatinName(crop);
  if (!latin) return null;
  const [genus] = latin.split(/\s+/);
  return genus && genus.length > 0 ? genus : null;
}

/**
 * A crop's A–Z letter in a mode: the genus initial for Latin-named crops
 * in Latin mode, else the common-name initial. Uppercase; the data's
 * initials are A–Z in both modes (verified over the live 124).
 */
export function cropLetter(crop: ApiCrop, mode: CropSortMode): string {
  if (mode === "latin") {
    const genus = latinGenus(crop);
    if (genus) return genus[0]!.toUpperCase();
  }
  return crop.commonName.trim()[0]!.toUpperCase();
}

/** Latin sort pieces, lowercased: genus, ×-free remainder, common name. */
function latinPieces(crop: ApiCrop): [string, string, string] {
  const key = recordedLatinName(crop) ?? crop.commonName.trim();
  const [first, ...rest] = key.split(/\s+/);
  const remainder = rest
    .join(" ")
    .replace(/×/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [(first ?? "").toLowerCase(), remainder.toLowerCase(), crop.commonName.trim().toLowerCase()];
}

function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Latin order: genus, then the remainder with the hybrid "×" ignored
 * ("Viola × wittrockiana" sorts as Viola, then wittrockiana), then the
 * common name — all case-insensitive. Fallbacks sort by their whole
 * common-name string in the same comparison.
 */
export function compareCropsLatin(a: ApiCrop, b: ApiCrop): number {
  const [genusA, restA, commonA] = latinPieces(a);
  const [genusB, restB, commonB] = latinPieces(b);
  return compareStrings(genusA, genusB) || compareStrings(restA, restB) || compareStrings(commonA, commonB);
}

/** Common order: today's flat order, unchanged (localeCompare). */
export function compareCropsCommon(a: ApiCrop, b: ApiCrop): number {
  return a.commonName.localeCompare(b.commonName);
}

export interface CropLetterGroup {
  letter: string;
  crops: ApiCrop[];
}

/**
 * One group per non-empty letter, in the mode's A–Z order, each group's
 * crops in the mode's sort. Concatenation reproduces the mode's global
 * sort (group boundaries are contiguous runs of it).
 */
export function groupCropsByLetter(crops: ApiCrop[], mode: CropSortMode): CropLetterGroup[] {
  const sorted = [...crops].sort(mode === "latin" ? compareCropsLatin : compareCropsCommon);
  const groups: CropLetterGroup[] = [];
  for (const crop of sorted) {
    const letter = cropLetter(crop, mode);
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) {
      last.crops.push(crop);
    } else {
      groups.push({ letter, crops: [crop] });
    }
  }
  return groups;
}

/**
 * The bar's live letters in a mode — derived from the group set itself,
 * so the bar and the sections can never disagree.
 */
export function liveBarLetters(crops: ApiCrop[], mode: CropSortMode): Set<string> {
  return new Set(groupCropsByLetter(crops, mode).map((group) => group.letter));
}

/**
 * The exact card heading text in a mode (shared by the card and the
 * ItemList, which names what the heading shows): the Latin name in Latin
 * mode, else the prose common name.
 */
export function cropCardHeading(crop: ApiCrop, mode: CropSortMode): string {
  if (mode === "latin") {
    const latin = recordedLatinName(crop);
    if (latin) return latin;
  }
  return proseCommonName(crop.commonName);
}

/** The count line's exact text per mode (the mode-switch announcement). */
export function cropIndexCountText(total: number, mode: CropSortMode): string {
  return `${plural(total, "crop")} in the directory, alphabetical by ${mode === "latin" ? "Latin" : "common"} name.`;
}

/**
 * The Latin-mode note's exact text for a derived fallback count —
 * grammatical in the singular, the ruled plural otherwise.
 */
export function latinNoteText(fallbackCount: number): string {
  return fallbackCount === 1
    ? "1 crop has no Latin name recorded — it is filed by its common name."
    : `${fallbackCount} crops have no Latin name recorded — they are filed by their common name.`;
}
