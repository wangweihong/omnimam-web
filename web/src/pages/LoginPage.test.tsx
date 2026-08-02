import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loginUser } = vi.hoisted(() => ({ loginUser: vi.fn() }));

vi.mock("../shared/api/generated/identity-client", () => ({
  login_user: loginUser,
  register_user: vi.fn()
}));

import { ThemeProvider } from "../components/theme-provider";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui";
import { i18nReady, setLanguagePreference } from "../i18n";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { LoginPage } from "./LoginPage";

afterEach(cleanup);

function renderLoginPage() {
  return render(
    <ThemeProvider defaultTheme="light" storageKey="login-page-test-theme">
      <LanguageProvider>
        <ToastProvider>
          <TooltipProvider>
            <MemoryRouter>
              <LoginPage />
            </MemoryRouter>
          </TooltipProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>,
  );
}

describe("LoginPage request errors", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
    loginUser.mockReset();
    loginUser.mockRejectedValue({
      code: "ERR_IDENTITY_INVALID_CREDENTIALS",
      message: "server fallback",
      messages: {
        "zh-CN": "用户名或密码错误。",
        "en-US": "The username or password is invalid."
      }
    });
  });

  afterEach(async () => {
    await setLanguagePreference("en-US");
  });

  it.each([
    ["zh-CN", "用户名或邮箱", "密码", "进入 OmniMAM", "用户名或密码错误。"],
    ["en-US", "Username or email", "Password", "Enter OmniMAM", "The username or password is invalid."]
  ])("renders the %s login error", async (locale, identityLabel, passwordLabel, buttonLabel, expected) => {
    await setLanguagePreference(locale as "zh-CN" | "en-US");
    renderLoginPage();

    fireEvent.change(screen.getByRole("textbox", { name: identityLabel }), { target: { value: "demo" } });
    fireEvent.change(screen.getByLabelText(passwordLabel), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: buttonLabel }));

    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  });
});
