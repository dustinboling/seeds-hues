import { useData } from "vike-react/useData";
import "../../../src/forms.css";
import "../../../src/wishlist.css";
import { ListsIndexPage } from "../../../src/components/wishlist/ListsIndexPage";
import type { Data } from "./+data";

export default function Page() {
  const { siteKey } = useData<Data>();
  return <ListsIndexPage siteKey={siteKey} />;
}
