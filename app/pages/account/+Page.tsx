import { useData } from "vike-react/useData";
import "../../src/forms.css";
import "../../src/wishlist.css";
import { AccountPage } from "../../src/components/account/AccountPage";
import type { Data } from "./+data";

export default function Page() {
  const { siteKey, deleted, returnTo, returnVarietyName, saveIntent } = useData<Data>();
  return (
    <AccountPage siteKey={siteKey} deleted={deleted} returnTo={returnTo} returnVarietyName={returnVarietyName} saveIntent={saveIntent} />
  );
}
