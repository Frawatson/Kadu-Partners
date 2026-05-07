import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KaduPillSelect, type KaduPillSelectOption } from "./kadu-pill-select";

const ROLES: readonly KaduPillSelectOption[] = [
  { value: "OWNER", label: "Owner" },
  { value: "MANAGER", label: "Manager" },
];

describe("KaduPillSelect", () => {
  it("renders the placeholder when value is empty", () => {
    render(
      <KaduPillSelect
        id="role"
        label="Role"
        placeholder="Role"
        options={ROLES}
        value=""
        onValueChange={() => {}}
      />,
    );

    // The visually-hidden label drives accessible name.
    const select = screen.getByLabelText("Role");
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue("");
  });

  it("renders every supplied option", () => {
    render(
      <KaduPillSelect
        id="role"
        label="Role"
        placeholder="Role"
        options={ROLES}
        value=""
        onValueChange={() => {}}
      />,
    );

    // The placeholder <option> uses `hidden` so it's removed from the
    // accessibility tree by design — we don't assert it via role here.
    expect(screen.getByRole("option", { name: "Owner" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Manager" })).toBeInTheDocument();
  });

  it("fires onValueChange with the new value when the user selects an option", async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(
      <KaduPillSelect
        id="role"
        label="Role"
        placeholder="Role"
        options={ROLES}
        value=""
        onValueChange={handle}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Role"), "MANAGER");
    expect(handle).toHaveBeenCalledWith("MANAGER");
  });

  it("forwards native onChange alongside onValueChange", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    const handleValue = vi.fn();
    render(
      <KaduPillSelect
        id="role"
        label="Role"
        placeholder="Role"
        options={ROLES}
        value=""
        onChange={handleChange}
        onValueChange={handleValue}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Role"), "OWNER");
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleValue).toHaveBeenCalledWith("OWNER");
  });
});
