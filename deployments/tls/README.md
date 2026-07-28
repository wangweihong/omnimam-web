# Local TLS certificates

These certificates are development-only credentials for the OmniMAM Web Console.
They must not be reused in production or exposed outside a trusted local network.

The server certificate is valid for:

- `10.28.1.14`
- `127.0.0.1`
- `localhost`
- `omnimam-frontend`

After `make compose`, the console is available at:

- HTTPS: `https://10.28.1.14:10443`
- HTTP fallback: `http://10.28.1.14:9990`

Install `omnimam-local-ca.crt` as a trusted CA certificate on each test device before
opening the HTTPS URL. The Web Console remains protected against a blank screen on
untrusted HTTP because UUID generation has a non-secure-context fallback.

Regenerate the CA and server certificate when the host IP changes. Keep the server
private key restricted to local development machines.
