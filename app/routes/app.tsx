import type { LoaderFunctionArgs } from "react-router";
import { Link, Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { AppProvider as PolarisAppProvider } from "@shopify/polaris";
import polarisTranslations from "@shopify/polaris/locales/en.json";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import shopify from "~/shopify.server";
import prisma, { withDbRetry } from "~/db.server";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, redirect } = await shopify.authenticate.admin(request);

  const shop = session.shop;
  const shopHandle = shop.replace('.myshopify.com', '');
  const appHandle = 'popup-pop';

  // Vérifier si le marchand a déjà des settings en DB
  // Si non → première visite → rediriger vers la page de pricing
  const settings = await withDbRetry(() =>
    prisma.popupSettings.findUnique({ where: { shop } })
  );

  if (!settings) {
    return redirect(
      `https://admin.shopify.com/store/${shopHandle}/charges/${appHandle}/pricing_plans`,
      { target: "_top" }
    );
  }

  const apiKey = process.env.SHOPIFY_API_KEY || "";
  return { apiKey };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    // L'AppProvider de @shopify/shopify-app-react-router ne charge plus que
    // App Bridge et les Polaris Web Components. Les pages de l'admin restent
    // en Polaris React : son fournisseur (traductions, thème) est donc posé
    // ici, comme le faisait l'AppProvider de shopify-app-remix.
    <AppProvider apiKey={apiKey}>
      <PolarisAppProvider i18n={polarisTranslations}>
        <NavMenu>
          <Link to="/app">Accueil</Link>
        </NavMenu>
        <Outlet />
      </PolarisAppProvider>
    </AppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = boundary.headers;
