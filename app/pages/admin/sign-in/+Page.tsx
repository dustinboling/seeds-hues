import { useData } from "vike-react/useData";
import "../../../src/components/admin/admin.css";
import "../../../src/forms.css";
import { ADMIN_SIGN_OUT_PATH } from "../../../src/lib/admin/auth";
import type { Data } from "./+data";

/**
 * Cloudflare Access signs people in before this page can load, and an
 * admin who lands here is sent straight on (the server's 303 gate). So
 * it only ever shows when Access hasn't vouched for the visit, or its
 * email isn't linked to an account.
 */
export default function Page() {
  const { next } = useData<Data>();
  return (
    <div className="admin-root admin-narrow">
      <div className="card admin-flow-card">
        <p className="admin-eyebrow">The Flower Seed Directory</p>
        <div aria-hidden="true" className="divider-stem" />
        <h1 className="admin-title">Admin sign-in</h1>
        <p className="admin-prose">The admin opens through Cloudflare Access. Your sign-in there isn’t linked to an admin account here, or it has ended.</p>
        <div className="admin-stack">
          <a href={next} rel="external" className="btn btn-primary">
            Try again
          </a>
          <a href={ADMIN_SIGN_OUT_PATH} rel="external" className="btn btn-secondary">
            Sign in with a different email
          </a>
        </div>
        <p className="admin-prose">
          <a href="/">Back to seeds.hues.flowers</a>
        </p>
      </div>
    </div>
  );
}
