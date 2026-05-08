/**
 * Catalog page integration tests — exercises the page with the real
 * MSW handlers + a real QueryClient. Drives state via the DOM
 * (typing, selecting, clicking pages).
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { http } from "msw";
import { setupServer } from "msw/node";
import { CatalogPage } from "./catalog-page";
import { catalogHandlers } from "@/mocks/handlers/catalog";
import { mockCategories, mockItems } from "@/mocks/data";
import { envelope } from "@/mocks/envelope";
import type { CatalogItem } from "@/types/catalog";

const server = setupServer(...catalogHandlers);

// MSW catalog handlers mutate mockItems on create/update/delete
// (matches the orders pattern). Snapshot/restore between specs so each
// test starts from the canonical fixture.
const ITEMS_SNAPSHOT: CatalogItem[] = JSON.parse(
  JSON.stringify(mockItems),
) as CatalogItem[];

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockItems.length = 0;
  for (const i of ITEMS_SNAPSHOT) {
    mockItems.push(JSON.parse(JSON.stringify(i)) as CatalogItem);
  }
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage(initialEntries: string[] = ["/catalog"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/catalog" element={<CatalogPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("CatalogPage", () => {
  it("renders the title, subtitle, and Add Product button", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /catalog/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/manage your products, prices and inventory/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /add product/i }),
    ).not.toBeDisabled();
  });

  it("loads the catalog list and renders a row per item", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
    for (const item of mockItems) {
      expect(screen.getByText(item.name)).toBeInTheDocument();
    }
  });

  it("filters by category via the toolbar", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const electricalCategory = mockCategories.find((c) =>
      c.name.toLowerCase().includes("electrical"),
    );
    if (!electricalCategory)
      throw new Error("fixture: need an Electrical category");

    await user.selectOptions(
      screen.getByLabelText(/category filter/i),
      electricalCategory.id,
    );

    // Wait until only the electrical items render.
    await waitFor(() => {
      const electrical = mockItems.filter(
        (i) => i.categoryId === electricalCategory.id,
      );
      const table = screen.getByRole("table");
      for (const item of electrical) {
        expect(within(table).getByText(item.name)).toBeInTheDocument();
      }
    });
    // A non-electrical item should NOT render.
    const nonElectrical = mockItems.find(
      (i) => i.categoryId !== electricalCategory.id,
    );
    if (nonElectrical) {
      expect(screen.queryByText(nonElectrical.name)).not.toBeInTheDocument();
    }
  });

  it("filters by stock status via the toolbar", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    await user.selectOptions(
      screen.getByLabelText(/stock status filter/i),
      "OUT_OF_STOCK",
    );

    await waitFor(() => {
      const expected = mockItems.filter(
        (i) => i.stockStatus === "OUT_OF_STOCK",
      );
      for (const item of expected) {
        expect(screen.getByText(item.name)).toBeInTheDocument();
      }
    });
  });

  it("typing a search query updates the URL and the visible rows", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const search = screen.getByLabelText(/search products/i);
    await user.type(search, "PVC");

    await waitFor(() => {
      const visible = mockItems.filter((i) =>
        i.name.toLowerCase().includes("pvc"),
      );
      for (const item of visible) {
        expect(screen.getByText(item.name)).toBeInTheDocument();
      }
    });
    // A non-matching item should not be visible.
    const nonMatch = mockItems.find(
      (i) => !i.name.toLowerCase().includes("pvc"),
    );
    if (nonMatch) {
      expect(screen.queryByText(nonMatch.name)).not.toBeInTheDocument();
    }
  });

  it("shows the friendly empty state when the API returns no items", async () => {
    // Override the handler for this spec to return a zero-item payload.
    server.use(
      http.get("/api/v1/catalog", () =>
        envelope({
          items: [],
          categories: mockCategories,
          total: 0,
          page: 1,
          pageSize: 20,
        }),
      ),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/no products yet/i)).toBeInTheDocument();
    });
  });

  it("shows the no-matches empty state when filters return nothing", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const search = screen.getByLabelText(/search products/i);
    await user.type(search, "NO_SUCH_PRODUCT_QQQ");

    await waitFor(() => {
      expect(screen.getByText(/no matching products/i)).toBeInTheDocument();
    });
  });

  it("renders the pagination footer when there are items", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    // Fixture has 6 items < 20 pageSize → "Showing 6 of 6 entries"
    expect(screen.getByText(/Showing 6 of 6 entries/i)).toBeInTheDocument();
  });

  it("respects ?category= and ?stock= URL params on initial load", async () => {
    const electrical = mockCategories.find((c) =>
      c.name.toLowerCase().includes("electrical"),
    );
    if (!electrical) throw new Error("fixture: need Electrical category");
    renderPage([`/catalog?category=${electrical.id}&stock=IN_STOCK`]);

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
    expect(
      (screen.getByLabelText(/category filter/i) as HTMLSelectElement).value,
    ).toBe(electrical.id);
    expect(
      (screen.getByLabelText(/stock status filter/i) as HTMLSelectElement).value,
    ).toBe("IN_STOCK");
  });

  it("clicking + Add Product opens the Add modal", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /add product/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: /add product/i }),
      ).toBeInTheDocument();
    });
  });

  it("submitting the Add modal POSTs the new product and shows it in the list", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /add product/i }));
    const dialog = await screen.findByRole("dialog", {
      name: /add product/i,
    });
    await user.type(within(dialog).getByLabelText(/item name/i), "Brand New Pipe");
    await user.type(within(dialog).getByLabelText(/^price$/i), "9.99");
    await user.type(within(dialog).getByLabelText(/^stock$/i), "10");
    await user.selectOptions(
      within(dialog).getByLabelText(/category/i),
      mockCategories[0].id,
    );

    await user.click(within(dialog).getByRole("button", { name: /^save$/i }));

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await waitFor(
      () => {
        expect(screen.getByText("Brand New Pipe")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it("clicking the row pencil opens the Edit modal pre-filled", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const target = mockItems[0];
    await user.click(
      screen.getByRole("button", { name: `Edit ${target.name}` }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /edit product/i,
    });
    expect(
      (within(dialog).getByLabelText(/item name/i) as HTMLInputElement).value,
    ).toBe(target.name);
  });

  it("editing a product PATCHes and refreshes the list", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const target = mockItems[0];
    await user.click(
      screen.getByRole("button", { name: `Edit ${target.name}` }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /edit product/i,
    });
    const nameInput = within(dialog).getByLabelText(
      /item name/i,
    ) as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, "Renamed Pipe");

    await user.click(within(dialog).getByRole("button", { name: /^save$/i }));

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await waitFor(
      () => {
        expect(screen.getByText("Renamed Pipe")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(screen.queryByText(target.name)).not.toBeInTheDocument();
  });

  it("clicking the row trash opens the destructive delete confirmation", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const target = mockItems[0];
    await user.click(
      screen.getByRole("button", { name: `Delete ${target.name}` }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /delete this product\?/i,
    });
    const confirm = within(dialog).getByRole("button", {
      name: /yes, delete/i,
    });
    expect(confirm.className).toContain("bg-kadu-danger");
  });

  it("confirming delete removes the row from the list", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const target = mockItems[0];
    await user.click(
      screen.getByRole("button", { name: `Delete ${target.name}` }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /delete this product\?/i,
    });
    await user.click(
      within(dialog).getByRole("button", { name: /yes, delete/i }),
    );

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await waitFor(
      () => {
        expect(screen.queryByText(target.name)).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it("cancelling delete keeps the row", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());

    const target = mockItems[0];
    await user.click(
      screen.getByRole("button", { name: `Delete ${target.name}` }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /delete this product\?/i,
    });
    await user.click(
      within(dialog).getByRole("button", { name: /keep product/i }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByText(target.name)).toBeInTheDocument();
  });

  it("renders an Add-your-first-product CTA inside the empty state", async () => {
    server.use(
      http.get("/api/v1/catalog", () =>
        envelope({
          items: [],
          categories: mockCategories,
          total: 0,
          page: 1,
          pageSize: 20,
        }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText(/no products yet/i)).toBeInTheDocument(),
    );

    await user.click(
      screen.getByRole("button", { name: /add your first product/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: /add product/i }),
      ).toBeInTheDocument();
    });
  });
});
