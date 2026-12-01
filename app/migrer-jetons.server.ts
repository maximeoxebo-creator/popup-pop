import prisma from "~/db.server";

/**
 * Convertit les anciens jetons hors ligne NON expirants en jetons expirants.
 *
 * Le SDK v4 émet des jetons expirants pour toute nouvelle session, mais il garde
 * indéfiniment une session existante sans date d'expiration : elle est
 * « active » à ses yeux. Les boutiques installées avant le passage au SDK v4
 * resteraient donc sur un jeton non expirant, que Shopify refuse à partir du
 * 1er janvier 2027 (retrait de l'App Store et blocage des installations).
 *
 * Méthode officielle « migrer toutes les installations d'un coup » : échange du
 * jeton stocké contre une paire jeton + jeton de rafraîchissement, sans session
 * utilisateur. https://shopify.dev/docs/apps/build/authentication-authorization/migrate-to-expiring-offline-access-tokens
 *
 * - L'ancien jeton devient invalide : on n'écrit en base que si l'échange réussit.
 * - Si la réponse se perd, Shopify renvoie la même paire pendant 7 jours pour le
 *   même ancien jeton : relancer au prochain démarrage suffit.
 * - Ne cible que les sessions hors ligne sans `expires` : une fois migrées, elles
 *   en ont une, donc la fonction ne fait plus rien aux démarrages suivants.
 * - Une erreur sur une boutique (app désinstallée sans webhook reçu, jeton déjà
 *   révoqué) est journalisée et n'empêche pas les autres.
 */
export async function migrerJetonsNonExpirants(): Promise<void> {
  const clientId = process.env.SHOPIFY_API_KEY;
  const clientSecret = process.env.SHOPIFY_API_SECRET;
  if (!clientId || !clientSecret) return;

  const sessions = await prisma.session.findMany({
    where: { isOnline: false, expires: null },
    select: { id: true, shop: true, accessToken: true },
  });
  if (sessions.length === 0) return;

  console.log(`[jetons] ${sessions.length} jeton(s) non expirant(s) à migrer`);
  for (const s of sessions) {
    try {
      const corps = new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
        client_id: clientId,
        client_secret: clientSecret,
        subject_token: s.accessToken,
        subject_token_type: "urn:shopify:params:oauth:token-type:offline-access-token",
        requested_token_type: "urn:shopify:params:oauth:token-type:offline-access-token",
        expiring: "1",
      });
      const rep = await fetch(`https://${s.shop}/admin/oauth/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: corps,
      });
      if (!rep.ok) {
        // Le corps d'erreur de Shopify est court et ne contient pas de secret.
        console.warn(`[jetons] ${s.shop} : échec ${rep.status} ${(await rep.text()).slice(0, 200)}`);
        continue;
      }
      const d = (await rep.json()) as {
        access_token: string;
        expires_in: number;
        refresh_token: string;
        refresh_token_expires_in: number;
        scope?: string;
      };
      const maintenant = Date.now();
      await prisma.session.update({
        where: { id: s.id },
        data: {
          accessToken: d.access_token,
          expires: new Date(maintenant + d.expires_in * 1000),
          refreshToken: d.refresh_token,
          refreshTokenExpires: new Date(maintenant + d.refresh_token_expires_in * 1000),
          ...(d.scope !== undefined ? { scope: d.scope } : {}),
        },
      });
      console.log(`[jetons] ${s.shop} : migré vers un jeton expirant`);
    } catch (e) {
      console.warn(`[jetons] ${s.shop} : erreur ${(e as Error).message}`);
    }
  }
}
