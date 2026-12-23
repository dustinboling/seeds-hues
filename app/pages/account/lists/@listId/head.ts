import { pageHead } from "../../../../src/seo/meta";

/**
 * The /account/lists/{listId} head tags: the generic surface title —
 * never the visitor's list name — noindex + follow. The canonical is
 * the route pattern (per-list canonicals would mint unindexed URLs).
 */
export const listDetailHead = pageHead({
  title: "Your wishlists",
  description: "One of your wishlists on The Flower The Flower Seed Directory: who sells each variety you saved, and who has it in stock now.",
  path: "/account/lists",
  noindex: true,
  follow: true,
});
