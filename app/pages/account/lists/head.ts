import { pageHead } from "../../../src/seo/meta";

/** The /account/lists head tags: the generic surface title, noindex + follow. */
export const listsHead = pageHead({
  title: "Your wishlists",
  description: "Your wishlists on The Flower The Flower Seed Directory: the varieties you’re keeping, in lists you name.",
  path: "/account/lists",
  noindex: true,
  follow: true,
});
