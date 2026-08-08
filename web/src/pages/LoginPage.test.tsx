import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loginStart, loginFinish, registerStart, registerFinish, opaqueStartLogin, opaqueFinishLogin, opaqueStartRegistration, opaqueFinishRegistration } = vi.hoisted(() => ({
  loginStart: vi.fn(), loginFinish: vi.fn(), registerStart: vi.fn(), registerFinish: vi.fn(),
  opaqueStartLogin: vi.fn(), opaqueFinishLogin: vi.fn(), opaqueStartRegistration: vi.fn(), opaqueFinishRegistration: vi.fn()
}));

vi.mock("../shared/api/generated/identity-client", () => ({
  login_start: loginStart,
  login_finish: loginFinish,
  register_start: registerStart,
  register_finish: registerFinish
}));

vi.mock("../shared/auth/opaque", () => ({
  startLogin: opaqueStartLogin,
  finishLogin: opaqueFinishLogin,
  startRegistration: opaqueStartRegistration,
  finishRegistration: opaqueFinishRegistration,
  clearState: vi.fn()
}));

import { ThemeProvider } from "../components/theme-provider";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui";
import { i18nReady, setLanguagePreference } from "../i18n";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { LoginPage } from "./LoginPage";

afterEach(cleanup);

function renderLoginPage(onAuthenticated?: () => void) {
  return render(
    <ThemeProvider defaultTheme="light" storageKey="login-page-test-theme">
      <LanguageProvider>
        <ToastProvider>
          <TooltipProvider>
            <MemoryRouter>
              <LoginPage onAuthenticated={onAuthenticated} />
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
    loginStart.mockReset();
    loginFinish.mockReset();
    registerStart.mockReset();
    registerFinish.mockReset();
    opaqueStartLogin.mockReset();
    opaqueFinishLogin.mockReset();
    opaqueStartRegistration.mockReset();
    opaqueFinishRegistration.mockReset();
    registerStart.mockResolvedValue({ exchange_id: "exchange-1", registration_response: "registration-response" });
    registerStart.mockResolvedValue({ exchange_id: "exchange-1", registration_response: "registration-response" });
    opaqueStartLogin.mockResolvedValue({ state: { value: "login-state" }, ke1: "ke1" });
    opaqueFinishLogin.mockResolvedValue({ finishLoginRequest: "ke3" });
    opaqueStartRegistration.mockResolvedValue({ state: { value: "registration-state" }, registrationRequest: "registration-request" });
    opaqueFinishRegistration.mockResolvedValue({ registrationRecord: "registration-record" });
    loginStart.mockRejectedValue({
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

  it("renders the complete OmniMAM brand lockup", () => {
    renderLoginPage();

    expect(screen.getByRole("img", { name: "OmniMAM Creative Intelligence Studio" })).toBeInTheDocument();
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
    loginStart.mockRejectedValue({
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
    registerStart.mockReset();
    registerFinish.mockReset();
    opaqueStartRegistration.mockReset();
    opaqueFinishRegistration.mockReset();
    registerStart.mockResolvedValue({ exchange_id: "exchange-1", registration_response: "registration-response" });
    opaqueStartRegistration.mockResolvedValue({ state: { value: "registration-state" }, registrationRequest: "registration-request" });
    opaqueFinishRegistration.mockResolvedValue({ registrationRecord: "registration-record" });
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

  it.each([
    ["zh-CN", "注册", "提交个人账号注册信息，系统将按当前注册策略处理。"],
    ["en-US", "Register", "Submit your personal account details. The current registration policy determines the next step."]
  ])("does not assume an approval policy in the %s registration description", async (locale, tabLabel, expected) => {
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
    expect(registerStart).not.toHaveBeenCalled();
  });

  it("localizes a backend password policy error", async () => {
    registerStart.mockRejectedValue({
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
    registerFinish.mockResolvedValue({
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

    await waitFor(() => expect(registerStart).toHaveBeenCalledWith({
      username: "demo-user", email: "demo@example.com", display_name: "demo-user", registration_request: "registration-request"
    }));
  });

  it("keeps a pending registration unauthenticated", async () => {
    await setLanguagePreference("en-US");
    localStorage.removeItem("omnimam-auth-session");
    sessionStorage.removeItem("omnimam-auth-session");
    registerFinish.mockResolvedValue({
      registration_application_id: "registration-1",
      user_id: "user-1",
      status: "PENDING",
      submitted_at: "2026-08-03T00:00:00Z"
    });
    const onAuthenticated = vi.fn();
    renderLoginPage(onAuthenticated);
    fireEvent.click(screen.getByRole("tab", { name: "Register" }));
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "pending-user" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "pending@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password1" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "password1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    const pendingMessages = await screen.findAllByText("Registration submitted and pending administrator approval.");
    expect(pendingMessages.length).toBeGreaterThan(0);
    expect(onAuthenticated).not.toHaveBeenCalled();
    expect(localStorage.getItem("omnimam-auth-session")).toBeNull();
    expect(sessionStorage.getItem("omnimam-auth-session")).toBeNull();
  });
});
