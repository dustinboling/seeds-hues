/**
 * /floral-design-basics — how a bouquet is put together, one job at a
 * time. The words are floral-design-basics/COPY.md (commissioned Dec 3,
 * 2026), shortened, and carried from six jobs to seven when Texture was
 * added. The pictures are the crops' own garden paintings. Static: it
 * quotes no counts, so it never goes stale.
 */
import type { ApiRoleSlug } from "../../data/types";
import { cropFinderHref } from "../../lib/crop-finder-href";
import { ROLE_GUIDES } from "../../lib/role-guides";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../lib/roles";
import { JsonLd } from "../../seo/JsonLd";
import { breadcrumbJsonLd } from "../../seo/jsonld";
import { Breadcrumbs } from "../Breadcrumbs";
import { CropPicture, FloristsWord } from "../role/RoleCard";
import { ZoneStart } from "../zone/ZoneStart";

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "Floral design basics", href: "/floral-design-basics" },
];

const CONTENTS = [
  { href: "#seven-jobs", label: "The seven jobs" },
  { href: "#how-much", label: "How much of each" },
  { href: "#build-order", label: "The order they go in" },
  { href: "#first-bouquet", label: "A first bouquet, stem by stem" },
  { href: "#one-of-each", label: "Grow one of each" },
];

type Stem = { slug: string; name: string; role: ApiRoleSlug };

const EXAMPLE_NAMES: Readonly<Record<ApiRoleSlug, string>> = {
  focal: "Dahlia",
  spike: "Snapdragon",
  supporting: "Zinnia",
  filler: "Feverfew",
  foliage: "Bupleurum",
  texture: "Sea holly",
  "airy-trailing": "Nigella",
};

const RECIPE: (Stem & { stems: string; or?: { slug: string; name: string } })[] = [
  { stems: "5 stems", slug: "bupleurum", name: "Bupleurum", or: { slug: "basil", name: "basil" }, role: "foliage" },
  { stems: "5 stems", slug: "snapdragon", name: "Snapdragon", role: "spike" },
  { stems: "3 stems", slug: "dahlia", name: "Dahlia", role: "focal" },
  { stems: "5 stems", slug: "zinnia", name: "Zinnia", role: "supporting" },
  { stems: "3 stems", slug: "feverfew", name: "Feverfew", or: { slug: "statice", name: "statice" }, role: "filler" },
  { stems: "2 stems", slug: "eryngium", name: "Sea holly", or: { slug: "craspedia", name: "craspedia" }, role: "texture" },
  { stems: "3 stems", slug: "nigella", name: "Nigella", or: { slug: "corn-cockle", name: "corn cockle" }, role: "airy-trailing" },
];

const SETS: { title: string; line: string; stems: Stem[] }[] = [
  {
    title: "Spring set",
    line: "One crop for each job, from the spring garden.",
    stems: [
      { slug: "ranunculus", name: "Ranunculus", role: "focal" },
      { slug: "larkspur", name: "Larkspur", role: "spike" },
      { slug: "sweet-william", name: "Sweet William", role: "supporting" },
      { slug: "feverfew", name: "Feverfew", role: "filler" },
      { slug: "bupleurum", name: "Bupleurum", role: "foliage" },
      { slug: "cress", name: "Cress", role: "texture" },
      { slug: "nigella", name: "Nigella", role: "airy-trailing" },
    ],
  },
  {
    title: "Summer set",
    line: "One crop for each job, from the summer garden, with a true spiller to finish it.",
    stems: [
      { slug: "dahlia", name: "Dahlia", role: "focal" },
      { slug: "snapdragon", name: "Snapdragon", role: "spike" },
      { slug: "zinnia", name: "Zinnia", role: "supporting" },
      { slug: "statice", name: "Statice", role: "filler" },
      { slug: "basil", name: "Basil", role: "foliage" },
      { slug: "craspedia", name: "Craspedia", role: "texture" },
      { slug: "amaranth", name: "Trailing amaranth", role: "airy-trailing" },
    ],
  },
];

function RoleLink({ role }: { role: ApiRoleSlug }) {
  return <a href={`/role/${role}`}>{ROLE_LABELS[role]}</a>;
}

export function DesignBasics() {
  return (
    <article className="basics">
      <JsonLd data={breadcrumbJsonLd(CRUMBS)} />
      <Breadcrumbs items={CRUMBS} />
      <h1 className="page-title">Floral design basics</h1>
      <p className="basics-lede">
        How a bouquet is put together, one job at a time. By the end you can pick the flowers for a bouquet, put them in the vase in the
        right order, and know what else to grow.
      </p>
      <nav aria-label="On this page" className="basics-contents">
        <ul>
          {CONTENTS.map((c) => (
            <li key={c.href}>
              <a href={c.href}>{c.label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="basics-idea">
        <h2 id="basics-idea">Pretty flowers alone don't make a bouquet</h2>
        <p>
          Pick a bucket of the prettiest flowers you grow, drop them in a vase, and you usually get a crowded mound. Every bloom sits at
          the same height, and all of them compete to be looked at first.
        </p>
        <p>
          A bouquet works differently. Each stem in it has a job: one gives it height, one gives it greenery, one fills the gaps. There are
          seven jobs in all. Once you can name them, you can build a bouquet out of almost anything in season.
        </p>
      </section>

      <section aria-labelledby="seven-jobs">
        <h2 id="seven-jobs">The seven jobs</h2>
        <ul className="basics-jobs">
          {ROLE_ORDER.map((role) => {
            const guide = ROLE_GUIDES[role];
            return (
              <li key={role} className="card basics-job">
                <CropPicture slug={guide.example} />
                <div>
                  <h3>{ROLE_LABELS[role]}</h3>
                  <FloristsWord role={role} />
                  <p>{ROLE_DEFINITIONS[role]}</p>
                  <p>
                    <strong>Look for:</strong> {guide.lookFor}
                  </p>
                  <p className="basics-job-links">
                    Pictured: <a href={`/crop/${guide.example}`}>{EXAMPLE_NAMES[role]}</a>
                    <a href={`/role/${role}`}>See every {ROLE_LABELS[role].toLowerCase()} crop →</a>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="how-much">
        <h2 id="how-much">How much of each: half, a third, and the rest</h2>
        <dl className="basics-shares">
          <div>
            <dt>About half</dt>
            <dd>
              <RoleLink role="foliage" />, <RoleLink role="filler" /> and <RoleLink role="texture" />. It looks like the background, but it
              is most of what you cut, so plan and plant for it first.
            </dd>
          </div>
          <div>
            <dt>About a third</dt>
            <dd>
              <RoleLink role="supporting" />. The round flowers that carry the bouquet's color through its middle.
            </dd>
          </div>
          <div>
            <dt>The rest</dt>
            <dd>
              <RoleLink role="focal" />, <RoleLink role="spike" /> and <RoleLink role="airy-trailing" />. Keep the airy layer under about a
              tenth, or it starts fighting the stars.
            </dd>
          </div>
        </dl>
        <p>
          In your hand it works out like this: for every focal stem, roughly two supporting stems, two to three stems of greenery and
          filler, a spike or two, and a pinch of airy.
        </p>
      </section>

      <section aria-labelledby="build-order">
        <h2 id="build-order">Put them in the vase in this order</h2>
        <ol className="basics-steps">
          <li>
            <strong>Foliage first.</strong> Build the greenery at the bouquet's final height and width. It is the frame that holds every
            stem you add after it.
          </li>
          <li>
            <strong>Spikes next.</strong> Set the spires into the greenery. They set the height and the outline that everything else fits
            inside.
          </li>
          <li>
            <strong>Focals, at varied heights.</strong> Place the stars biggest and lowest near the center, in odd numbers. Never line them
            up at one level.
          </li>
          <li>
            <strong>Supporting, then filler and texture.</strong> Tuck the round faces between the stars, then fill the gaps. Work in small
            clusters, because scattered singles look like confetti.
          </li>
          <li>
            <strong>Airy and trailing last.</strong> Thread the wispy stems through the top so they float above the rest, and let one drape
            over the rim.
          </li>
        </ol>
      </section>

      <section aria-labelledby="first-bouquet">
        <h2 id="first-bouquet">A first bouquet, stem by stem</h2>
        <p>
          The whole lesson in one vase, listed in the order it goes in. You don't need floral foam. A pillow of chicken wire scrunched into
          the vase, or a grid of tape across its mouth, holds the stems where you put them.
        </p>
        <table className="basics-recipe">
          <thead>
            <tr>
              <th scope="col">How many</th>
              <th scope="col">Crop</th>
              <th scope="col">Job</th>
            </tr>
          </thead>
          <tbody>
            {RECIPE.map((r) => (
              <tr key={r.slug}>
                <td>{r.stems}</td>
                <td>
                  <a href={`/crop/${r.slug}`}>{r.name}</a>
                  {r.or ? (
                    <>
                      {" "}
                      or <a href={`/crop/${r.or.slug}`}>{r.or.name}</a>
                    </>
                  ) : null}
                </td>
                <td>
                  <RoleLink role={r.role} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>That is 26 stems. Cut dahlias fully open, because they don't open further in the vase.</p>
      </section>

      <section aria-labelledby="one-of-each">
        <h2 id="one-of-each">Grow one of each</h2>
        <p>
          The beginner rule: grow one crop for every job, in season together, and you can always make a bouquet. Six focals cannot. A garden
          of stars alone has no height, no greenery, and nothing to fill the gaps.
        </p>
        <div className="basics-sets">
          {SETS.map((set) => (
            <section key={set.title} className="card basics-set" aria-label={set.title}>
              <h3>{set.title}</h3>
              <p>{set.line}</p>
              <ul>
                {set.stems.map((s) => (
                  <li key={s.slug}>
                    <a href={`/crop/${s.slug}`}>{s.name}</a>
                    <span>{ROLE_LABELS[s.role]}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <ZoneStart />
      <section aria-labelledby="basics-learn">
        <h2 id="basics-learn">Learn it from a teacher</h2>
        <p>
          Growers, florists and schools teach this online and in person, and some of it is free.{" "}
          <a href="/floral-design-courses">See who teaches floral design →</a>
        </p>
      </section>
      <p>
        <a href={cropFinderHref({})}>Browse every crop →</a>
      </p>
    </article>
  );
}
