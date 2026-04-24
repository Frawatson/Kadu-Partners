import { authHandlers } from "./auth";
import { dashboardHandlers } from "./dashboard";
import { catalogHandlers } from "./catalog";
import { orderHandlers } from "./orders";
import { walletHandlers } from "./wallet";

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...catalogHandlers,
  ...orderHandlers,
  ...walletHandlers,
];
