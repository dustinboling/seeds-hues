import { formatFriendlyDate } from "../../lib/format";
import type { ApiBuyerReviews, ApiReviewQuote, ApiReviewSourceRow } from "../../data/types";

const STAR = "M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9Z";

/** Five stars, filled to the rating (fractional fill via a clip). Decorative: the parent labels it. */
function Stars({ value }: { value: number }) {
  const pct = `${Math.max(0, Math.min(5, value)) * 20}%`;
  const row = (cls: string) => (
    <span className={`imported-stars-row ${cls}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={STAR} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
  return (
    <span className="imported-stars" aria-hidden="true">
      {row("imported-stars-base")}
      <span className="imported-stars-fill" style={{ width: pct }}>
        {row("imported-stars-value")}
      </span>
    </span>
  );
}

const SOURCE_NAMES: Record<ApiReviewSourceRow["source"], string> = {
  Google: "Google",
  DavesGarden: "Dave's Garden Watchdog",
  BBB: "BBB",
};

function SourceRow({ row }: { row: ApiReviewSourceRow }) {
  const name = SOURCE_NAMES[row.source];
  const checked = formatFriendlyDate(row.checkedDate);
  if (row.source === "Google" && row.score !== null) {
    const value = row.score.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    return (
      <div className="buyers-say-source">
        <p className="buyers-say-row">
          <span role="img" aria-label={`Rated ${value} out of 5`} className="buyers-say-score">
            <span aria-hidden="true" className="buyers-say-value">
              {value}
            </span>
            <Stars value={row.score} />
          </span>
          <span className="buyers-say-count">
            from {(row.reviewCount ?? 0).toLocaleString("en-US")} {row.reviewCount === 1 ? "review" : "reviews"} on Google
          </span>
        </p>
        <p className="buyers-say-meta">
          <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
            Read all on Google
          </a>
          {checked ? <> · checked {checked}</> : null}
        </p>
      </div>
    );
  }
  if (row.source === "DavesGarden" && row.score !== null) {
    const tallies = [
      row.positiveCount !== null ? `${row.positiveCount.toLocaleString("en-US")} positive` : null,
      row.neutralCount !== null ? `${row.neutralCount.toLocaleString("en-US")} neutral` : null,
      row.negativeCount !== null ? `${row.negativeCount.toLocaleString("en-US")} negative` : null,
    ].filter(Boolean);
    return (
      <div className="buyers-say-source">
        <p className="buyers-say-row">
          <span className="buyers-say-value">{row.score}% positive</span>
          <span className="buyers-say-count">
            from {(row.reviewCount ?? 0).toLocaleString("en-US")} ratings{tallies.length ? ` (${tallies.join(" · ")})` : ""} on {name}
          </span>
        </p>
        <p className="buyers-say-meta">
          <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
            Read all on Dave&apos;s Garden
          </a>
          {checked ? <> · checked {checked}</> : null}
        </p>
      </div>
    );
  }
  return null;
}

function Quote({ quote }: { quote: ApiReviewQuote }) {
  const date = formatFriendlyDate(quote.reviewDate);
  const sourceLabel = quote.source === "Google" ? "Google" : "Dave's Garden Watchdog";
  return (
    <figure className="buyers-say-quote">
      <blockquote className="buyers-say-quote-text">{quote.text}</blockquote>
      <figcaption className="buyers-say-quote-by">
        {quote.authorPhotoUrl ? (
          // Google requires the author's avatar beside their name when one is provided.
          <img className="buyers-say-avatar" src={quote.authorPhotoUrl} alt="" width="20" height="20" loading="lazy" />
        ) : null}
        <span>
          — {quote.author},{" "}
          <a href={quote.linkUrl} target="_blank" rel="noopener noreferrer">
            {sourceLabel} review
          </a>
          {date ? <>, {date}</> : null}
          {quote.ratingWord ? <> · rated {quote.ratingWord.toLowerCase()}</> : null}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * "What buyers say": third-party review evidence in one bordered panel, kept
 * apart from our own rating (which stays "Not yet rated") and out of our
 * structured data. One row per source with that source's own score, count,
 * checked date, and link — scores are never blended. The API enforces the
 * honest rule (quotes only from sources clearing the threshold, ≤3 per
 * seller); a source below it arrives with an empty quote list and renders
 * score/count/link only. BBB is a link-only "Also on" line.
 */
export function BuyerReviewsPanel({ reviews }: { reviews: ApiBuyerReviews }) {
  const latestChecked = reviews.sources.reduce<string | null>(
    (max, s) => (max === null || s.checkedDate > max ? s.checkedDate : max),
    null,
  );
  const checkedLabel = formatFriendlyDate(latestChecked);
  const scored = reviews.sources.filter((s) => s.source !== "BBB");
  const bbb = reviews.sources.filter((s) => s.source === "BBB");
  return (
    <section aria-labelledby="seller-buyers-say" className="card buyers-say">
      <h2 id="seller-buyers-say" className="buyers-say-heading">
        What buyers say
      </h2>
      <p className="buyers-say-note">
        Ratings and quotes from public review sites{checkedLabel ? <>, checked {checkedLabel}</> : null}. We pick a few specific
        reviews; the scores beside them are each site&apos;s full picture.
      </p>
      {scored.map((row) => (
        <div key={row.source}>
          <SourceRow row={row} />
          {reviews.quotes
            .filter((q) => q.source === row.source)
            .map((q) => (
              <Quote key={`${q.source}-${q.author}-${q.reviewDate ?? ""}`} quote={q} />
            ))}
        </div>
      ))}
      {bbb.length ? (
        <p className="buyers-say-also">
          Also on:{" "}
          {bbb.map((row, i) => (
            <span key={row.source}>
              {i > 0 ? ", " : null}
              <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                BBB
              </a>
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
}
