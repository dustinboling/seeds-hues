/**
 * One bouquet role as a card: the painting of a crop that plays it, the
 * role's name with the florists' word for it, and the one-line definition.
 * The painting shows whole (3:2 or 2:1, contain-fit in a fixed 3:2 frame,
 * so nothing shifts as it loads) and is silent: the card's words name the
 * role. Shared by the homepage tiles and the role pages' "other roles".
 */
import type { ApiRoleSlug } from "../../data/types";
import { imageSrcSet, imageUrl } from "../../lib/images";
import { ROLE_GUIDES, ROLE_PICTURES, type RolePictureSlug } from "../../lib/role-guides";
import { ROLE_DEFINITIONS, ROLE_LABELS } from "../../lib/roles";

export function CropPicture({ slug }: { slug: RolePictureSlug }) {
  const path = `/artwork/crop-heroes/${slug}.webp`;
  const { width, height } = ROLE_PICTURES[slug];
  return (
    <span className="role-card-picture">
      <img
        src={imageUrl(path, { width: 480 })}
        srcSet={imageSrcSet(path, [320, 480, 768])}
        sizes="(max-width: 639px) calc(50vw - 2rem), 280px"
        alt=""
        width={width}
        height={height}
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
