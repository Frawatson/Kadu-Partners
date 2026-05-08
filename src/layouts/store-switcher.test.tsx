/**
 * Store Switcher dropdown — opening, selecting, and the empty-state
 * fallback. Doesn't exercise the full keyboard nav (cursor focus
 * effects are flaky in jsdom); see the e2e suite for that.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StoreSwitcher } from "./store-switcher";
import { useLocationStore } from "@/stores/location.store";
import { mockLocations } from "@/mocks/data";

function renderSwitcher(fallback = "Select a store") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StoreSwitcher fallbackLabel={fallback} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const initialState = useLocationStore.getState();

beforeEach(() => {
  useLocationStore.setState({
    ...initialState,
    locations: mockLocations,
    activeLocationId: mockLocations[0].id,
  });
});

afterEach(() => {
  useLocationStore.setState(initialState);
});

describe("StoreSwitcher", () => {
  it("renders the active store name in the trigger", () => {
    renderSwitcher();
    expect(
      screen.getByRole("button", {
        name: new RegExp(mockLocations[0].name, "i"),
      }),
    ).toBeInTheDocument();
  });

  it("falls back to fallbackLabel when no active location is set", () => {
    useLocationStore.setState({
      ...initialState,
      locations: [],
      activeLocationId: null,
    });
    renderSwitcher("My Shop");
    expect(
      screen.getByRole("button", { name: /Active store: My Shop/i }),
    ).toBeInTheDocument();
  });

  it("opens the menu and lists every location with the active one marked", async () => {
    const user = userEvent.setup();
    renderSwitcher();
    const trigger = screen.getByRole("button", {
      name: new RegExp(mockLocations[0].name, "i"),
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const menu = screen.getByRole("menu", { name: /stores/i });
    expect(menu).toBeInTheDocument();

    const items = screen.getAllByRole("menuitemradio");
    expect(items).toHaveLength(mockLocations.length);
    expect(items[0]).toHaveAttribute("aria-checked", "true");
    expect(items[1]).toHaveAttribute("aria-checked", "false");

    expect(
      screen.getByRole("menuitem", { name: /add store/i }),
    ).toBeInTheDocument();
  });

  it("switches the active location when another option is selected", async () => {
    const user = userEvent.setup();
    renderSwitcher();
    await user.click(
      screen.getByRole("button", {
        name: new RegExp(mockLocations[0].name, "i"),
      }),
    );

    const items = screen.getAllByRole("menuitemradio");
    await user.click(items[1]); // pick the second store

    expect(useLocationStore.getState().activeLocationId).toBe(
      mockLocations[1].id,
    );
  });

  it("shows the empty-state copy when there are no locations", async () => {
    useLocationStore.setState({
      ...initialState,
      locations: [],
      activeLocationId: null,
    });
    const user = userEvent.setup();
    renderSwitcher();
    await user.click(screen.getByRole("button"));
    expect(screen.getByText(/no stores yet/i)).toBeInTheDocument();
    // Add Store CTA stays visible.
    expect(
      screen.getByRole("menuitem", { name: /add store/i }),
    ).toBeInTheDocument();
  });
});
