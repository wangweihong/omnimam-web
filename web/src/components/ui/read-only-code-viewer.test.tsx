import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/theme-provider";
import { ReadOnlyCodeViewer } from "./read-only-code-viewer";

describe("ReadOnlyCodeViewer", () => {
  it("uses the resolved application theme for readable syntax colors", async () => {
    render(
      <ThemeProvider defaultTheme="dark" storageKey="read-only-code-viewer-theme">
        <ReadOnlyCodeViewer value={{ input: "source", output: "result" }} label="运行数据" />
      </ThemeProvider>,
    );

    const viewer = screen.getByLabelText("运行数据");
    await waitFor(() => expect(viewer).toHaveAttribute("data-theme", "dark"));
    expect(viewer).toHaveTextContent("input");
    expect(viewer).toHaveTextContent("output");
  });
});
