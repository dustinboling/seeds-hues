import { useData } from "vike-react/useData";
import { CropIndex } from "../../../src/components/crop/CropIndex";
import type { Data } from "./+data";

/**
 * /crop — the crop index, prerendered (Common mode) with live counts, and
 * server-rendered per query on demand (`?sort=latin`, the finder filters). Structure, JSON-LD,
 * and copy ported from v2/app/crop/page.tsx + the CropBrowse resting render
 * (count line, cards, empty state); the A–Z bar, letter groups, and the
 * Common/Latin selector live in CropIndex (both modes, no-JS floors first).
 */
export default function Page() {
  const { crops, total, sort, finder } = useData<Data>();
  return <CropIndex crops={crops} total={total} initialSort={sort} initialFinder={finder} />;
}
