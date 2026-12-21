import { useData } from "vike-react/useData";
import { RoleView } from "../../../src/components/role/RoleView";
import type { Data } from "./+data";

export default function Page() {
  const { hub } = useData<Data>();
  return <RoleView resolved={{ kind: "ok", data: hub }} />;
}
