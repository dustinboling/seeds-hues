import type { ReactNode } from "react";
import type { ApiVarietyDetail, ApiVarietyListItem } from "../../data/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { JsonLd } from "../../seo/JsonLd";
import { breadcrumbJsonLd, varietySellersJsonLd } from "../../seo/jsonld";
import { formatHeight, proseCommonName, shortCommonName, titleCaseTag } from "../../lib/format";
import { answerSentence } from "../../lib/variety-text";
import { SEASON_LABELS, SOWING_METHOD_LABELS } from "../../lib/browse-labels";
import { resolveColorChip } from "../../lib/color-chip";
import { zeroSellerSentence } from "../../lib/zero-seller";
import { ProtectionBadge, showsProtection } from "./ProtectionBadge";
import { ResultsScrollClamp } from "./ResultsScrollClamp";
import { SellerFilterSection } from "./SellerFilterSection";
import { Swatch } from "./Swatch";
import { VarietyGrid } from "./VarietyCard";
import { VarietyMediaFigure } from "./VarietyMediaFigure";
import { ViewBeacon } from "./ViewBeacon";
import { SaveControl } from "../wishlist/SaveControl";
import { WaitlistBlock } from "./WaitlistBlock";
import { RESTING_FLOOR, type FloorState } from "../../lib/waitlist-floor";

/**
 * The variety detail page, shared by its two SSR forms:
 *
 *   /variety/{slug}                    all sellers
 *   /variety/{slug}?small_farm=true    Small farms only
 *
 * One DOM, placed three ways (phone / iPad landscape / desktop): fixed
 * source order — breadcrumbs, header, the always-rendered core grid
 * (action, media, facts), About, the report line, the sibling strip.
 * Structure never branches on media presence or seller count: the media
 * slot and the core grid render in every state.
 *
 * Two deliberate deltas from the live v2 sources, both required by this
 * surface's contracts:
 *  1. The answer sentence renders under the H1 for every variety (v2 gates
 *     it to zero-seller pages) — the page's GEO substance, plainly stated,
 *     at the top. Same builder, same data.
 *  2. Facts show known values only: a row with no value does not render
 *     (re-ruling the slice-3 findability delta, which printed "Unknown").
 *     Variety identity stays fully in text via H1 + answer + header Latin.
 */

const POLLINATION_LABEL = {
  open_pollinated: "Open-pollinated",
  f1_hybrid: "F1 hybrid",
} as const;

/** A min/max range as text, or null when the record carries no value. */
function rangeText(r: { min: number | null; max: number | null }, fmt: (n: number) => string): string | null {
  if (r.min === null && r.max === null) return null;
  if (r.min !== null && r.max !== null && r.min !== r.max) return `${fmt(r.min)}–${fmt(r.max)}`;
  return fmt((r.min ?? r.max)!);
}

function heightText(v: Pick<ApiVarietyDetail, "heightCm" | "facts">): string | null {
  if (v.heightCm !== null) return formatHeight(v.heightCm);
  return rangeText(v.facts.height_cm, (n) => `${n} cm`);
}

export function VarietyView({
  detail: v,
  siblings,
  smallFarmOnly,
  floor = RESTING_FLOOR,
}: {
  detail: Omit<ApiVarietyDetail, "answer" | "templateDescription">;
  siblings: ApiVarietyListItem[];
  smallFarmOnly: boolean;
  /** The no-JS waitlist floor state (?waitlist=…), resting when absent. */
  floor?: FloorState;
}) {
  const common = shortCommonName(v.plant.commonName);
  const cropName = proseCommonName(v.plant.commonName);
  const label = `${v.varietyName} ${common}`;
  // One resolved chip for the whole page: the header is its only placement.
  const chip = resolveColorChip({ colorFamily: v.colorFamily, colorSwatch: v.colorSwatch });
  const crumbs = [
    { name: "Home", href: "/" },
    { name: common, href: `/crop/${v.plant.slug}` },
    ...(v.series ? [{ name: `${v.series.name} series`, href: `/series/${v.series.slug}` }] : []),
    { name: v.varietyName, href: `/variety/${v.slug}` },
  ];
  // Known facts only: Crop/Latin/Series live in the header, the Rating row
  // is removed until ratings exist, and no row renders an unknown value.
  const facts: { label: string; value: ReactNode }[] = [
    ...(v.facts.color_family !== "unknown"
      ? [{ label: "Hue", value: <>{titleCaseTag(v.facts.color_family)}</> }]
      : []),
    ...(v.plant.season_class ? [{ label: "Season", value: <>{SEASON_LABELS[v.plant.season_class]}</> }] : []),
    ...(v.plant.sowing_methods.length
      ? [
          {
            label: "Sowing method",
            value: <>{v.plant.sowing_methods.map((m) => SOWING_METHOD_LABELS[m]).join(" · ")}</>,
          },
        ]
      : []),
    ...(v.facts.pollination !== "unknown"
      ? [{ label: "Pollination", value: <>{POLLINATION_LABEL[v.facts.pollination]}</> }]
      : []),
    ...(heightText(v) !== null ? [{ label: "Height", value: <>{heightText(v)}</> }] : []),
    ...(rangeText(v.facts.days_to_bloom, (n) => `${n} days`) !== null
      ? [{ label: "Days to bloom", value: <>{rangeText(v.facts.days_to_bloom, (n) => `${n} days`)}</> }]
      : []),
  ];
  const hasCropGuidance = Boolean(v.plant.sowingNotes || v.plant.description);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={varietySellersJsonLd(v)} />
      <ViewBeacon varietySlug={v.slug} cropSlug={v.plant.slug} sellerCount={v.sellerCount} />
      <Breadcrumbs items={crumbs} />
      <article aria-labelledby="variety-title" className="variety-page">
        <header className="variety-header">
          <p className="eyebrow variety-eyebrow">
            {chip.kind !== "none" ? <Swatch chip={chip} size="xs" label={v.varietyName} /> : null}
            {cropName}
            {v.plant.latinName ? (
              <>
                {" · "}
                <i className="eyebrow-latin">{v.plant.latinName}</i>
              </>
            ) : null}
          </p>
          <h1 id="variety-title" className="variety-title">
            {v.varietyName}
          </h1>
          <p className="variety-answer" data-testid="answer">
            {answerSentence(v.varietyName, v.listings)}
          </p>
          {v.series ? (
            <p className="variety-series-line">
              Part of the <a href={`/series/${v.series.slug}`}>{v.series.name}</a> series
            </p>
          ) : null}
        </header>

        {/* The save block (SPEC §5.1): after the header, before About — the
            variety page is the directory's only save surface. */}
        <SaveControl slug={v.slug} varietyName={v.varietyName} />

        <div className="variety-core">
          {v.listings.length === 0 ? (
            <section aria-labelledby="buy-title" className="variety-buy variety-zero">
              <h2 id="buy-title" className="section-title-lg">
                Not listed yet
              </h2>
              <p className="zero-seller-statement">{zeroSellerSentence(v.varietyName)}</p>
              <p className="zero-seller-invitation">Join the waiting list and we&apos;ll let you know when a seller lists it.</p>
              <WaitlistBlock varietySlug={v.slug} cropSlug={v.plant.slug} varietyName={v.varietyName} floor={floor} />
              <p className="variety-zero-actions">
                <a href="/seller">Browse all sellers</a>
                <a href={`/crop/${v.plant.slug}`}>More {common.toLowerCase()} varieties</a>
                <a href={`/report?type=correct&variety=${v.slug}`}>Tell us about a seller</a>
              </p>
            </section>
          ) : (
            <section aria-labelledby="buy-title" className="variety-buy">
              <h2 id="buy-title" className="section-title-lg">
                Where to buy {label} seeds
              </h2>
              <p className="honesty-line">
                Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the
                shop, not here.
              </p>
              {/* Chips + status + gloss + list live in the sellers section: after hydration
                  the filter toggles in place (History API, no router navigation). First paint
                  stays server-rendered from initialSmallFarmOnly. */}
              <SellerFilterSection
                slug={v.slug}
                varietyName={v.varietyName}
                listings={v.listings}
                initialSmallFarmOnly={smallFarmOnly}
              />
              {/* The clamp's navKey is frozen at its server value — this server component never
                  re-renders for a client-side toggle — so the in-place filter cannot fire it. */}
              <ResultsScrollClamp targetId="variety-listing-count" regionId="variety-listings" navKey={smallFarmOnly ? "small_farm" : "all"} />
            </section>
          )}

          <VarietyMediaFigure
            media={v.media}
            label={label}
            varietyName={v.varietyName}
            cropName={cropName}
            plantSlug={v.plant.slug}
          />

          <section aria-labelledby="facts-title" className="variety-facts">
            <h2 id="facts-title" className="section-title">
              Variety facts
            </h2>
            <dl className="facts-grid">
              {facts.map((f) => (
                <div key={f.label} className="facts-row">
                  <dt className="facts-label">{f.label}</dt>
                  <dd className="facts-value">{f.value}</dd>
                </div>
              ))}
              {v.aliases.length ? (
                <div className="facts-row facts-row-wide">
                  <dt className="facts-label">Also sold as</dt>
                  <dd className="facts-value">{v.aliases.join(", ")}</dd>
                </div>
              ) : null}
              {v.tags.length ? (
                <div className="facts-row facts-row-wide">
                  <dt className="facts-label">Tags</dt>
                  <dd className="facts-value facts-tags">
                    {v.tags.map((t) => (
                      <span key={t} className="chip-tag">
                        {titleCaseTag(t)}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
              <div className="facts-row facts-row-wide facts-sowing">
                <dt className="facts-label">Sowing & growing</dt>
                <dd className="facts-value">
                  {v.sowingNotes ? <p>{v.sowingNotes}</p> : null}
                  {hasCropGuidance ? (
                    <>
                      <p className="facts-sowing-lead">For {cropName} generally —</p>
                      {v.plant.description ? <p>{v.plant.description}</p> : null}
                      {v.plant.sowingNotes ? <p>{v.plant.sowingNotes}</p> : null}
                    </>
                  ) : null}
                  {!v.sowingNotes && !hasCropGuidance ? (
                    <span className="facts-sowing-empty">Sowing notes for {cropName} are still being gathered.</span>
                  ) : null}
                </dd>
              </div>
            </dl>
            {showsProtection(v.protection, v.protectionNote) ? (
              <div className="variety-protection">
                <ProtectionBadge protection={v.protection} note={v.protectionNote} />
              </div>
            ) : null}
          </section>
        </div>

        {v.description ? (
          <section aria-labelledby="about-title" className="variety-about">
            <h2 id="about-title" className="section-title-lg">
              About {label}
            </h2>
            <p className="variety-description">{v.description}</p>
          </section>
        ) : null}

        <p className="variety-report">
          <a href={`/report?variety=${v.slug}`}>Report a problem with this page</a>
        </p>

        {siblings.length ? (
          <section aria-labelledby="more-title" className="variety-siblings">
            <h2 id="more-title" className="section-title-lg">
              More {common.toLowerCase()} varieties
            </h2>
            <div className="variety-siblings-grid">
              <VarietyGrid items={siblings} />
            </div>
            <p className="variety-siblings-all">
              <a href={`/crop/${v.plant.slug}`}>All {proseCommonName(v.plant.commonName)} varieties</a>
            </p>
          </section>
        ) : null}
      </article>
    </>
  );
}
