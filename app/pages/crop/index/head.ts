import type { CropSortMode } from "../../../src/components/crop/cropIndexSort";
import { pageHead, type HeadTags } from "../../../src/seo/meta";

const CROP_INDEX_TITLE = "Flower seed crops";
const CROP_INDEX_DESCRIPTION = "Every crop in the directory with how many varieties are cataloged.";

export const cropHead = pageHead({
  title: CROP_INDEX_TITLE,
  description: CROP_INDEX_DESCRIPTION,
  path: "/crop",
});

/**
 * The /crop head tags per view. Latin and every finder filter are filtered views of the canonical
 * page (the house pattern for filtered views, cf. seller shops): same
 * title and description, canonical still /crop, robots noindex. Common
 * keeps its existing indexing exactly.
 */
export function cropIndexHead(sort: CropSortMode, filtered = false): HeadTags {
  if (sort === "common" && !filtered) return cropHead;
  return pageHead({
    title: CROP_INDEX_TITLE,
    description: CROP_INDEX_DESCRIPTION,
    path: "/crop",
    noindex: true,
  });
}
