import { type RouteConfig } from "@remix-run/route-config";
import { flatRoutes } from "@remix-run/fs-routes";

// Routes déduites des fichiers de app/routes, comme avant le flag
// v3_routeConfig. Ce fichier est repris tel quel par React Router 7
// (avec les paquets @react-router/*).
export default flatRoutes({
  ignoredRouteFiles: ["**/.*"],
}) satisfies RouteConfig;
