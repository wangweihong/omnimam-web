import * as opaque from "@omnimam/opaque-context";

const keyStretching = { "argon2id-custom": { iterations: 3, memory: 65536, parallelism: 4 } } as const;

export type OpaqueRegistrationState = { value: string };
export type OpaqueLoginState = { value: string };

export async function startRegistration(password: string) {
  await opaque.ready;
  const result = opaque.client.startRegistration({ password });
  return { state: { value: result.clientRegistrationState }, registrationRequest: result.registrationRequest };
}

export async function finishRegistration(state: OpaqueRegistrationState, registrationResponse: string, password: string) {
  try {
    await opaque.ready;
    return opaque.client.finishRegistration({ clientRegistrationState: state.value, registrationResponse, password, keyStretching });
  } finally {
    clearState(state);
  }
}

export async function startLogin(password: string) {
  await opaque.ready;
  const result = opaque.client.startLogin({ password });
  return { state: { value: result.clientLoginState }, ke1: result.startLoginRequest };
}

export async function finishLogin(state: OpaqueLoginState, loginResponse: string, password: string) {
  try {
    await opaque.ready;
    return opaque.client.finishLogin({ clientLoginState: state.value, loginResponse, password, keyStretching });
  } finally {
    clearState(state);
  }
}

export function clearState(state: { value: string } | null | undefined) {
  if (state) state.value = "";
}
