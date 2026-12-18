# Coven Hall repository guidance

## Architecture

- The signed-in home screen lives in `client/src/screens/Home.tsx`; the read-only wall screen lives in `client/src/screens/Panel.tsx`. Preserve the distinction between authenticated routes and permitted wall routes.
- The `BurrowModule` contract is defined in `server/module.ts`. Each module declares its `title`, routes and schema migrations; optional `panelApi` handles wall-specific requests. `exportContent` produces durable exports; modules with non-empty exports implement their own restore logic. Register modules through `server/modules/index.ts`.
- Keep role and scope checks intact; do not expose private household data or broaden access to make tests pass.

## Design and validation

- Define colors in design/tokens.css; reference those tokens from component CSS. Avoid background transitions and preserve the established theme and wall layout.
- Keep personal family configuration, credentials, runtime databases, and exports out of Git. Use fictional fixtures in tests. Never reset or migrate production data as part of a CI repair.
- Before submitting changes, run `bun install --frozen-lockfile`, `bunx tsc --noEmit`, `bun run verify-custom`, `bun test`, and `bun run build`. Do not disable validation or skip failing tests to obtain a green result.
