import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LanguageProvider, useLanguage } from "./LanguageProvider";
import { i18nReady, setLanguagePreference } from ".";

function LanguageProbe() {
  const { locale, preference } = useLanguage();
  return <output>{preference}:{locale}</output>;
}

describe("LanguageProvider", () => {
  const originalLanguages = Object.getOwnPropertyDescriptor(navigator, "languages");

  beforeEach(async () => {
    await i18nReady;
    Object.defineProperty(navigator, "languages", { configurable: true, value: ["zh-CN"] });
    await setLanguagePreference("system");
  });

  afterEach(async () => {
    if (originalLanguages) Object.defineProperty(navigator, "languages", originalLanguages);
    await setLanguagePreference("en-US");
  });

  it("tracks system language changes when the preference follows the system", async () => {
    render(<LanguageProvider><LanguageProbe /></LanguageProvider>);
    expect(screen.getByText("system:zh-CN")).toBeInTheDocument();

    Object.defineProperty(navigator, "languages", { configurable: true, value: ["en-US"] });
    await act(async () => window.dispatchEvent(new Event("languagechange")));

    await waitFor(() => expect(screen.getByText("system:en-US")).toBeInTheDocument());
    expect(document.documentElement.lang).toBe("en-US");
  });
});
