import { useData } from "vike-react/useData";
import "../../../src/forms.css";
import "../../../src/variety.css";
import "../../../src/wishlist.css";
import { VarietyView } from "../../../src/components/variety/VarietyView";
import type { Data } from "./+data";

export default function Page() {
  const { detail, siblings, smallFarmOnly, floor } = useData<Data>();
  // Keyed by variety: a filter set on one variety must not carry to the next.
  return <VarietyView key={detail.slug} detail={detail} siblings={siblings} smallFarmOnly={smallFarmOnly} floor={floor} />;
}
