/**
 * One bouquet role as a card: the painting of a crop that plays it, the
 * role's name with the florists' word for it, and the one-line definition.
 * The painting shows whole (3:2 or 2:1, contain-fit in a fixed 3:2 frame,
 * so nothing shifts as it loads) and is silent: the card's words name the
 * role. Shared by the homepage tiles and the role pages' "other roles".
 */
import type { ApiRoleSlug } from "../../data/types";
import { cropHeroFor } from "../../lib/crop-heroes";
import { imageSrcSet, imageUrl } from "../../lib/images";
import { ROLE_DEFINITIONS, ROLE_GUIDES, ROLE_LABELS } from "../../lib/roles";

export function CropPicture({ slug }: { slug: string }) {
  const hero = cropHeroFor(slug);
  if (!hero) return null;
  return (
    <span className="role-card-picture">
      <img
        src={imageUrl(hero.path, { width: 480 })}
        srcSet={imageSrcSet(hero.path, [320, 480, 768])}
        sizes="(max-width: 639px) calc(50vw - 2rem), 280px"
        alt=""
        width={hero.width}
        height={hero.height}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}

/** The florists' word for a role; silent where it is the role's own name. */
export function FloristsWord({ role }: { role: ApiRoleSlug }) {
  const word = ROLE_GUIDES[role].florists;
  if (word === ROLE_LABELS[role]) return null;
  return <span className="home-role-florists">Florists say: {word.toLowerCase()}</span>;
}

export function RoleCard({ role, countText, examples }: { role: ApiRoleSlug; countText?: string | null; examples?: string }) {
  return (
    <a className="card card-hover home-role-card" href={`/role/${role}`}>
      <CropPicture slug={ROLE_GUIDES[role].example} />
      <span className="home-role-name">{ROLE_LABELS[role]}</span>
      <FloristsWord role={role} />
      <span className="home-role-def">{ROLE_DEFINITIONS[role]}</span>
      {examples ? <span className="home-role-examples">{examples}</span> : null}
      {countText ? <span className="home-role-count">{countText}</span> : null}
    </a>
  );
}
