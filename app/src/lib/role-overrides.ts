/**
 * Crops the directory shows under Texture, a role the backend does not
 * have yet (its plants.role_primary vocabulary is the original six). The
 * API row keeps arriving with its stored role; this table re-files the
 * crop at the one place crop rows are parsed (data/api.ts parseCrop), so
 * the homepage tiles, the role pages, the crop finder and every count
 * agree. The stored role steps back to the "also" slot when that slot is
 * empty, so no information is dropped.
 *
 * Each move and its reason came from checking how 16 growers and florists
 * sort these plants (Dec 30, 2026). When the backend learns the role, delete this
 * file and its one call.
 */
import type { ApiRoleSlug } from "../data/types";

export const TEXTURE_CROPS: ReadonlySet<string> = new Set([
  "amaranth",
  "chinese-lantern",
  "craspedia",
  "cress",
  "eryngium",
  "globe-thistle",
  "honesty",
  "ornamental-squash",
  "tomato",
]);

export function withRoleOverride<T extends { slug: string; rolePrimary: ApiRoleSlug | null; roleSecondary: ApiRoleSlug | null }>(crop: T): T {
  if (crop.rolePrimary === null || !TEXTURE_CROPS.has(crop.slug)) return crop;
  // Amaranth's trailing kinds are the directory's one true spiller.
  const roleSecondary = crop.slug === "amaranth" ? "airy-trailing" : (crop.roleSecondary ?? crop.rolePrimary);
  return { ...crop, rolePrimary: "texture", roleSecondary };
}
