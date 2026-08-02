const authenticationErrorCodes = new Set([
  "220205",
  "220206",
  "ERR_IDENTITY_TOKEN_EXPIRED",
  "ERR_IDENTITY_TOKEN_REVOKED"
]);

interface AuthenticationErrorLike {
  code?: number | string;
  detail?: string;
  message?: string;
  status?: number;
}

export function isUnauthorized(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const value = error as AuthenticationErrorLike;
  if (value.status === 401) return true;

  if (value.code !== undefined && authenticationErrorCodes.has(String(value.code))) return true;

  const message = `${value.message || ""} ${value.detail || ""}`;
  return /unauthenticated|token[\s_-](?:expired|revoked)|access token has expired|token or session has been revoked/i.test(message);
}
