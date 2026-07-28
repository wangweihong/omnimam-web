# Project Handoff

## Current project goal

Keep the OmniMAM Web Console usable on mobile browsers over local-network HTTP and provide a trusted local HTTPS endpoint on port 10443.

## Completed work in this session

1. Read the repository SSOT workflow and Web frontend implementation rules.
2. Traced the mobile HTTP blank screen to `RealtimeProvider` calling `crypto.randomUUID()` during its first render.
3. Added a shared UUID v4 generator that prefers `crypto.randomUUID()`, falls back to `crypto.getRandomValues()`, and retains a final compatibility path for browsers without Web Crypto.
4. Replaced every direct frontend `randomUUID()` call, covering realtime initialization, task and application idempotency keys, canvas IDs and runs, and asset upload queue IDs.
5. Added unit coverage for native UUID generation, a `SecurityError` from `randomUUID()`, and complete Web Crypto absence.
6. Configured Nginx to listen on both HTTP port 80 and TLS port 443 with TLS 1.2/1.3.
7. Added Compose mapping `10443:443` while retaining the existing `9990:80` mapping.
8. Added a development-only local CA plus a server certificate/key. The server certificate SAN covers `10.28.1.14`, `127.0.0.1`, `localhost`, and `omnimam-frontend`.
9. Rebuilt and redeployed the local `omnimam-frontend` container. It now serves both `https://10.28.1.14:10443` and `http://10.28.1.14:9990`.

## Files added

- `web/src/shared/uuid.ts`
- `web/src/shared/uuid.test.ts`
- `deployments/tls/README.md`
- `deployments/tls/omnimam-local-ca.crt`
- `deployments/tls/omnimam-web.crt`
- `deployments/tls/omnimam-web.key`

## Files modified

- `web/src/shared/realtime/realtime-provider.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/CanvasEditor.tsx`
- `web/src/components/ui/asset-upload-queue.tsx`
- `web/src/components/ui/workflow-canvas.tsx`
- `web/nginx.conf`
- `build/docker/frontend/Dockerfile.build`
- `deployments/docker-compose.yaml`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- Browser-generated UUIDs now go through one compatibility utility so secure-context restrictions cannot crash the first React render or later user actions.
- The compatibility UUID retains RFC 4122 version 4 and variant bits in every fallback path.
- HTTP remains available on port 9990 for local compatibility, while HTTPS is added rather than forced with an HTTP redirect.
- A local CA and CA-signed leaf certificate are provided instead of relying only on bypassing a self-signed leaf warning. Test devices must trust the provided CA to obtain a genuinely trusted secure context.
- The bundled certificate and private key are development-only credentials and must not be used in production.

## API, schema, or configuration changes

- No API, schema, permission, error code, dependency, or business-state contract changed.
- Nginx now exposes container ports 80 and 443.
- Compose now maps `${OMNIMAM_FRONTEND_TLS_PORT:-10443}` to container port 443.
- The frontend image now embeds the development server certificate and key under `/etc/nginx/tls`.

## Verification completed

- UUID and realtime focused tests: 2 files and 6/6 tests passed.
- Full frontend test suite: 32 files and 144/144 tests passed.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Production Docker image build: passed; the existing large-chunk warning remains.
- `docker compose config`: confirmed `9990:80` and `10443:443`.
- `openssl verify`: server certificate verified against `omnimam-local-ca.crt`.
- Certificate checks confirmed matching server key/public key and all required SAN entries.
- `nginx -t`: passed in the built image.
- Live CA-verified request to `https://10.28.1.14:10443/`: HTTP 200.
- Live request to `http://10.28.1.14:9990/`: HTTP 200.
- `git diff --check`: passed.

## Remaining work

- Install `deployments/tls/omnimam-local-ca.crt` as a trusted CA on each phone that will use the HTTPS endpoint.
- Regenerate the local CA/server certificate if the Web Console host IP changes from `10.28.1.14`.

## Known issues and risks

- The production build retains the existing JavaScript chunk-size warning.
- The committed TLS private key is intentionally limited to local development and must never be promoted to a production image or public environment.
- A browser certificate-warning bypass may still leave the origin untrusted; install the local CA instead.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.

## Recommended next task

Install and trust the local CA on target iOS/Android devices, then verify `window.isSecureContext`, realtime connection initialization, and an authenticated mobile workflow through `https://10.28.1.14:10443`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
