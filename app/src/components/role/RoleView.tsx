/**
 * The role hub page (Dustin, 2026-12-20): one of the six bouquet roles
 * with its definition line, the live counts, and the FULL set of crops
 * carrying the role as their primary classification (the house matching rule) in
 * the shared crop-card grid. Modeled on the series hub: breadcrumbs +
 * JSON-LD, H1, facts card, grid, and a way onward (the other roles, the
 * crop index). Every count binds to the resolver's live crop rows.
 */
import { plural } from "../../lib/format";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../lib/roles";
import { Breadcrumbs } from "../Breadcrumbs";
import { CropGrid } from "../CropGrid";
import { JsonLd } from "../../seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "../../seo/jsonld";
import type { RoleRouteResult } from "../../server/shop-route";

export function RoleView({ resolved }: { resolved: Extract<RoleRouteResult, { kind: "ok" }> }) {
  const { role, crops, cropCount, varietyCount, totalCrops } = resolved.data;
  const label = ROLE_LABELS[role];
  const crumbs = [
    { name: "Home", href: "/" },
    { name: `${label} role`, href: `/role/${role}` },
  ];
  const others = ROLE_ORDER.filter((r) => r !== role);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={itemListJsonLd(`${label} role crops`, crops.map((c) => ({ name: c.commonName, href: `/crop/${c.slug}` })))} />
      <Breadcrumbs items={crumbs} />
      <h1 className="role-name">{label}</h1>
      <p className="role-lede">{ROLE_DEFINITIONS[role]}</p>
      <dl className="card role-facts">
        <div>
          <dt className="role-facts-label">Crops</dt>
          <dd>{cropCount}</dd>
        </div>
        <div>
          <dt className="role-facts-label">Varieties</dt>
          <dd>{varietyCount}</dd>
        </div>
      </dl>
      {crops.length === 0 ? (
        <p className="role-empty" data-testid="role-crop-empty">
          No crops have this role yet.
        </p>
      ) : (
        <div className="role-grid">
          <CropGrid crops={crops} />
        </div>
      )}
      <nav className="role-more" aria-label="Other bouquet roles">
        <h2 className="role-more-title">The other roles</h2>
        <ul className="role-more-list">
          {others.map((r) => (
            <li key={r}>
              <a href={`/role/${r}`}>{ROLE_LABELS[r]}</a>
            </li>
          ))}
        </ul>
        <p className="role-crop-link">
          <a href="/crop">Browse all {plural(totalCrops, "crop")} →</a>
        </p>
      </nav>
    </>
  );
}
