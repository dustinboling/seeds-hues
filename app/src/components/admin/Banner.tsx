/**
 * The decision/result status line (role="status") + the role chip —
 * ported from v2's StatusBanner + RoleChip.
 */
export function StatusBanner({ status }: { status: { text: string; href?: string; hrefLabel?: string } }) {
  return (
    <p role="status" className="admin-status">
      {status.text}{" "}
      {status.href ? (
        <a href={status.href} className="admin-status-link">
          {status.hrefLabel ?? "Open"}
        </a>
      ) : null}
    </p>
  );
}

export function RoleChip({ role }: { role: string }) {
  const label = role === "admin" ? "Admin" : role === "reviewer" ? "Reviewer" : "Visitor";
  return <span className="admin-role-chip">{label}</span>;
}

/**
 * Reload target for the error card's retry link: the current admin URL
 * (query intact — a queue or selection survives the retry), falling back
 * to the section root during the server render. The error branch only
 * ever renders client-side, after a failed read.
 */
export function adminRetryHref(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return `${window.location.pathname}${window.location.search}`;
}

export function ErrorCard({ label, message, retryHref }: { label: string; message?: string | null; retryHref: string }) {
  return (
    <div role="alert" className="admin-error-card">
      <p className="admin-error-title">{label} didn’t load.</p>
      <p className="admin-error-body">{message ?? "Check your connection and try again."}</p>
      <p className="admin-error-retry">
        <a href={retryHref} className="btn btn-secondary">
          Retry
        </a>
      </p>
    </div>
  );
}
