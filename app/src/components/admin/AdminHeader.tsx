/**
 * The admin shell's header (2026-12-23, Dustin: "Give the admin area a
 * separate admin shell from the public site with a relevant header").
 * Carries the admin identity — the directory name in the admin eyebrow
 * style the sign-in cards established, marked as Admin — and the way
 * back to the public site. Section navigation, identity, and sign-out
 * live in AdminShell (the rail at ≥744px, the tab bar below); this
 * header is the one chrome every /admin/* route shares, flow pages
 * (sign-in, sign-in-code, no-access) included.
 */
export function AdminHeader() {
  return (
    <header className="admin-header">
      <div className="admin-header-inner">
        <a href="/admin" className="admin-header-brand" aria-label="The Flower Seed Directory — admin home">
          <span className="admin-eyebrow">The Flower Seed Directory</span>
          <span className="admin-header-name">Admin</span>
        </a>
        <nav aria-label="Admin">
          <a href="/" className="admin-header-site-link">
            Back to seeds.hues.flowers
          </a>
        </nav>
      </div>
    </header>
  );
}
