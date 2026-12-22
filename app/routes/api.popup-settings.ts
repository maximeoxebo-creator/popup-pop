import type { LoaderFunctionArgs } from "@remix-run/node";
import prisma, { withDbRetry } from "~/db.server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");

  if (!shop) {
    return Response.json({ error: "Shop required" }, { status: 400, headers: corsHeaders });
  }

  // Route appelée par le storefront : c'est souvent elle qui tombe sur une base
  // endormie, aucune session Shopify n'ayant réveillé Neon en amont.
  const settings = await withDbRetry(() =>
    prisma.popupSettings.findUnique({ where: { shop } })
  );

  if (!settings || !settings.isActive) {
    return Response.json({ active: false }, { headers: corsHeaders });
  }

  // Route de ressource appelée par la vitrine : elle garde une vraie réponse
  // JSON, avec ses en-têtes CORS, hors du format du single fetch.
  return Response.json({
    active:       true,
    title:        settings.title,
    message:      settings.message,
    buttonText:   settings.buttonText,
    textAlign:    settings.textAlign,
    titleSize:    settings.titleSize,
    messageSize:  settings.messageSize,
    titleColor:   settings.titleColor,
    messageColor: settings.messageColor,
    fontFamily:   settings.fontFamily,
    liquidGlass:      settings.liquidGlass,
    glassGradient:    (settings as any).glassGradient ?? false,
    promoCode:        (settings as any).promoCode ?? "",
    colorStart:       settings.colorStart,
    colorEnd:         settings.colorEnd,
    buttonTextColor:  settings.buttonTextColor,
  }, { headers: corsHeaders });
};
