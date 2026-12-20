/**
 * The sewn "No illustration available" label: a small cream tag with a
 * dashed gold-thread stitch inset, in the site's stitched-leather brand
 * language (the tab bar's stitch, the stitched card edges), seated across
 * the lower third of a seed-form placeholder plate. Rendered ONLY by the
 * seed-form tier of VarietyCardImage and VarietyMediaFigure — the same
 * condition that chooses the placeholder — so it vanishes the moment a
 * variety has its own plate. Code overlay, never baked into the plate
 * art, so it stays crisp at every size.
 *
 * The label is real text, not aria-hidden: the shop context pins "no
 * aria-hidden in the card image" (Ada's ruling, seed-form-placeholder
 * tests), and a screen reader meeting the words meets the same fact the
 * eye does. Each surface's primary channel is unchanged — the browse
 * card link's aria-label, the shop image's informative alt, and the
 * variety figure's "Crop plate — in seed" caption.
 */
export function NoIllustrationTag({ size }: { size: "card" | "hero" }) {
  return <span className={`no-illus-tag no-illus-tag-${size}`}>No illustration available</span>;
}
