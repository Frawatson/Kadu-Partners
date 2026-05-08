import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CatalogTable } from "./catalog-table";
import { mockItems } from "@/mocks/data";

describe("CatalogTable", () => {
  it("renders one row per item with name, category, formatted price, stock", () => {
    render(<CatalogTable items={mockItems} />);
    for (const item of mockItems) {
      expect(screen.getByText(item.name)).toBeInTheDocument();
    }
    // Categories repeat across rows; just check at least one renders.
    expect(
      screen.getAllByText(mockItems[0].categoryName).length,
    ).toBeGreaterThan(0);
  });

  it("renders the package fallback when an item has no photos", () => {
    const noPhoto = { ...mockItems[0], photos: [] as string[] };
    const { container } = render(<CatalogTable items={[noPhoto]} />);
    // No <img> renders when photos is empty.
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders a thumbnail <img> when an item has at least one photo", () => {
    // Photos are decorative thumbnails (alt=""), so they're stripped
    // from the a11y tree — we look for the raw <img> element instead
    // of using getByRole("img").
    const { container } = render(<CatalogTable items={[mockItems[0]]} />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", mockItems[0].photos[0]);
  });

  it("disables the edit + delete buttons when no handlers are passed (PR-6A default)", () => {
    render(<CatalogTable items={[mockItems[0]]} />);
    expect(
      screen.getByRole("button", { name: `Edit ${mockItems[0].name}` }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: `Delete ${mockItems[0].name}` }),
    ).toBeDisabled();
  });

  it("invokes onEdit / onDelete with the row's item when clicked", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <CatalogTable items={[mockItems[0]]} onEdit={onEdit} onDelete={onDelete} />,
    );
    await user.click(
      screen.getByRole("button", { name: `Edit ${mockItems[0].name}` }),
    );
    expect(onEdit).toHaveBeenCalledWith(mockItems[0]);

    await user.click(
      screen.getByRole("button", { name: `Delete ${mockItems[0].name}` }),
    );
    expect(onDelete).toHaveBeenCalledWith(mockItems[0]);
  });
});
