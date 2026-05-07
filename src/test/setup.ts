/**
 * Vitest setup — extends `expect` with @testing-library/jest-dom matchers,
 * isolates localStorage between specs, and clears mocks.
 */

import "@testing-library/jest-dom";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});
