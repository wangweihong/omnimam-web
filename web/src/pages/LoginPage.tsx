import { cloneElement, useId, useState, type ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { login_finish, login_start, register_finish, register_start, type AuthResponse, type ErrorResponse, type PendingRegistrationResponse } from "../shared/api/generated/identity-client";
import { storeAuthSession } from "../shared/auth/session";
import { clearState, finishLogin, finishRegistration, startLogin, startRegistration } from "../shared/auth/opaque";
import { useLanguage } from "../i18n/LanguageProvider";
import { getLocalizedErrorMessage, translate as i18nText } from "../i18n";
import { useToast } from "../components/ToastViewport";
import { Button, Checkbox, Input, Label, LanguageMenu } from "../components/ui";
import { ModeToggle } from "../components/mode-toggle";
import brandMark from "../assets/brand/omnimam-mark.webp";
import brandWordmark from "../assets/brand/omnimam-wordmark.webp";
import styles from "./LoginPage.module.css";

type Mode = "login" | "register";

const loginSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1),
  remember: z.boolean()
});

const registerSchema = z.object({
  username: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string()
    .min(8, i18nText("auth.passwordPolicy", {}, "identity"))
    .regex(/[a-z]/, i18nText("auth.passwordPolicy", {}, "identity"))
    .regex(/[0-9]/, i18nText("auth.passwordPolicy", {}, "identity")),
  confirm_password: z.string().min(1),
  terms: z.boolean().refine((value) => value, "")
}).refine((values) => values.password === values.confirm_password, {
  path: ["confirm_password"],
  message: i18nText("auth.passwordMismatch", {}, "identity")
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function LoginPage({ onAuthenticated }: { onAuthenticated?: () => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { locale } = useLanguage();
  const [mode, setMode] = useState<Mode>("login");
  const [requestError, setRequestError] = useState<unknown>(null);
  const [registrationPending, setRegistrationPending] = useState(false);
  const loginForm = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { login: "", password: "", remember: false } });
  const registerForm = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { username: "", email: "", password: "", confirm_password: "", terms: false } });

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setRequestError(null);
    setRegistrationPending(false);
  }

  async function submitLogin(values: LoginValues) {
    setRequestError(null);
    let state: { value: string } | null = null;
    try {
      const started = await startLogin(values.password);
      state = started.state;
      const startResponse = await login_start({ login: values.login, ke1: started.ke1, client_id: "omnimam-web", device_info: navigator.userAgent });
      if (!("ke2" in startResponse)) throw startResponse;
      const result = await finishLogin(started.state, startResponse.ke2, values.password);
      state = null;
      if (!result) throw new Error("OPAQUE login failed");
      const response = await login_finish({ exchange_id: startResponse.exchange_id, ke3: result.finishLoginRequest });
      const auth = unwrapAuth(response);
      storeAuthSession({ accessToken: auth.access_token, refreshToken: auth.refresh_token, expiresIn: auth.expires_in, remember: values.remember });
      toast.success(i18nText("auth.loginSuccess", {}, "identity"));
      onAuthenticated?.();
      navigate(auth.first_login_required ? "/identity/profile?firstLogin=1" : "/dashboard", { replace: true });
    } catch (error) {
      clearState(state);
      setRequestError(error);
    }
  }

  async function submitRegister(values: RegisterValues) {
    setRequestError(null);
    setRegistrationPending(false);
    let state: { value: string } | null = null;
    try {
      const started = await startRegistration(values.password);
      state = started.state;
      const startResponse = await register_start({ username: values.username, email: values.email, display_name: values.username, registration_request: started.registrationRequest });
      if (!("registration_response" in startResponse)) throw startResponse;
      const result = await finishRegistration(started.state, startResponse.registration_response, values.password);
      state = null;
      const response = await register_finish({ exchange_id: startResponse.exchange_id, registration_record: result.registrationRecord });
      if (isPendingRegistration(response)) {
        setRegistrationPending(true);
        toast.info(i18nText("auth.registrationPending", {}, "identity"));
        registerForm.reset();
        return;
      }
      const auth = unwrapAuth(response);
      storeAuthSession({ accessToken: auth.access_token, refreshToken: auth.refresh_token, expiresIn: auth.expires_in, remember: true });
      toast.success(i18nText("auth.registerSuccess", {}, "identity"));
      onAuthenticated?.();
      navigate(auth.first_login_required ? "/identity/profile?firstLogin=1" : "/dashboard", { replace: true });
    } catch (error) {
      setRequestError(error);
    }
  }

  return (
    <main className={styles.root} data-locale={locale}>
      <div className={styles.utility}>
        <LanguageMenu />
        <ModeToggle />
      </div>
      <div className={styles.shell}>
        <section className={styles.brandStage} aria-label="OmniMAM">
          <div className={styles.brandLockup}>
            <img className={styles.brandMark} src={brandMark} alt="" aria-hidden="true" />
            <div className={styles.brandWordmark}>
              <img src={brandWordmark} alt="OmniMAM" />
              <span>Creative Intelligence Studio</span>
            </div>
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>{i18nText("brand.kicker", {}, "identity")}</p>
            <h1 dangerouslySetInnerHTML={{ __html: i18nText("brand.hero", {}, "identity") }} />
            <p>{i18nText("brand.heroDesc", {}, "identity")}</p>
          </div>
          <div className={styles.nodeFlow} aria-hidden="true">
            <div className={styles.node}><strong>{i18nText("brand.idea", {}, "identity")}</strong><span>INPUT</span></div>
            <span className={styles.nodeLine} />
            <div className={styles.node}><strong>{i18nText("brand.workflow", {}, "identity")}</strong><span>PROCESS</span></div>
            <span className={styles.nodeLine} />
            <div className={styles.node}><strong>{i18nText("brand.intelligence", {}, "identity")}</strong><span>OUTPUT</span></div>
          </div>
        </section>
        <section className={styles.formStage}>
          <div className={styles.formWrap}>
            <div className={styles.formHeader}>
              <h2>{i18nText(mode === "login" ? "auth.loginTitle" : "auth.registerTitle", {}, "identity")}</h2>
              <p>{i18nText(mode === "login" ? "auth.loginDesc" : "auth.registerDesc", {}, "identity")}</p>
            </div>
            <div className={styles.tabs} role="tablist" aria-label={i18nText("auth.loginTitle", {}, "identity")}>
              <button className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`} type="button" role="tab" aria-selected={mode === "login"} onClick={() => switchMode("login")}>
                {i18nText("auth.loginTab", {}, "identity")}
              </button>
              <button className={`${styles.tab} ${mode === "register" ? styles.tabActive : ""}`} type="button" role="tab" aria-selected={mode === "register"} onClick={() => switchMode("register")}>
                {i18nText("auth.registerTab", {}, "identity")}
              </button>
            </div>
            {mode === "login" ? (
              <form className={styles.form} onSubmit={loginForm.handleSubmit(submitLogin)}>
                <AuthField label={i18nText("auth.identity", {}, "identity")} error={loginForm.formState.errors.login?.message}>
                  <Input className={styles.input} autoComplete="username" placeholder={i18nText("auth.identity", {}, "identity")} {...loginForm.register("login")} />
                </AuthField>
                <AuthField label={i18nText("auth.password", {}, "identity")} error={loginForm.formState.errors.password?.message}>
                  <Input className={styles.input} type="password" autoComplete="current-password" placeholder={i18nText("auth.password", {}, "identity")} {...loginForm.register("password")} />
                </AuthField>
                <div className={styles.formRow}>
                  <Controller name="remember" control={loginForm.control} render={({ field }) => <label className={styles.remember}><Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />{i18nText("auth.remember", {}, "identity")}</label>} />
                  <button className={styles.forgot} type="button" onClick={() => toast.info(i18nText("auth.recoveryDisabled", {}, "identity"))}>{i18nText("auth.forgot", {}, "identity")}</button>
                </div>
                {requestError ? <p className={styles.fieldError} role="alert">{errorMessage(requestError)}</p> : null}
                <Button className={styles.submit} type="submit" disabled={loginForm.formState.isSubmitting}>
                  {i18nText("auth.loginButton", {}, "identity")}<ArrowRight aria-hidden="true" />
                </Button>
              </form>
            ) : (
              <form className={styles.form} onSubmit={registerForm.handleSubmit(submitRegister)}>
                <AuthField label={i18nText("auth.username", {}, "identity")} error={registerForm.formState.errors.username?.message}>
                  <Input className={styles.input} autoComplete="username" {...registerForm.register("username")} />
                </AuthField>
                <AuthField label={i18nText("auth.email", {}, "identity")} error={registerForm.formState.errors.email?.message}>
                  <Input className={styles.input} type="email" autoComplete="email" {...registerForm.register("email")} />
                </AuthField>
                <AuthField label={i18nText("auth.password", {}, "identity")} description={i18nText("auth.passwordPolicy", {}, "identity")} error={registerForm.formState.errors.password?.message}>
                  <Input className={styles.input} type="password" autoComplete="new-password" {...registerForm.register("password")} />
                </AuthField>
                <AuthField label={i18nText("auth.confirmPassword", {}, "identity")} error={registerForm.formState.errors.confirm_password?.message}>
                  <Input className={styles.input} type="password" autoComplete="new-password" {...registerForm.register("confirm_password")} />
                </AuthField>
                <Controller name="terms" control={registerForm.control} render={({ field }) => <label className={styles.terms}><Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />{i18nText("auth.terms", {}, "identity")}</label>} />
                {requestError ? <p className={styles.fieldError} role="alert">{errorMessage(requestError)}</p> : null}
                {registrationPending ? <p className={styles.fieldDescription} role="status">{i18nText("auth.registrationPending", {}, "identity")}</p> : null}
                <Button className={styles.submit} type="submit" disabled={registerForm.formState.isSubmitting}>
                  {i18nText("auth.registerButton", {}, "identity")}<Check aria-hidden="true" />
                </Button>
              </form>
            )}
            <div className={styles.localSession}><ShieldCheck aria-hidden="true" size={13} />{i18nText("auth.localOnly", {}, "identity")}</div>
            {mode === "login" ? <p className={styles.terms}>{i18nText("auth.terms", {}, "identity")}</p> : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function AuthField({ label, description, error, children }: { label: string; description?: string; error?: string; children: ReactElement }) {
  const id = `auth-${useId().replace(/:/g, "")}`;
  return (
    <div className={styles.field}>
      <Label className={styles.fieldLabel} htmlFor={id}>{label}</Label>
      {cloneElement(children as ReactElement<{ id?: string; "aria-invalid"?: boolean }>, { id, "aria-invalid": Boolean(error) })}
      {description ? <p className={styles.fieldDescription}>{description}</p> : null}
      {error ? <p className={styles.fieldError}>{error}</p> : null}
    </div>
  );
}

function unwrapAuth(response: AuthResponse | ErrorResponse): AuthResponse {
  if ("access_token" in response) return response;
  throw response;
}

function isPendingRegistration(response: AuthResponse | PendingRegistrationResponse | ErrorResponse): response is PendingRegistrationResponse {
  return "registration_application_id" in response && response.status === "PENDING";
}

function errorMessage(error: unknown) {
  const value = error && typeof error === "object" ? error as { code?: string | number; value?: string | number } : null;
  const translationKey = [value?.code, value?.value]
    .map((code) => code === undefined ? "" : String(code))
    .map((code) => loginErrorTranslationKeys[code])
    .find(Boolean);
  if (translationKey) return i18nText(translationKey, {}, "identity");
  return getLocalizedErrorMessage(error);
}

const loginErrorTranslationKeys: Record<string, string> = {
  ERR_IDENTITY_INVALID_CREDENTIALS: "auth.errors.invalidCredentials",
  "220200": "auth.errors.invalidCredentials",
  ERR_IDENTITY_ACCOUNT_PENDING: "auth.errors.accountPending",
  "220201": "auth.errors.accountPending",
  ERR_IDENTITY_ACCOUNT_DISABLED: "auth.errors.accountDisabled",
  "220202": "auth.errors.accountDisabled",
  ERR_IDENTITY_ACCOUNT_LOCKED: "auth.errors.accountLocked",
  "220203": "auth.errors.accountLocked",
  ERR_IDENTITY_FIRST_LOGIN_REQUIRED: "auth.errors.firstLoginRequired",
  "220204": "auth.errors.firstLoginRequired",
  ERR_IDENTITY_PASSWORD_POLICY_FAILED: "auth.errors.passwordPolicyFailed",
  "220209": "auth.errors.passwordPolicyFailed"
};
