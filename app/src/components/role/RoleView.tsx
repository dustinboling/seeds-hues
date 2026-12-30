/**
 * The role hub page (Dustin, 2026-12-20): one bouquet role with its
 * definition, a short lesson (what to look for, how much to use, when it
 * goes in, what florists call it), and the FULL set of crops carrying the
 * role as their primary classification (the house matching rule) in the
 * shared crop-card grid, then the other roles. Every count binds to the
 * resolver's live crop rows.
 */
import { plural } from "../../lib/format";
import { cropFinderHref } from "../../lib/crop-finder-href";
import { ROLE_DEFINITIONS, ROLE_GUIDES, ROLE_LABELS, ROLE_ORDER } from "../../lib/roles";
import { Breadcrumbs } from "../Breadcrumbs";
import { CropGrid } from "../CropGrid";
import { JsonLd } from "../../seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "../../seo/jsonld";
import type { RoleRouteResult } from "../../server/shop-route";
import { coursesForRole } from "../../lib/courses";
import { CourseList } from "../courses/CourseList";
import { RoleCard } from "./RoleCard";

const MAX_COURSES = 4;

export function RoleView({ resolved }: { resolved: Extract<RoleRouteResult, { kind: "ok" }> }) {
  const { role, crops, cropCount, varietyCount, totalCrops } = resolved.data;
  const label = ROLE_LABELS[role];
  const guide = ROLE_GUIDES[role];
  const crumbs = [
    { name: "Home", href: "/" },
    { name: `${label} role`, href: `/role/${role}` },
  ];
  const courses = coursesForRole(role).slice(0, MAX_COURSES);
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
          <dt className="role-facts-label">Look for</dt>
          <dd>{guide.lookFor}</dd>
        </div>
        <div>
          <dt className="role-facts-label">How much to use</dt>
          <dd>{guide.amount}</dd>
        </div>
        <div>
          <dt className="role-facts-label">When it goes in the vase</dt>
          <dd>{guide.order}</dd>
        </div>
        <div>
          <dt className="role-facts-label">Florists call it</dt>
          <dd>{guide.florists}</dd>
        </div>
      </dl>
      <p className="role-basics-link">
        <a href="/floral-design-basics">See how all seven roles fit together →</a>
      </p>
      {crops.length === 0 ? (
        <p className="role-empty" data-testid="role-crop-empty">
          No crops have this role yet.
        </p>
      ) : (
        <section aria-labelledby="role-crops-title" className="role-grid">
          <h2 id="role-crops-title" className="role-more-title">
            {plural(cropCount, "crop")} to grow
          </h2>
          <p className="role-crops-note">
            {plural(varietyCount, "variety", "varieties")} between them.{" "}
            <a href={cropFinderHref({ role })}>Narrow them by zone or season →</a>
          </p>
          <CropGrid crops={crops} />
        </section>
      )}
      {courses.length > 0 ? (
        <section aria-labelledby="role-courses-title" className="role-more">
          <h2 id="role-courses-title" className="role-more-title">
            Learn more about {label.toLowerCase()}
          </h2>
          <CourseList courses={courses} />
          <p className="course-more">
            <a href="/floral-design-courses">See every floral design course →</a>
          </p>
        </section>
      ) : null}
      <nav className="role-more" aria-label="Other bouquet roles">
        <h2 className="role-more-title">The other roles</h2>
        <ul className="home-role-grid">
          {others.map((r) => (
            <li key={r}>
              <RoleCard role={r} />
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
