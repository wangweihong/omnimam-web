import * as contextOpaque from "@omnimam/opaque-context";
import * as emptyContextOpaque from "@serenity-kit/opaque-empty-context";
import { beforeAll, describe, expect, it } from "vitest";

import { finishLogin, finishRegistration, startLogin, startRegistration } from "./opaque";

const password = "opaque-password1";
const userIdentifier = "opaque-user-id";

beforeAll(async () => {
  await Promise.all([contextOpaque.ready, emptyContextOpaque.ready]);
});

async function register(server: typeof contextOpaque.server | typeof emptyContextOpaque.server) {
  const serverSetup = server.createSetup();
  const registration = await startRegistration(password);
  const { registrationResponse } = server.createRegistrationResponse({
    serverSetup,
    userIdentifier,
    registrationRequest: registration.registrationRequest,
  });
  const result = await finishRegistration(registration.state, registrationResponse, password);

  expect(registration.state.value).toBe("");
  return { serverSetup, registrationRecord: result.registrationRecord };
}

describe("OPAQUE context", () => {
  it("completes registration and login with the OmniMAM context", async () => {
    const { serverSetup, registrationRecord } = await register(contextOpaque.server);
    const login = await startLogin(password);
    const serverLogin = contextOpaque.server.startLogin({
      serverSetup,
      registrationRecord,
      startLoginRequest: login.ke1,
      userIdentifier,
    });

    const clientResult = await finishLogin(login.state, serverLogin.loginResponse, password);

    expect(login.state.value).toBe("");
    expect(clientResult).toBeDefined();
    const serverResult = contextOpaque.server.finishLogin({
      serverLoginState: serverLogin.serverLoginState,
      finishLoginRequest: clientResult!.finishLoginRequest,
    });
    expect(serverResult.sessionKey).toBe(clientResult!.sessionKey);
  });

  it("rejects a login response created with an empty context", async () => {
    const { serverSetup, registrationRecord } = await register(emptyContextOpaque.server);
    const login = await startLogin(password);
    const serverLogin = emptyContextOpaque.server.startLogin({
      serverSetup,
      registrationRecord,
      startLoginRequest: login.ke1,
      userIdentifier,
    });

    const clientResult = await finishLogin(login.state, serverLogin.loginResponse, password);

    expect(clientResult).toBeUndefined();
    expect(login.state.value).toBe("");
  });
});
