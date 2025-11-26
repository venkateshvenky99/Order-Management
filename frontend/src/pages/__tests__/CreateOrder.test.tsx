// src/pages/__tests__/CreateOrder.test.tsx
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import CreateOrder from "../CreateOrder";

// Mock the client module used by CreateOrder.tsx
jest.mock("../../api/client", () => ({
  getJSON: jest.fn(),
  postJSON: jest.fn(),
}));

import { getJSON, postJSON } from "../../api/client";

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("CreateOrder Page (component-level)", () => {
  const orgsMock = [
    { orgid: "org-1", orgname: "Org One" },
    { orgid: "org-2", orgname: "Org Two" },
  ];
  const productsMock = [
    { _id: "prod-1", productname: "Widget" },
    { _id: "prod-2", productname: "Gadget" },
  ];

  const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

  beforeEach(() => {
    jest.clearAllMocks();

    (getJSON as jest.Mock).mockImplementation(async (url: string) => {
      if (url === "/api/orgs") return orgsMock;
      if (url === "/api/products") return productsMock;
      return [];
    });

    (postJSON as jest.Mock).mockResolvedValue({ success: true });

    // ensure no auth token present
    localStorage.removeItem("orgToken");

    // IMPORTANT: pre-populate localStorage.orgid so the component selects an initial org
    // This makes tests consistent with the behavior that prefers a stored org id.
    localStorage.setItem("orgid", orgsMock[0].orgid);
  });

  afterAll(() => {
    // restore console.error
    (consoleErrorSpy as jest.SpyInstance).mockRestore();
  });

  test("initial load: orgs & products are loaded and defaults set", async () => {
    renderWithRouter(<CreateOrder />);

    await waitFor(() => expect(getJSON).toHaveBeenCalledTimes(2));

    const comboboxes = screen.getAllByRole("combobox");
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);

    const [orgSelect, productSelect] = [
      comboboxes[0] as HTMLSelectElement,
      comboboxes[1] as HTMLSelectElement,
    ];

    await waitFor(() => {
      expect(orgSelect.value).toBe(orgsMock[0].orgid);
      expect(productSelect.value).toBe(productsMock[0]._id);
    });
  });

  test("validation: shows error when organization not selected", async () => {
    renderWithRouter(<CreateOrder />);
    await waitFor(() => expect(getJSON).toHaveBeenCalledTimes(2));

    const comboboxes = screen.getAllByRole("combobox");
    const orgSelect = comboboxes[0] as HTMLSelectElement;
    const productSelect = comboboxes[1] as HTMLSelectElement;

    // set org to empty and keep product valid
    fireEvent.change(orgSelect, { target: { value: "" } });
    fireEvent.change(productSelect, { target: { value: productsMock[0]._id } });

    const qtyInput = screen.getByRole("textbox") as HTMLInputElement;
    fireEvent.change(qtyInput, { target: { value: "5" } });

    fireEvent.click(screen.getByRole("button", { name: /submit order/i }));

    expect(await screen.findByText("Please select an organization")).toBeInTheDocument();
    expect(postJSON).not.toHaveBeenCalled();
  });

  test("validation: shows error when quantity is zero", async () => {
    renderWithRouter(<CreateOrder />);
    await waitFor(() => expect(getJSON).toHaveBeenCalledTimes(2));

    const comboboxes = screen.getAllByRole("combobox");
    const orgSelect = comboboxes[0] as HTMLSelectElement;
    const productSelect = comboboxes[1] as HTMLSelectElement;

    // valid org/product
    fireEvent.change(orgSelect, { target: { value: orgsMock[0].orgid } });
    fireEvent.change(productSelect, { target: { value: productsMock[0]._id } });

    const qtyInput = screen.getByRole("textbox") as HTMLInputElement;
    fireEvent.change(qtyInput, { target: { value: "0" } });

    fireEvent.click(screen.getByRole("button", { name: /submit order/i }));

    expect(await screen.findByText("Please enter a valid quantity (at least 1)")).toBeInTheDocument();
    expect(postJSON).not.toHaveBeenCalled();
  });

  test("successful submit: calls postJSON with expected payload", async () => {
    (postJSON as jest.Mock).mockResolvedValue({ success: true });

    renderWithRouter(<CreateOrder />);
    await waitFor(() => expect(getJSON).toHaveBeenCalledTimes(2));

    const comboboxes = screen.getAllByRole("combobox");
    const orgSelect = comboboxes[0] as HTMLSelectElement;
    const productSelect = comboboxes[1] as HTMLSelectElement;

    // synchronously set desired values
    fireEvent.change(orgSelect, { target: { value: orgsMock[1].orgid } });
    fireEvent.change(productSelect, { target: { value: productsMock[1]._id } });

    // assert selects changed
    expect(orgSelect.value).toBe(orgsMock[1].orgid);
    expect(productSelect.value).toBe(productsMock[1]._id);

    const qtyInput = screen.getByRole("textbox") as HTMLInputElement;
    fireEvent.change(qtyInput, { target: { value: "3" } });

    expect(qtyInput.value).toBe("3");

    // submit
    fireEvent.click(screen.getByRole("button", { name: /submit order/i }));

    // wait and assert API call
    await waitFor(() => {
      expect(postJSON).toHaveBeenCalledTimes(1);
      expect(postJSON).toHaveBeenCalledWith("/api/orders", {
        orgid: orgsMock[1].orgid,
        productid: productsMock[1]._id,
        quantity: 3,
      });
    });

    // success message shown
    expect(await screen.findByText("Order created successfully")).toBeInTheDocument();
  });

  test("friendly failure: shows error when postJSON rejects", async () => {
    (postJSON as jest.Mock).mockRejectedValue(new Error("Network"));

    renderWithRouter(<CreateOrder />);
    await waitFor(() => expect(getJSON).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole("button", { name: /submit order/i }));

    expect(await screen.findByText("Create order failed. Please check your inputs and try again.")).toBeInTheDocument();
  });
});
