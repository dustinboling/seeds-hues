import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { AccountsView, type AccountDetailData, type AccountRow } from "../../../src/components/admin/AccountsView";
import { getAdmin } from "../../../src/components/admin/api";
import type { Data } from "./+data";

export default function Page() {
  const { viewer, selected } = useData<Data>();
  // Null until the list read succeeds: the list renders ONLY after a
  // successful read — a failed read renders the error state, never an
  // empty list. A failed detail read shows in the pane, not a blank pane.
  // Reviewers never fetch (the landing below); the gate covers admins only.
  const [rows, setRows] = useState<AccountRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AccountDetailData | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [sellerOptions, setSellerOptions] = useState<{ slug: string; name: string; location: string | null }[]>([]);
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
    if (!viewer || viewer.role !== "admin") return;
    let live = true;
    const params = new URLSearchParams(window.location.search);
    void getAdmin<{ totalWaiting: number }>("/api/internal/admin/home").then((r) => {
      if (live && r.ok) setReviewTotal(r.data.totalWaiting);
    });
    void getAdmin<{ rows: AccountRow[]; total: number }>(`/api/internal/admin/accounts?${params.toString()}`).then((r) => {
      if (!live) return;
      if (r.ok) {
        setRows(r.data.rows);
        setTotal(r.data.total);
        setRowsError(null);
      } else {
        setRowsError(r.message);
      }
    });
    void getAdmin<{ slug: string; name: string; location: string | null }[]>("/api/internal/admin/seller-options").then((r) => {
      if (live && r.ok) setSellerOptions(r.data);
    });
    if (selected !== null) {
      void getAdmin<AccountDetailData>(`/api/internal/admin/accounts/${selected}`).then((r) => {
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
  }, [viewer, selected]);

  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Accounts</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Faccounts">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  return (
    <AdminShell viewer={viewer} section="accounts" reviewTotal={reviewTotal}>
      {rowsError ? (
        <ErrorCard label="Accounts" message={rowsError} retryHref={adminRetryHref("/admin/accounts")} />
      ) : rows === null && viewer.role === "admin" ? null : (
        <AccountsView
          rows={rows ?? []}
          total={total}
          selected={selected}
          detail={detail}
          detailError={detailError}
          role={viewer.role}
          selfId={viewer.id}
          sellerOptions={sellerOptions}
          onDone={(r) => {
            window.location.href = r.redirect;
          }}
        />
      )}
    </AdminShell>
  );
}
