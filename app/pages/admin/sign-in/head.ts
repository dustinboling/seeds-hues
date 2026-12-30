import { pageHead } from "../../../src/seo/meta";

/** The /admin/sign-in head tags (ported from v2 metadata): noindex + nofollow. */
export const adminSignInHead = pageHead({
  title: "Admin sign-in",
  description: "The admin opens through Cloudflare Access.",
  path: "/admin/sign-in",
  noindex: true,
  follow: false,
});
