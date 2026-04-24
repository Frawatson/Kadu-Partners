/**
 * Vitest setup — extends expect with @testing-library/jest-dom matchers
 * and stubs MSW before each test.
 */

import "@testing-library/jest-dom";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});
