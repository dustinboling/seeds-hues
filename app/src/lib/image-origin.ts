/**
 * The image bucket's address and its transformation URL, without lib/images'
 * key manifest (about 51 KB of script, 11 KB sent). Use this for art whose
 * bucket key is written in the code, above all in anything the layout loads:
 * one lib/images import there puts the manifest on every page. Stored paths
 * from the catalog still go through lib/images, which knows their keys.
 */

/** Public origin of the image bucket (our own zone; read-only public serving). */
export const IMAGE_ORIGIN = "https://images.seeds.hues.flowers";

/** A sized copy of one bucket object, never enlarged; quality 80 and JPEG, as in lib/images. */
export function sizedKey(key: string, width: number, format: "jpeg" | "webp" = "jpeg"): string {
  return `${IMAGE_ORIGIN}/cdn-cgi/image/width=${width},quality=80,format=${format},fit=scale-down/${key}`;
}

/** srcset candidates "<url> <w>w, …" for one bucket object. */
export function sizedKeySrcSet(key: string, widths: readonly number[]): string {
  return widths.map((width) => `${sizedKey(key, width)} ${width}w`).join(", ");
}
