import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { CropsView, VarietiesView, type VarietyDetailData, type VarietyRow } from "../../../src/components/admin/VarietiesView";
import { getAdmin } from "../../../src/components/admin/api";
import type { Data } from "./+data";

export default function Page() {
  const { viewer, selected, tab } = useData<Data>();
  // Null until the active tab's read succeeds: content renders ONLY after a
  // successful read — a failed read renders the error state, never an empty
  // list. A failed detail read shows in the pane, not a blank pane.
  const [rows, setRows] = useState<VarietyRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [detail, setDetail] = useState<VarietyDetailData | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [crops, setCrops] = useState<{ slug: string; commonName: string; varietyCount: number }[] | null>(null);
  const [cropsError, setCropsError] = useState<string | null>(null);
  const [reviewTotal, setReviewTotal] = useState(0);
  const showCrops = tab === "crops";

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(window.location.search);
    void getAdmin<{ totalWaiting: number }>("/api/internal/admin/home").then((r) => {
      if (live && r.ok) setReviewTotal(r.data.totalWaiting);
    });
    if (params.get("tab") === "crops") {
      void getAdmin<{ slug: string; commonName: string; varietyCount: number }[]>("/api/internal/admin/crops").then((r) => {
        if (!live) return;
        if (r.ok) {
          setCrops(r.data);
          setCropsError(null);
        } else {
          setCropsError(r.message);
        }
      });
      return () => {
        live = false;
      };
    }
    void getAdmin<{ rows: VarietyRow[]; total: number }>(`/api/internal/admin/varieties?${params.toString()}`).then((r) => {
      if (!live) return;
      if (r.ok) {
        setRows(r.data.rows);
        setTotal(r.data.total);
        setRowsError(null);
      } else {
        setRowsError(r.message);
      }
    });
    const slug = params.get("variety");
    if (slug) {
      void getAdmin<VarietyDetailData>(`/api/internal/admin/varieties/${encodeURIComponent(slug)}`).then((r) => {
        if (!live) return;
        if (r.ok) {
          setDetail(r.data);
          setDetailError(null);
        } else {
          setDetailError(r.message);
        }
      });
    }
    return () => {
      live = false;
    };
  }, []);

  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Varieties</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Fvarieties">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  return (
    <AdminShell viewer={viewer} section="varieties" reviewTotal={reviewTotal}>
      {showCrops ? (
        cropsError ? (
          <ErrorCard label="Crops" message={cropsError} retryHref={adminRetryHref("/admin/varieties?tab=crops")} />
        ) : crops === null ? null : (
          <CropsView rows={crops} />
        )
      ) : rowsError ? (
        <ErrorCard label="Varieties" message={rowsError} retryHref={adminRetryHref("/admin/varieties")} />
      ) : rows === null ? null : (
        <VarietiesView
          rows={rows}
          total={total}
          selected={selected}
          detail={detail}
          detailError={detailError}
          role={viewer.role}
          onDone={(r) => {
            window.location.href = r.redirect;
          }}
        />
      )}
    </AdminShell>
  );
}
