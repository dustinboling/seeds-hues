import { useData } from "vike-react/useData";
import { AvailabilityBadge } from "../../src/components/AvailabilityBadge";
import { HomeMotifDivider } from "../../src/components/HomeMotifDivider";
import { PodDivider } from "../../src/components/PodDivider";
import { SearchForm } from "../../src/components/SearchForm";
import { ThemeArt } from "../../src/components/ThemeArt";
import { formatFriendlyDate, plural, shortCommonName } from "../../src/lib/format";
import { JsonLd } from "../../src/seo/JsonLd";
import { siteOrganizationJsonLd, websiteJsonLd } from "../../src/seo/jsonld";
import type { Data } from "./+data";

// Exhaustive over the listing events (only first_seen/restocked reach this feed).
const EVENT_LABEL = { first_seen: "Newly listed", restocked: "Restocked", sold_out: "Sold out", gone: "Gone", restored: "Restored" } as const;

/**
 * Home — welcome + feature walkthrough. Hero machinery, coverage line,
 * JSON-LD, and the recent feed port from the crop-grid homepage; the
 * "Browse by crop" section is gone (crops live at /crop) and the page
 * teaches the directory instead: a 3-step learning path, two feature
 * cards, the recent feed as live proof, and the seller invitation.
 * One brief-directed deviation: "We don't sell seed." renders with a
 * straight apostrophe — the brief quotes that exact string as settled
 * copy. Filtered legacy URLs (?season=/?method=) render this same page
 * plus the moved-filters notice strip (Ruling 3).
 */
export default function Page() {
  const { counts, coverage, recent, legacyFilterNotice, noSellerCount } = useData<Data>();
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
        {/* Hero art: above the headline on mobile, right of the headline column on md+ (LCP image). */}
        <div className="home-hero-art">
          <ThemeArt name="hero" priority className="art-frame" />
        </div>
        <div>
          <p className="eyebrow">New to cut flowers · stock as last seen · direct links</p>
          <h1 id="hero-title">Discover cut flowers, and where to get their seed</h1>
          <p className="home-lede">
            This is a directory for discovering cut flower varieties, made especially for people who are starting out.
            It catalogs {plural(counts.varieties, "variety", "varieties")} across {plural(counts.plants, "crop")}, from{" "}
            {plural(counts.sellers, "seller")}. Each variety's page shows who has it, its stock as last seen,
            the date we checked, and a direct link to the seller's shop — and if you already have a name in mind, you
            can search for it by any name it goes by.
          </p>
          <div className="home-search">
            <SearchForm label="Search flower seeds" />
          </div>
          <p className="home-coverage" data-testid="coverage-line">
            {plural(counts.varieties, "variety", "varieties")} cataloged across {plural(counts.plants, "crop")} ·{" "}
            {withSellers} with a seller · {plural(counts.sellers, "seller")} · {plural(counts.listings, "listing")}
            {lastUpdatedFriendly ? ` · updated ${lastUpdatedFriendly}` : ""}
          </p>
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
      {/* C3 — Vine & Pods, Revised (love-in-a-puff) motif for this major break (hero → walkthrough). */}
      <HomeMotifDivider />

      <section aria-labelledby="how-title" className="home-how">
        <h2 id="how-title">New to cut flowers? Start here</h2>
        <ol className="home-how-grid">
          <li className="card">
            <span className="home-step-num">1</span>
            <h3>Start with the basics</h3>
            <p>
              Every bouquet is built the same way. The <strong>focal</strong> flowers are the ones the bouquet is built
              around — the big, eye-catching blooms. The <strong>fillers</strong> are the supporting flowers and
              foliage that fill it out around them. A good starter patch grows both kinds, so the basics are always a
              mix, never a single flower.
            </p>
            <a className="home-section-link tap" href="/crop">
              Browse all crops
            </a>
          </li>
          <li className="card">
            <span className="home-step-num">2</span>
            <h3>See what else you can grow</h3>
            <p>
              Once you know the basics, browse the whole catalog:{" "}
              {plural(counts.varieties, "variety", "varieties")} across {plural(counts.plants, "crop")}. You can narrow
              it by planting class — cool-season kinds are started early and are hardy, warm-season kinds are tender
              and start after frost — and also by sowing method (direct sow or start indoors), life cycle, color, and
              small farms. And if you already have a name in mind, search finds it by any name it goes by.
            </p>
            <a className="home-section-link tap" href="/variety">
              Browse all varieties
            </a>
          </li>
          <li className="card">
            <span className="home-step-num">3</span>
            <h3>See who has it, and buy it at their shop</h3>
            <p>
              When a variety catches your eye, its page brings everything together: every seller who carries it, the
              packet sizes each one lists, its stock state as last seen, and the date we checked.{" "}
              {/* Unescaped on purpose: the brief mandates the exact bytes "We don't sell
                  seed." and React would entity-escape the apostrophe. A raw apostrophe
                  is valid HTML text. */}
              <span dangerouslySetInnerHTML={{ __html: "We don't sell seed." }} /> Every Shop button goes straight to
              the seller's own shop, where you buy it from them.
            </p>
            <a className="home-section-link tap" href="/about/data">
              About the data
            </a>
          </li>
        </ol>
        <p className="home-feature-intro">Two more things, here when you need them:</p>
        <ul className="home-feature-grid">
          <li className="card">
            <h3>Every seller has a shop page</h3>
            <p>
              Each of the {plural(counts.sellers, "seller")} in the directory has a shop page of their own, gathering everything
              they list in one place, with where they are and their notes on ordering.
            </p>
            <a className="home-section-link tap" href="/seller">
              Browse the sellers
            </a>
          </li>
          <li className="card">
            <h3>Waiting for a variety?</h3>
            <p>
              {plural(noSellerCount, "variety", "varieties")} in the catalog have no seller yet, and each of those pages carries a waiting
              list. Join with your email address, and you can add text alerts too. Your alerts start once your contact
              is confirmed, and the first seller to list the variety is the news you'll hear.
            </p>
            <a className="home-section-link tap" href="/variety">
              Browse varieties
            </a>
          </li>
        </ul>
      </section>
      <PodDivider bundle="/ornaments/bundle-cosmos.webp" />

      <section aria-labelledby="recent-title" className="home-section">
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
      </section>
      <PodDivider bundle="/ornaments/bundle-sunflower.webp" />

      <section aria-labelledby="invite-title" className="home-invite">
        <h2 id="invite-title">Sell flower seed? Join the directory</h2>
        <p className="home-invite-text">
          If you sell flower seed in the US — a farm or a seed company, of any size — you can be listed here. Listing
          gives you a shop page of your own, puts your listings beside every other seller of the same varieties, and
          sends buyers straight to your shop to buy from you.
        </p>
        <p className="home-coverage">{plural(counts.sellers, "seller")} are already listed.</p>
        <div className="home-invite-cta">
          <a className="btn btn-primary btn-pill" href="/add-your-farm">
            Add Your Farm
          </a>
        </div>
      </section>
    </>
  );
}
