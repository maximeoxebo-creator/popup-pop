import { type RouteConfig } from "@react-router/dev/routes";
import { flatRoutes } from "@react-router/fs-routes";

// Routes déduites des fichiers de app/routes, comme sous Remix.
export default flatRoutes({
  ignoredRouteFiles: ["**/.*"],
}) satisfies RouteConfig;
