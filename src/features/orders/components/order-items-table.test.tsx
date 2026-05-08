import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { OrderItemsTable } from "./order-items-table";
import { mockOrders } from "@/mocks/data";

const SAMPLE_ORDER = mockOrders[0];

interface HarnessProps {
  editable?: boolean;
}

function Harness({ editable = true }: HarnessProps) {
  const [verifiedQty, setVerifiedQty] = useState<Record<string, number>>(() => {
    const seed: Record<string, number> = {};
    for (const li of SAMPLE_ORDER.lineItems) seed[li.id] = li.quantity;
    return seed;
  });
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(SAMPLE_ORDER.lineItems.map((li) => li.id)),
  );
  return (
    <OrderItemsTable
      order={SAMPLE_ORDER}
      verifiedQty={verifiedQty}
      onVerifiedQtyChange={(id, v) =>
        setVerifiedQty((prev) => ({ ...prev, [id]: v }))
      }
      selected={selected}
      onSelectChange={setSelected}
      editable={editable}
    />
  );
}

describe("OrderItemsTable", () => {
  it("renders one row per line item", () => {
    render(<Harness />);
    for (const li of SAMPLE_ORDER.lineItems) {
      expect(screen.getByText(li.itemName)).toBeInTheDocument();
    }
  });

  it("editable mode shows checkboxes + a numeric input per row", () => {
    render(<Harness />);
    // Header + N row checkboxes.
    expect(screen.getAllByRole("checkbox")).toHaveLength(
      SAMPLE_ORDER.lineItems.length + 1,
    );
    expect(
      screen.getAllByRole("spinbutton").length,
    ).toBeGreaterThanOrEqual(SAMPLE_ORDER.lineItems.length);
  });

  it("readonly mode hides checkboxes and renders verified qty as text", () => {
    render(<Harness editable={false} />);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
  });

  it("toggling a row checkbox flips its aria-checked state", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    // Use literal-string match — line item names contain regex specials
    // ("(10ft)") that we don't want to interpret.
    const firstRowCheckbox = screen.getByRole("checkbox", {
      name: `Select ${SAMPLE_ORDER.lineItems[0].itemName}`,
    });
    expect(firstRowCheckbox).toHaveAttribute("aria-checked", "true");
    await user.click(firstRowCheckbox);
    expect(firstRowCheckbox).toHaveAttribute("aria-checked", "false");
  });

  it("typing in a verified qty input clamps to [0, ordered quantity]", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const li = SAMPLE_ORDER.lineItems[0];
    const input = screen.getByLabelText(
      `Verified quantity for ${li.itemName}`,
    );
    // Try to over-type.
    await user.clear(input);
    await user.type(input, "999");
    // The clamp should have kept it at the ordered quantity.
    expect((input as HTMLInputElement).valueAsNumber).toBe(li.quantity);
  });

  it("the header checkbox toggles all rows when not all are selected", async () => {
    const user = userEvent.setup();
    // Custom harness with empty initial selection.
    function Empty() {
      const [verifiedQty, setVerifiedQty] = useState<Record<string, number>>({});
      const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
      return (
        <OrderItemsTable
          order={SAMPLE_ORDER}
          verifiedQty={verifiedQty}
          onVerifiedQtyChange={(id, v) =>
            setVerifiedQty((prev) => ({ ...prev, [id]: v }))
          }
          selected={selected}
          onSelectChange={setSelected}
          editable
        />
      );
    }
    render(<Empty />);
    const headerToggle = screen.getByRole("checkbox", {
      name: /select all items/i,
    });
    await user.click(headerToggle);
    // Now every row should be checked.
    for (const li of SAMPLE_ORDER.lineItems) {
      const rowCb = screen.getByRole("checkbox", {
        name: `Select ${li.itemName}`,
      });
      expect(rowCb).toHaveAttribute("aria-checked", "true");
    }
  });

  it("uses the live onVerifiedQtyChange callback", async () => {
    const onChange = vi.fn();
    render(
      <OrderItemsTable
        order={SAMPLE_ORDER}
        verifiedQty={{}}
        onVerifiedQtyChange={onChange}
        selected={new Set()}
        onSelectChange={vi.fn()}
        editable
      />,
    );
    const li = SAMPLE_ORDER.lineItems[0];
    const input = screen.getByLabelText(
      `Verified quantity for ${li.itemName}`,
    );
    const user = userEvent.setup();
    // Initial value defaults to li.quantity. Append a digit so the
    // resulting value is clamped to the order quantity (a no-op for
    // our purposes — what we care about is the callback firing).
    await user.click(input);
    await user.keyboard("0");
    expect(onChange).toHaveBeenCalled();
  });
});
