import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { AdminShell } from "../../../src/components/admin/AdminShell";
import { ErrorCard, adminRetryHref } from "../../../src/components/admin/Banner";
import { ReviewView, type DecidedRow, type ReviewDetail, type ReviewRow } from "../../../src/components/admin/ReviewView";
import { getAdmin } from "../../../src/components/admin/api";
import { parseItemRef } from "../../../src/lib/admin/review";
import type { Data } from "./+data";

export default function Page() {
  const { viewer, queue, item, decided } = useData<Data>();
  // The active segment's rows stay null until its read succeeds: the list
  // and the zero-pending copy render ONLY after a successful read. A failed
  // segment read renders the error state in place of the whole workspace.
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ReviewDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  // Counts stay unknown (unrendered) until the /home read succeeds — a
  // failed read must never present per-queue (0)s.
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [decidedRows, setDecidedRows] = useState<DecidedRow[] | null>(null);
  const [decidedTotal, setDecidedTotal] = useState(0);
  const [decidedError, setDecidedError] = useState<string | null>(null);
  const selected = parseItemRef(item);
  // Row clicks are Vike client-side navigations: the SAME component
  // re-renders with a fresh queue/item/decided segment (no remount), so
  // the fetched state adjusts during render when the segment changes —
  // no stale pane survives a navigation (the effect below refires on
  // the same keys and refetches). The list resets only when the
  // queue/decided segment itself changes: a selection-only navigation
  // keeps the list rendered while the pane reloads.
  const [prevSegment, setPrevSegment] = useState({ queue, item, decided });
  if (prevSegment.queue !== queue || prevSegment.item !== item || prevSegment.decided !== decided) {
    const listChanged = prevSegment.queue !== queue || prevSegment.decided !== decided;
    setPrevSegment({ queue, item, decided });
    setDetail(null);
    setDetailError(null);
    if (listChanged) {
      setRows(null);
      setTotal(0);
      setRowsError(null);
      setDecidedRows(null);
      setDecidedTotal(0);
      setDecidedError(null);
    }
  }

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(window.location.search);
    const show = params.get("show") ?? "25";
    void getAdmin<{ cards: { key: string; count: number }[]; totalWaiting: number }>("/api/internal/admin/home").then((r) => {
      if (!live) return;
      if (r.ok) {
        setCounts(Object.fromEntries(r.data.cards.map((c) => [c.key, c.count])));
        setReviewTotal(r.data.totalWaiting);
      }
    });
    if (decided) {
      const page = params.get("page") ?? "1";
      void getAdmin<{ rows: DecidedRow[]; total: number }>(`/api/internal/admin/review/decided?queue=${encodeURIComponent(queue)}&page=${encodeURIComponent(page)}`).then((r) => {
        if (!live) return;
        if (r.ok) {
          setDecidedRows(r.data.rows);
          setDecidedTotal(r.data.total);
          setDecidedError(null);
        } else {
          setDecidedError(r.message);
        }
      });
    } else {
      void getAdmin<{ rows: ReviewRow[]; total: number }>(`/api/internal/admin/review/queue?queue=${encodeURIComponent(queue)}&show=${encodeURIComponent(show)}`).then((r) => {
        if (!live) return;
        if (r.ok) {
          setRows(r.data.rows);
          setTotal(r.data.total);
          setRowsError(null);
        } else {
          setRowsError(r.message);
        }
      });
    }
    const ref = parseItemRef(item);
    if (ref && !decided) {
      void getAdmin<ReviewDetail>(`/api/internal/admin/review/detail?kind=${ref.kind}&id=${ref.id}`).then((r) => {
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
  }, [queue, item, decided]);

  if (!viewer) {
    return (
      <div className="admin-root admin-narrow">
        <div className="card admin-flow-card">
          <h1 className="admin-title">Review</h1>
          <p className="admin-prose">
            <a href="/admin/sign-in?next=%2Fadmin%2Freview">Sign in to admin</a>
          </p>
        </div>
      </div>
    );
  }
  const listError = decided ? decidedError : rowsError;
  const listReady = decided ? decidedRows !== null : rows !== null;
  return (
    <AdminShell viewer={viewer} section="review" reviewTotal={reviewTotal}>
      {listError ? (
        <ErrorCard label="Review" message={listError} retryHref={adminRetryHref("/admin/review")} />
      ) : !listReady ? null : (
        <ReviewView
          queue={queue}
          rows={decided ? [] : (rows ?? [])}
          total={decided ? 0 : total}
          selected={selected}
          detail={detail}
          detailError={detailError}
          role={viewer.role}
          counts={counts ?? {}}
          decided={decided}
          decidedRows={decided ? (decidedRows ?? []) : []}
          decidedTotal={decided ? decidedTotal : 0}
          onDone={(r) => {
            window.location.href = r.redirect;
          }}
        />
      )}
    </AdminShell>
  );
}
