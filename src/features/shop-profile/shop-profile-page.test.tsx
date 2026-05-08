/**
 * Shop Profile smoke tests — verify each section renders the active
 * store's data and that the page falls back to a loading state when
 * no active store is in the location store.
 */

import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ShopProfilePage } from "./shop-profile-page";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { mockLocations, mockPartner } from "@/mocks/data";

function renderWithProviders() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ShopProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const initialAuthState = useAuthStore.getState();
const initialLocationState = useLocationStore.getState();

beforeEach(() => {
  useAuthStore.setState({ ...initialAuthState, partner: mockPartner });
  useLocationStore.setState({
    ...initialLocationState,
    locations: mockLocations,
    activeLocationId: mockLocations[0].id,
  });
});

afterEach(() => {
  useAuthStore.setState(initialAuthState);
  useLocationStore.setState(initialLocationState);
});

describe("ShopProfilePage", () => {
  it("shows a loading state when no active store is hydrated", () => {
    useLocationStore.setState({
      ...initialLocationState,
      locations: [],
      activeLocationId: null,
    });
    renderWithProviders();
    expect(screen.getByText(/Loading shop/i)).toBeInTheDocument();
  });

  it("renders the active store's name in the page header", () => {
    renderWithProviders();
    // The Page Header renders the store name as an <h1>.
    expect(
      screen.getByRole("heading", { level: 1, name: mockLocations[0].name }),
    ).toBeInTheDocument();
  });

  it("renders all six sections", () => {
    renderWithProviders();
    expect(
      screen.getByRole("heading", { name: /Business Information/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Contact Information/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Business Location/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Business Hours/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Storefront Photos/i }),
    ).toBeInTheDocument();
  });

  it("renders the LIVE toggle reflecting the active store's shopEnabled state", () => {
    renderWithProviders();
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("displays the contact-person field from the active store", () => {
    renderWithProviders();
    expect(
      screen.getByText(mockLocations[0].contactPerson as string),
    ).toBeInTheDocument();
  });

  it("displays the address line 1 from the active store", () => {
    renderWithProviders();
    expect(
      screen.getByText(mockLocations[0].address.line1),
    ).toBeInTheDocument();
  });
});
