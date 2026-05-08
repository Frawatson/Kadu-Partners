/**
 * AddEditProductDialog unit tests — covers the form state seeding,
 * validation, and submit payload shape. Photo-upload integration is
 * exercised through the page-level integration test in
 * catalog-page.test.tsx (which has MSW wired up).
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AddEditProductDialog,
  isFormValid,
  parsePriceToCents,
  type FormValues,
} from "./add-edit-product-dialog";
import { mockCategories, mockItems } from "@/mocks/data";

interface HarnessProps {
  onSubmit?: (payload: unknown) => void;
  mode?: "add" | "edit";
  initialOpen?: boolean;
  errorMessage?: string;
}

function Harness({
  onSubmit = vi.fn(),
  mode = "add",
  initialOpen = true,
  errorMessage,
}: HarnessProps) {
  const [open, setOpen] = useState(initialOpen);
  const initial = mode === "edit" ? mockItems[0] : undefined;
  return (
    <AddEditProductDialog
      open={open}
      onOpenChange={setOpen}
      mode={mode}
      initial={initial}
      categories={mockCategories}
      isPending={false}
      errorMessage={errorMessage}
      onSubmit={onSubmit}
    />
  );
}

describe("AddEditProductDialog", () => {
  it("opens with the 'Add Product' title and empty fields in add mode", () => {
    render(<Harness mode="add" />);
    expect(
      screen.getByRole("dialog", { name: /add product/i }),
    ).toBeInTheDocument();
    expect((screen.getByLabelText(/item name/i) as HTMLInputElement).value).toBe(
      "",
    );
    expect((screen.getByLabelText(/^price$/i) as HTMLInputElement).value).toBe(
      "",
    );
  });

  it("opens with the 'Edit Product' title and pre-filled fields in edit mode", () => {
    render(<Harness mode="edit" />);
    expect(
      screen.getByRole("dialog", { name: /edit product/i }),
    ).toBeInTheDocument();
    const item = mockItems[0];
    expect(
      (screen.getByLabelText(/item name/i) as HTMLInputElement).value,
    ).toBe(item.name);
    expect(
      (screen.getByLabelText(/^price$/i) as HTMLInputElement).value,
    ).toBe((item.price / 100).toFixed(2));
    expect(
      (screen.getByLabelText(/^stock$/i) as HTMLInputElement).value,
    ).toBe(String(item.stockQuantity));
    expect(
      (screen.getByLabelText(/category/i) as HTMLSelectElement).value,
    ).toBe(item.categoryId);
  });

  it("disables Save until the form is valid", async () => {
    const user = userEvent.setup();
    render(<Harness mode="add" />);
    const save = screen.getByRole("button", { name: /save/i });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText(/item name/i), "PVC Pipe");
    await user.type(screen.getByLabelText(/^price$/i), "12.50");
    await user.type(screen.getByLabelText(/^stock$/i), "20");
    await user.selectOptions(
      screen.getByLabelText(/category/i),
      mockCategories[0].id,
    );

    expect(save).not.toBeDisabled();
  });

  it("submits the right payload in add mode with cents-converted price", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness mode="add" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/item name/i), "PVC Pipe");
    await user.type(screen.getByLabelText(/^price$/i), "$12.50");
    await user.type(screen.getByLabelText(/^stock$/i), "45");
    await user.selectOptions(
      screen.getByLabelText(/category/i),
      mockCategories[0].id,
    );

    await user.click(screen.getByRole("button", { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      name: "PVC Pipe",
      categoryId: mockCategories[0].id,
      price: 1250,
      stockQuantity: 45,
      photos: [],
    });
  });

  it("submits the patch shape in edit mode", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness mode="edit" onSubmit={onSubmit} />);

    // Tweak the name field.
    const name = screen.getByLabelText(/item name/i) as HTMLInputElement;
    await user.clear(name);
    await user.type(name, "Renamed Product");

    await user.click(screen.getByRole("button", { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.name).toBe("Renamed Product");
    expect(payload.categoryId).toBe(mockItems[0].categoryId);
    expect(payload.price).toBe(mockItems[0].price);
    expect(payload.stockQuantity).toBe(mockItems[0].stockQuantity);
    // Photos array is preserved from the initial item.
    expect(payload.photos).toEqual(mockItems[0].photos);
  });

  it("renders a server error message when one is passed", () => {
    render(<Harness errorMessage="Server said no." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Server said no.");
  });

  it("Cancel button closes the dialog", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("parsePriceToCents", () => {
  it("returns 0 for empty input", () => {
    expect(parsePriceToCents("")).toBe(0);
    expect(parsePriceToCents("  ")).toBe(0);
  });
  it("parses plain decimals", () => {
    expect(parsePriceToCents("3.50")).toBe(350);
    expect(parsePriceToCents("12.5")).toBe(1250);
  });
  it("strips $ + commas + whitespace", () => {
    expect(parsePriceToCents("$1,280.50")).toBe(128050);
    expect(parsePriceToCents("  $12.00  ")).toBe(1200);
  });
  it("rounds to nearest cent", () => {
    expect(parsePriceToCents("3.499")).toBe(350);
    expect(parsePriceToCents("3.501")).toBe(350);
  });
  it("returns 0 for unparseable garbage", () => {
    expect(parsePriceToCents("abc")).toBe(0);
    expect(parsePriceToCents("-")).toBe(0);
  });
});

describe("isFormValid", () => {
  const base: FormValues = {
    name: "X",
    price: "1.00",
    stock: "1",
    categoryId: "cat-001",
    photos: [],
  };
  it("accepts a fully-filled valid form", () => {
    expect(isFormValid(base)).toBe(true);
  });
  it("rejects an empty name", () => {
    expect(isFormValid({ ...base, name: " " })).toBe(false);
  });
  it("rejects empty category", () => {
    expect(isFormValid({ ...base, categoryId: "" })).toBe(false);
  });
  it("rejects empty price", () => {
    expect(isFormValid({ ...base, price: "" })).toBe(false);
  });
  it("rejects non-numeric price garbage", () => {
    expect(isFormValid({ ...base, price: "abc" })).toBe(false);
    expect(isFormValid({ ...base, price: "$$$" })).toBe(false);
  });
  it("accepts price of $0 (free items allowed)", () => {
    expect(isFormValid({ ...base, price: "0" })).toBe(true);
    expect(isFormValid({ ...base, price: "0.00" })).toBe(true);
  });
  it("rejects empty stock", () => {
    expect(isFormValid({ ...base, stock: "" })).toBe(false);
  });
  it("rejects negative stock", () => {
    expect(isFormValid({ ...base, stock: "-3" })).toBe(false);
  });
  it("rejects non-numeric stock", () => {
    expect(isFormValid({ ...base, stock: "abc" })).toBe(false);
  });
});
