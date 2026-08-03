import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loginUser, registerUser } = vi.hoisted(() => ({ loginUser: vi.fn(), registerUser: vi.fn() }));

vi.mock("../shared/api/generated/identity-client", () => ({
  login_user: loginUser,
  register_user: registerUser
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
    registerUser.mockReset();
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

  it("uses the released Chinese error copy when the backend fallback is English", async () => {
    loginUser.mockRejectedValue({
      code: "ERR_IDENTITY_INVALID_CREDENTIALS",
      value: 220200,
      message: "The username or password is invalid."
    });
    renderLoginPage();

    fireEvent.change(screen.getByRole("textbox", { name: "用户名或邮箱" }), { target: { value: "demo" } });
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "进入 OmniMAM" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("用户名或密码错误。");
  });
});

describe("LoginPage registration password policy", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
    registerUser.mockReset();
  });

  afterEach(async () => {
    await setLanguagePreference("en-US");
  });

  it.each([
    ["zh-CN", "至少 8 位，且包含小写字母和数字", "注册"],
    ["en-US", "At least 8 characters, including a lowercase letter and a number", "Register"]
  ])("shows the %s password format before registration", async (locale, expected, tabLabel) => {
    await setLanguagePreference(locale as "zh-CN" | "en-US");
    renderLoginPage();
    fireEvent.click(screen.getByRole("tab", { name: tabLabel }));

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("prevents a short registration password from being submitted", async () => {
    renderLoginPage();
    fireEvent.click(screen.getByRole("tab", { name: "注册" }));
    fireEvent.change(screen.getByLabelText("用户名"), { target: { value: "demo" } });
    fireEvent.change(screen.getByLabelText("邮箱"), { target: { value: "demo@example.com" } });
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "short1" } });
    fireEvent.change(screen.getByLabelText("确认密码"), { target: { value: "short1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "创建个人账号" }));

    expect(await screen.findByText("至少 8 位，且包含小写字母和数字")).toBeInTheDocument();
    expect(registerUser).not.toHaveBeenCalled();
  });

  it("localizes a backend password policy error", async () => {
    registerUser.mockRejectedValue({
      code: "ERR_IDENTITY_PASSWORD_POLICY_FAILED",
      value: 220209,
      message: "The password does not satisfy the active security policy."
    });
    renderLoginPage();
    fireEvent.click(screen.getByRole("tab", { name: "注册" }));
    fireEvent.change(screen.getByLabelText("用户名"), { target: { value: "demo" } });
    fireEvent.change(screen.getByLabelText("邮箱"), { target: { value: "demo@example.com" } });
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "password1" } });
    fireEvent.change(screen.getByLabelText("确认密码"), { target: { value: "password1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "创建个人账号" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("密码不符合当前安全策略。");
  });

  it("hides display name and submits the username as display_name", async () => {
    registerUser.mockResolvedValue({
      access_token: "access-token",
      refresh_token: "refresh-token",
      expires_in: 3600,
      first_login_required: false
    });
    renderLoginPage();
    fireEvent.click(screen.getByRole("tab", { name: "注册" }));

    expect(screen.queryByLabelText("显示名称")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("用户名"), { target: { value: "demo-user" } });
    fireEvent.change(screen.getByLabelText("邮箱"), { target: { value: "demo@example.com" } });
    fireEvent.change(screen.getByLabelText("密码"), { target: { value: "password1" } });
    fireEvent.change(screen.getByLabelText("确认密码"), { target: { value: "password1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "创建个人账号" }));

    await waitFor(() => expect(registerUser).toHaveBeenCalledWith({
      username: "demo-user",
      email: "demo@example.com",
      password: "password1",
      display_name: "demo-user"
    }));
  });
});
