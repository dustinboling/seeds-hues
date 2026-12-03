import { useData } from "vike-react/useData";
import "../../../../src/forms.css";
import "../../../../src/variety.css";
import "../../../../src/wishlist.css";
import { ListPage } from "../../../../src/components/wishlist/ListPage";
import type { Data } from "./+data";

export default function Page() {
  const { siteKey, listId } = useData<Data>();
  return <ListPage siteKey={siteKey} listId={listId} />;
}
