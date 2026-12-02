import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { ListingsView, type ListingDetailData, type ListingRow } from "../../../src/components/admin/ListingsView";
import { getAdmin } from "../../../src/components/admin/api";
import type { Data } from "./+data";

export default function Page() {
  const { viewer, selected } = useData<Data>();
  // Null until the list read succeeds: the list renders ONLY after a
  // successful read — a failed read renders the error state, never an
  // empty list. A failed detail read shows in the pane, not a blank pane.
  const [rows, setRows] = useState<ListingRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ListingDetailData | null>(null);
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
    void getAdmin<{ rows: ListingRow[]; total: number }>(`/api/internal/admin/listings?${params.toString()}`).then((r) => {
      if (!live) return;
      if (r.ok) {
        setRows(r.data.rows);
        setTotal(r.data.total);
        setRowsError(null);
      } else {
        setRowsError(r.message);
      }
    });
    if (selected !== null) {
      void getAdmin<ListingDetailData>(`/api/internal/admin/listings/${selected}`).then((r) => {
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
          <h1 className="admin-title">Listings</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Flistings">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  return (
    <AdminShell viewer={viewer} section="listings" reviewTotal={reviewTotal}>
      {rowsError ? (
        <ErrorCard label="Listings" message={rowsError} retryHref={adminRetryHref("/admin/listings")} />
      ) : rows === null ? null : (
        <ListingsView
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
