import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { StatisticsView, type PopularityData } from "../../../src/components/admin/StatisticsView";
import type { HubSnapshotCard } from "../../../src/components/admin/HubView";
import { getAdmin } from "../../../src/components/admin/api";
import { type StatRange, type StatSignal } from "../../../src/lib/admin/statistics";
import type { Data } from "./+data";

interface OverviewData {
  period: { words: string; caption: string };
  cards: HubSnapshotCard[];
}

export default function Page() {
  const { viewer, range, signal, show } = useData<Data>();
  // Null until each read succeeds: the cards and the popularity tables
  // render ONLY after a successful read — a failed read renders the error
  // state in place of its region, never an empty table's empty line.
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [popularity, setPopularity] = useState<PopularityData | null>(null);
  const [popularityError, setPopularityError] = useState<string | null>(null);
  const [reviewTotal, setReviewTotal] = useState(0);

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(window.location.search);
    const r = (params.get("range") ?? range) as StatRange;
    const s = (params.get("signal") ?? signal) as StatSignal;
    const sh = params.get("show") ?? String(show);
    void getAdmin<{ totalWaiting: number }>("/api/internal/admin/home").then((res) => {
      if (live && res.ok) setReviewTotal(res.data.totalWaiting);
    });
    void getAdmin<OverviewData>(`/api/internal/admin/statistics/overview?range=${encodeURIComponent(r)}`).then((res) => {
      if (!live) return;
      if (res.ok) {
        setOverview(res.data);
        setOverviewError(null);
      } else {
        setOverviewError(res.message);
      }
    });
    void getAdmin<PopularityData>(`/api/internal/admin/statistics/popularity?range=${encodeURIComponent(r)}&signal=${encodeURIComponent(s)}&show=${encodeURIComponent(sh)}`).then((res) => {
      if (!live) return;
      if (res.ok) {
        setPopularity(res.data);
        setPopularityError(null);
      } else {
        setPopularityError(res.message);
      }
    });
    return () => {
      live = false;
    };
  }, [range, signal, show]);

  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Statistics</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Fstatistics">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  return (
    <AdminShell viewer={viewer} section="statistics" reviewTotal={reviewTotal}>
      <StatisticsView
        range={range}
        signal={signal}
        show={show}
        period={overview?.period ?? { words: "", caption: "" }}
        cards={overview?.cards ?? null}
        cardsError={overviewError}
        popularity={popularity}
        popularityError={popularityError}
      />
    </AdminShell>
  );
}
