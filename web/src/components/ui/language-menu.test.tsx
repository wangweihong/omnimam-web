import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { i18nReady, languageStorageKey, setLanguagePreference } from "@/i18n";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { TooltipProvider } from "./tooltip";
import { LanguageMenu } from "./language-menu";

describe("LanguageMenu", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
  });

  it("switches the active locale from the global menu", async () => {
    render(<LanguageProvider><TooltipProvider><LanguageMenu /></TooltipProvider></LanguageProvider>);
    fireEvent.pointerDown(screen.getByRole("button", { name: "界面语言" }), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByText("English"));
    await waitFor(() => expect(document.documentElement.lang).toBe("en-US"));
    expect(window.localStorage.getItem(languageStorageKey)).toBe("en-US");
    expect(screen.getByRole("button", { name: "Interface language" })).toBeInTheDocument();
  });
});
