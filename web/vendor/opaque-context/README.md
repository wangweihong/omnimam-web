# OmniMAM OPAQUE Context Build

This package is a local build of `@serenity-kit/opaque@1.1.0` with the
SSOT-defined OPAQUE AKE context fixed to:

```text
omnimam/identity/opaque/v1
```

The upstream JavaScript API does not expose the OPAQUE context and passes
`None` internally. OPAQUE includes this context in the login transcript, so an
empty client context cannot authenticate a server response created with the
OmniMAM context.

## Source and patch

- Upstream: `https://github.com/serenity-kit/opaque.git`
- Tag: `@serenity-kit/opaque@1.1.0`
- Commit: `ca1cb22f03b9e456159ce367e2975124f87f5ad8`
- Local change: `opaque-context.patch`
- Cipher suite: Ristretto255 / SHA-512 (the upstream default)

The patch sets the same constant in client login finish and in the bundled
server helpers. Registration is unchanged because the AKE context is consumed
only during login.

## Rebuild

Apply `opaque-context.patch` at the upstream commit, install the upstream build
dependencies, and run:

```sh
pnpm build
```

Copy `build/ristretto/esm/index.js` and
`build/ristretto/index.d.ts` into this directory. The checked-in JavaScript has
the WebAssembly payload inlined; no runtime download is required.

Expected SHA-256 checksums:

```text
334741d6af41d1f935a8331dde6f3978816a206e57b6b71b0dfc3295c2e01b3d  index.js
beda412319a379722e07eb30b2d4c4e84c82c92f8596aff327da3535204442f0  index.d.ts
```
