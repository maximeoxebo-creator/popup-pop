import type { Config } from "@react-router/dev/config";

export default {
  // Rendu serveur, comme sous Remix. Les routes sont déclarées dans
  // app/routes.ts.
  ssr: true,
  // Anti-CSRF de React Router 7 : une action n'est acceptée que si l'en-tête
  // Origin correspond à l'URL de la requête. Derrière Cloudflare et le proxy
  // de Coolify, react-router-serve voit la requête en http alors que le
  // navigateur envoie Origin en https : sans cette liste, tout enregistrement
  // depuis l'admin est refusé en 400 « Bad Request ».
  // *.trycloudflare.com : tunnel de `shopify app dev`.
  allowedActionOrigins: ["popup-pop.zeppelin-apps.com", "*.trycloudflare.com"],
} satisfies Config;
