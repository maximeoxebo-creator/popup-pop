import type { Config } from "@react-router/dev/config";

// Rendu serveur, comme sous Remix. Les routes sont déclarées dans
// app/routes.ts.
export default {
  ssr: true,
} satisfies Config;
