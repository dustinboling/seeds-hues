import { useData } from "vike-react/useData";
import { AvailabilityBadge } from "../../src/components/AvailabilityBadge";
import { HomeGarden } from "../../src/components/home/HomeGarden";
import { PodDivider } from "../../src/components/PodDivider";
import { SearchForm } from "../../src/components/SearchForm";
import { formatFriendlyDate, plural, shortCommonName } from "../../src/lib/format";
import { JsonLd } from "../../src/seo/JsonLd";
import { siteOrganizationJsonLd, websiteJsonLd } from "../../src/seo/jsonld";
import type { Data } from "./+data";
import { HOME_HERO_IMAGE_URL, HOME_HERO_SOURCES } from "./head";

// Exhaustive over the listing events (only first_seen/restocked reach this feed).
const EVENT_LABEL = { first_seen: "Newly listed", restocked: "Restocked", sold_out: "Sold out", gone: "Gone", restored: "Restored" } as const;

/**
 * Home — "The Cutting Garden": the panorama painting carries the headline,
 * lede, search, and catalog stat chips over a bottom-weighted gradient;
 * below it the bouquet-role tiles link to the role hub pages, season
 * panels carry live crop counts, and the bottom row pairs the recent feed
 * with the "We don't sell seed." note. Filtered legacy URLs (?season=/
 * ?method=) render this same page plus the moved-filters notice strip
 * (Ruling 3).
 */
export default function Page() {
  const { counts, recent, crops, legacyFilterNotice, noSellerCount } = useData<Data>();

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={siteOrganizationJsonLd()} />
      <section aria-labelledby="hero-title" className="home-hero">
        {/* The Cutting Garden panorama: the LCP candidate — eager, high
            priority, intrinsic dimensions, and the section's reserved
            min-height box means nothing shifts on load. Every screen gets
            a sized copy (HOME_HERO_SOURCES); src is the full original. */}
        <picture>
          {HOME_HERO_SOURCES.map((source) => (
            <source key={source.media} media={source.media} type="image/jpeg" srcSet={source.srcSet} sizes={source.sizes} />
          ))}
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
        </picture>
        <div className="home-hero-overlay" aria-hidden="true" />
        <div className="home-hero-content">
          <h1 id="hero-title">Discover cut flowers, and where to get their seed</h1>
          <p className="home-lede">
            Learn what goes into a bouquet, find what grows in your zone, and see who sells the seed — especially for
            people starting out. Every variety page shows stock as last seen and a direct link to the seller's shop.
          </p>
          <div className="home-search">
            {/* The full placeholder clips mid-word at phone width inside the
                hero pill; the narrow variant keeps it whole there. */}
            <SearchForm label="Search flower seeds" placeholderNarrow="Variety or Latin name…" />
          </div>
          {/* The three stat chips are links to the index pages (Dustin,
              2026-12-22); "Stock as last seen" is a note, not a stat, and
              stays unlinked. */}
          <ul className="home-stat-chips" aria-label="Catalog at a glance">
            <li>
              <a href="/variety">{plural(counts.varieties, "variety", "varieties")}</a>
            </li>
            <li>
              <a href="/crop">{plural(counts.plants, "crop")}</a>
            </li>
            <li>
              <a href="/seller">
                {counts.sellers} US {counts.sellers === 1 ? "seller" : "sellers"}
              </a>
            </li>
            <li>Stock as last seen</li>
          </ul>
        </div>
      </section>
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
      <HomeGarden crops={crops} />
      <PodDivider bundle="/ornaments/bundle-sunflower-clear-v1.png" transparent />

      <section aria-labelledby="recent-title" className="home-bottom">
        <div className="home-bottom-grid">
          <div className="home-recent">
            <h2 id="recent-title">Recently restocked and newly listed</h2>
            {recent.length === 0 ? (
              <p className="home-crop-count">Nothing new yet.</p>
            ) : (
              <ul className="recent-list">
                {recent.slice(0, 4).map((r) => (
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
