import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ThemeProvider, useTheme } from "./theme-provider";

function ThemeHarness() {
  const { setTheme } = useTheme();

  return (
    <>
      <button type="button" onClick={() => setTheme("light")}>Light</button>
      <button type="button" onClick={() => setTheme("dark")}>Dark</button>
    </>
  );
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
    delete document.documentElement.dataset.theme;
  });

  it("keeps the theme class and data-theme attribute in sync", async () => {
    render(
      <ThemeProvider defaultTheme="light" storageKey="theme-provider-test">
        <ThemeHarness />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(document.documentElement).toHaveClass("light");
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
    });

    fireEvent.click(screen.getByRole("button", { name: "Dark" }));

    await waitFor(() => {
      expect(document.documentElement).toHaveClass("dark");
      expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    });

    fireEvent.click(screen.getByRole("button", { name: "Light" }));

    await waitFor(() => {
      expect(document.documentElement).toHaveClass("light");
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
    });
  });

  it("migrates the legacy preference to the Demo storage key", async () => {
    window.localStorage.setItem("omnimam-ui-theme", "dark");

    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );

    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-theme", "dark"));
    expect(window.localStorage.getItem("omnimam-theme")).toBe("dark");
  });
});
