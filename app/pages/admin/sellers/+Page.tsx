import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { SellersView, type SellerDetailData, type SellerRow } from "../../../src/components/admin/SellersView";
import { getAdmin } from "../../../src/components/admin/api";
import type { Data } from "./+data";

export default function Page() {
  const { viewer, selected } = useData<Data>();
  // Null until the list read succeeds: the list renders ONLY after a
  // successful read — a failed read renders the error state, never an
  // empty list. A failed detail read shows in the pane, not a blank pane.
  const [rows, setRows] = useState<SellerRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [detail, setDetail] = useState<SellerDetailData | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reviewTotal, setReviewTotal] = useState(0);
  // Row clicks are Vike client-side navigations: the SAME component
  // re-renders with a fresh selection (no remount), so the pane adjusts
  // during render when the selection changes — no stale detail survives
  // a navigation (the effect below refires on the same key and refetches).
  const [prevSelected, setPrevSelected] = useState(selected);
  if (prevSelected !== selected) {
    setPrevSelected(selected);
    setDetail(null);
    setDetailError(null);
  }

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(window.location.search);
    void getAdmin<{ totalWaiting: number }>("/api/internal/admin/home").then((r) => {
      if (live && r.ok) setReviewTotal(r.data.totalWaiting);
    });
    void getAdmin<{ rows: SellerRow[]; total: number }>(`/api/internal/admin/sellers?${params.toString()}`).then((r) => {
      if (!live) return;
      if (r.ok) {
        setRows(r.data.rows);
        setTotal(r.data.total);
        setRowsError(null);
      } else {
        setRowsError(r.message);
      }
    });
    if (selected) {
      void getAdmin<SellerDetailData>(`/api/internal/admin/sellers/${encodeURIComponent(selected)}`).then((r) => {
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
  }, [selected]);

  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Sellers</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Fsellers">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  return (
    <AdminShell viewer={viewer} section="sellers" reviewTotal={reviewTotal}>
      {rowsError ? (
        <ErrorCard label="Sellers" message={rowsError} retryHref={adminRetryHref("/admin/sellers")} />
      ) : rows === null ? null : (
        <SellersView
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
