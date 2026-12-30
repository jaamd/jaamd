import site from "@jaamd/site";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The public URL: llms.txt and the sitemap need it.
  // site: "https://example.com",
  integrations: [
    site({
      title: "__SITE_TITLE__",
      nav: [{ label: "Docs", href: "/docs/" }],
      docs: { routeBase: "/docs" },
    }),
  ],
});
