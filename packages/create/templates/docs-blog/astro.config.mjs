import site from "@jaamd/site";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The public URL: the feed, llms.txt and the sitemap need it.
  // site: "https://example.com",
  integrations: [
    site({
      title: "__SITE_TITLE__",
      nav: [
        { label: "Docs", href: "/" },
        { label: "Blog", href: "/blog/" },
      ],
      docs: {},
      blog: { routeBase: "/blog" },
    }),
  ],
});
