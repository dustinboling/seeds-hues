/**
 * Shared wishlist test matchers: the C-14 counts line splits across
 * elements (the ready segment takes its emphasis span), so exact-string
 * queries need a cross-element matcher.
 */

/** Match an element whose full textContent equals the expected string. */
export function textIs(expected: string) {
  return (_content: string, element: Element | null): boolean => element?.textContent === expected;
}

/**
 * Find by exact textContent. jsdom's accessible-name computation is
 * layout-blind: it drops the inter-inline spaces (the sr-only pattern's
 * leading spaces) that real browsers preserve via layout, so composed
 * control names ("Remove X from this list", "View X", toggles) cannot be
 * queried by computed name here. textContent is layout-independent and
 * exact; Quinn's ADA-7 audits the announced names in browsers.
 */
export function withText<T extends HTMLElement>(elements: T[], text: string): T {
  const found = elements.find((el) => el.textContent === text);
  if (!found) throw new Error(`no element with textContent ${JSON.stringify(text)}`);
  return found;
}
