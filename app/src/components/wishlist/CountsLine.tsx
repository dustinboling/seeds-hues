/**
 * The C-14 counts line (list page, index card, account row): "{n}
 * varieties · {r} ready to order" with the ready segment emphasized —
 * except n=0, which renders the single segment "0 varieties" (Q-12), and
 * r=0, whose ready segment stays unemphasized. One component so the three
 * surfaces can never teach different readings of the same number.
 */
export function CountsLine({ n, ready }: { n: number; ready: number }) {
  const varieties = n === 1 ? "1 variety" : `${n} varieties`;
  if (n === 0) return <>{varieties}</>;
  return (
    <>
      {varieties} ·{" "}
      {ready > 0 ? <span className="wishlist-ready">{`${ready} ready to order`}</span> : `${ready} ready to order`}
    </>
  );
}
