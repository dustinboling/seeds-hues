import { useData } from "vike-react/useData";
import { AvailabilityBadge } from "../../src/components/AvailabilityBadge";
import { HomeGarden } from "../../src/components/home/HomeGarden";
import { HomeMotifDivider } from "../../src/components/HomeMotifDivider";
import { PodDivider } from "../../src/components/PodDivider";
import { SearchForm } from "../../src/components/SearchForm";
import { formatFriendlyDate, plural, shortCommonName } from "../../src/lib/format";
import { JsonLd } from "../../src/seo/JsonLd";
import { siteOrganizationJsonLd, websiteJsonLd } from "../../src/seo/jsonld";
import type { Data } from "./+data";
import { HOME_HERO_IMAGE_URL } from "./head";

// Exhaustive over the listing events (only first_seen/restocked reach this feed).
const EVENT_LABEL = { first_seen: "Newly listed", restocked: "Restocked", sold_out: "Sold out", gone: "Gone", restored: "Restored" } as const;

/**
 * Home — "The Cutting Garden": the panorama painting carries the headline,
 * lede, search, and catalog stat chips over a bottom-weighted gradient;
 * below it the bouquet-role cards filter the crop grid in place, season
 * panels carry live crop counts, and the bottom row pairs the recent feed
 * with the "We don't sell seed." note. Filtered legacy URLs (?season=/
 * ?method=) render this same page plus the moved-filters notice strip
 * (Ruling 3).
 */
export default function Page() {
  const { counts, coverage, recent, crops, legacyFilterNotice, noSellerCount } = useData<Data>();
  const withSellers = coverage.reduce((n, c) => n + c.varieties_with_sellers, 0);
  // Index access, not `.at(-1)`: Array.prototype.at is missing in Safari 13.
  const updatedDates = coverage.map((c) => c.last_updated).filter((d): d is string => Boolean(d)).sort();
  const lastUpdated = updatedDates.length > 0 ? updatedDates[updatedDates.length - 1]! : null;
  const lastUpdatedFriendly = formatFriendlyDate(lastUpdated);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={siteOrganizationJsonLd()} />
      <section aria-labelledby="hero-title" className="home-hero">
        {/* The Cutting Garden panorama, direct media URL (never lib/images): the
            LCP candidate — eager, high priority, intrinsic dimensions, and the
            section's reserved min-height box means nothing shifts on load. */}
        <img
          className="home-hero-img"
          src={HOME_HERO_IMAGE_URL}
          alt=""
          width={2736}
          height={912}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        <div className="home-hero-overlay" aria-hidden="true" />
        <div className="home-hero-content">
          <h1 id="hero-title">Discover cut flowers, and where to get their seed</h1>
          <p className="home-lede">
            A directory for discovering cut flower varieties — especially for people starting out. Every variety page
            shows who has it, the packet sizes they list, stock as last seen, and a direct link to the seller's shop.
          </p>
          <div className="home-search">
            <SearchForm label="Search flower seeds" />
          </div>
          <ul className="home-stat-chips" aria-label="Catalog at a glance">
            <li>{plural(counts.varieties, "variety", "varieties")}</li>
            <li>{plural(counts.plants, "crop")}</li>
            <li>
              {counts.sellers} US {counts.sellers === 1 ? "seller" : "sellers"}
            </li>
            <li>Stock as last seen</li>
          </ul>
        </div>
      </section>
      <p className="home-coverage" data-testid="coverage-line">
        {plural(counts.varieties, "variety", "varieties")} cataloged across {plural(counts.plants, "crop")} ·{" "}
        {withSellers} with a seller · {plural(counts.sellers, "seller")} · {plural(counts.listings, "listing")}
        {lastUpdatedFriendly ? ` · updated ${lastUpdatedFriendly}` : ""}
      </p>
      {legacyFilterNotice ? (
        <section className="home-notice">
          <p>
            This link came with a filter: <strong>{legacyFilterNotice.filterNames}</strong>. Browsing crops by season
            and sowing method now lives with the full variety browse, where the same filters narrow every variety in
            the directory.
          </p>
          <div className="home-notice-links">
            <a className="btn btn-secondary" href={legacyFilterNotice.href}>
              Browse varieties with this filter
            </a>
            <a className="home-notice-link tap" href="/crop">
              Browse all crops
            </a>
          </div>
        </section>
      ) : null}
      {/* C3 — Vine & Pods, Revised (love-in-a-puff) motif for this major break (hero → bouquet roles). */}
      <HomeMotifDivider />
      <HomeGarden crops={crops} plants={counts.plants} />
      <PodDivider bundle="/ornaments/bundle-sunflower.webp" />

      <section aria-labelledby="recent-title" className="home-bottom">
        <div className="home-bottom-grid">
          <div className="home-recent">
            <h2 id="recent-title">Recently restocked and newly listed</h2>
            {recent.length === 0 ? (
              <p className="home-crop-count">Nothing new yet.</p>
            ) : (
              <ul className="recent-list">
                {recent.map((r) => (
                  <li key={`${r.listing.id}-${r.at}-${r.event}`}>
                    <span>
                      <a href={`/variety/${r.listing.variety.slug}`} className="recent-variety-link">
                        {r.listing.variety.varietyName} {shortCommonName(r.listing.variety.plant.commonName).toLowerCase()}
                      </a>{" "}
                      <span className="recent-context">
                        at <a href={`/seller/${r.listing.seller.slug}`}>{r.listing.seller.name}</a> · {EVENT_LABEL[r.event]}{" "}
                        {formatFriendlyDate(r.at)}
                      </span>
                    </span>
                    <AvailabilityBadge value={r.listing.availability} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <section aria-labelledby="home-note-title" className="home-note">
            {/* Unescaped on purpose: the exact bytes "We don't sell seed." with a
                straight apostrophe are settled copy, and React would entity-escape
                it. A raw apostrophe is valid HTML text. */}
            <h2 id="home-note-title">
              <span dangerouslySetInnerHTML={{ __html: "We don't sell seed." }} />
            </h2>
            <p>
              Every Shop button goes straight to the seller's own shop, where you buy it from them. Each of the{" "}
              {plural(counts.sellers, "seller")} in the directory has a shop page of their own.
            </p>
            <p>
              <a className="home-note-link tap" href="/seller">
                Browse the sellers →
              </a>
            </p>
          </section>
        </div>
        <p className="home-waitlist">
          {noSellerCount === 1 ? "1 variety has" : `${noSellerCount} varieties have`} no seller yet — each of those
          pages carries a waiting list, with email and optional text alerts.{" "}
          <a href="/variety">Browse varieties</a>
        </p>
      </section>
    </>
  );
}
