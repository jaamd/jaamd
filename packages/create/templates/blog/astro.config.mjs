import site from "@jaamd/site";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The public URL: the feed and the sitemap need it.
  // site: "https://example.com",
  integrations: [
    site({
      title: "__SITE_TITLE__",
      blog: {},
    }),
  ],
});
