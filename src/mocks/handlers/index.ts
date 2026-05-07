import { authHandlers } from "./auth";
import { catalogHandlers } from "./catalog";
import { dashboardHandlers } from "./dashboard";
import { ordersHandlers } from "./orders";
import { partnerHandlers } from "./partner";
import { reviewsHandlers } from "./reviews";
import { settingsHandlers } from "./settings";
import { storesHandlers } from "./stores";
import { walletHandlers } from "./wallet";

export const handlers = [
  ...authHandlers,
  ...partnerHandlers,
  ...dashboardHandlers,
  ...storesHandlers,
  ...ordersHandlers,
  ...catalogHandlers,
  ...walletHandlers,
  ...reviewsHandlers,
  ...settingsHandlers,
];
