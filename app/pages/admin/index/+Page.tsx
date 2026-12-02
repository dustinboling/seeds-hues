import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { HubView, type HubQueueCard, type HubSnapshotCard } from "../../../src/components/admin/HubView";
import { getAdmin } from "../../../src/components/admin/api";
import type { Data } from "./+data";

interface HomeData {
  cards: HubQueueCard[];
  totalWaiting: number;
  decisions: { text: string; at: string }[];
  wanted: { slug: string; name: string; waiters: number }[];
  snapshot: { cards: HubSnapshotCard[] };
}

export default function Page() {
  const { viewer } = useData<Data>();
  // Null until the /home read succeeds: the all-clear zero state may render
  // ONLY after a successful read that actually returned zero/empty — a
  // failed read renders the error state, never totalWaiting === 0.
  const [home, setHome] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void getAdmin<HomeData>("/api/internal/admin/home").then((r) => {
      if (!live) return;
      if (r.ok) {
        setHome(r.data);
        setError(null);
      } else {
        setError(r.message);
      }
    });
    return () => {
      live = false;
    };
  }, []);
  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Admin home</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  const data = home ?? { cards: [], totalWaiting: 0, decisions: [], wanted: [], snapshot: { cards: [] } };
  return (
    <AdminShell viewer={viewer} section="home" reviewTotal={home?.totalWaiting ?? 0}>
      {error ? (
        <ErrorCard label="Admin home" message={error} retryHref={adminRetryHref("/admin")} />
      ) : (
        <HubView
          viewer={{ name: viewer.name, role: viewer.role }}
          cards={data.cards}
          totalWaiting={data.totalWaiting}
          decisions={data.decisions}
          wanted={data.wanted}
          snapshot={data.snapshot}
          loaded={home !== null}
        />
      )}
    </AdminShell>
  );
}
