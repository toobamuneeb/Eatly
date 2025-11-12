import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";
import getAllRestaurantsRoute from "./routes/restaurants/get-all/route";
import syncRestaurantsRoute from "./routes/restaurants/sync/route";
import getAllAdsRoute from "./routes/ads/get-all/route";
import syncAdsRoute from "./routes/ads/sync/route";

export const appRouter = createTRPCRouter({
  example: createTRPCRouter({
    hi: hiRoute,
  }),
  restaurants: createTRPCRouter({
    getAll: getAllRestaurantsRoute,
    sync: syncRestaurantsRoute,
  }),
  ads: createTRPCRouter({
    getAll: getAllAdsRoute,
    sync: syncAdsRoute,
  }),
});

export type AppRouter = typeof appRouter;
