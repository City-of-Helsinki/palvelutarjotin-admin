# AGENTS.md

## Role

`palvelutarjotin-admin` is the restricted Kultus Providers' UI (Vite, React, TypeScript, HDS, Apollo Client). Event providers and admins use it to create and publish events and occurrences, manage study group enrolments and queues, and export enrolment reports.

## Ecosystem

- **`palvelutarjotin`** (Kultus API): Django/GraphQL backend (`localhost:8081/graphql`) extending LinkedEvents with occurrences, study group enrolments, queues, organisations, and notifications; sole owner of the Kultus DB.
- **`palvelutarjotin-ui`**: Public Teachers' UI for browsing activities and enrolling/cancelling student groups.
- **`linkedevents`**: City of Helsinki centralized event API (proxied/synced via `palvelutarjotin`).
- **External dependencies**: Headless CMS (WordPress via `react-helsinki-headless-cms` for header/footer and CMS pages), Keycloak / Helsinki Profile (OIDC auth via `hds-react`), Matomo (Digia Iiris), Sentry; Servicemap, Unified Search, and Gruppo are used by sibling services (`palvelutarjotin` / `palvelutarjotin-ui`).
- See [README.md](./README.md) for architecture and local setup, and [src/playwright/README.md](./src/playwright/README.md) for E2E setup.

## Non-Obvious Commands & Gotchas

See [package.json](./package.json) for standard scripts (`dev`, `build`, `test`, `lint`, `typecheck`). Non-obvious gotchas:

- **Runtime env injection**: `pnpm dev`, `pnpm build`, and `pnpm test` run `scripts/update-runtime-env.ts` to generate `public/env-config.js` (`public/test-env-config.js` in test mode), exposing `VITE_*` vars on `window._env_`. New production runtime vars must also be added to `.env.runtime.template` for Docker/nginx `env.sh` injection.
- **GraphQL codegen**: `pnpm codegen` ([codegen.yml](./codegen.yml)) reads `VITE_APP_API_URI` and `VITE_APP_CMS_URI` specifically from `.env.development.local` and overwrites `src/generated/graphql*.tsx`.
- **Formatting & tests**: Code auto-fix is `pnpm format:code` (not `format`). Unit tests run under `TZ=Europe/Helsinki`. Playwright E2E (`pnpm test:browser:ci`) runs against a `pnpm build` output using test-JWT auth mocks (see [src/playwright/README.md](./src/playwright/README.md)).
- **License notices**: `vite.config.ts` generates `third-party-licenses.txt` and `oss-licenses.json` via `scripts/thirdPartyLicenses.config.ts` (includes CKEditor 5 GPL-2.0-or-later notices; update config/tests if license-relevant dependencies change).

## Domain Invariants & Boundaries

- **Auth & access gating**: OIDC via `hds-react` (`KultusAdminHDSLoginProvider`, Keycloak or Tunnistamo) + idle logout (`IdleTimerProvider.tsx`). `PageLayout` gates all routes except the localized Terms of Service CMS page; `ProtectedPageWrapper` requires `myProfile`, `isStaff`, and at least one organisation (otherwise renders `CreateMyProfile`, or `RegistrationPendingPage` outside `/profile`).
- **Organisation scoping**: `OrganisationProvider` persists the active organisation in local storage (`OrganisationStoragePersistor`); switching organisations navigates to `/` to prevent cross-organisation data leaks.
- **LinkedEvents vs Kultus split**: Event data is split between LinkedEvents and Kultus API (`pEvent`); teachers enrol to occurrences, not events directly. Supports internal/external/no enrolment, manual vs auto-acceptance, multi-occurrence events (`neededOccurrences`), and event queues (`pickEnrolmentFromQueue`).
- **API & CMS clients**: Two Apollo clients — main client for Kultus API (`VITE_APP_API_URI`, Bearer token + `Accept-language` + Sentry error reporting) and CMS client (`src/headless-cms/`, `VITE_APP_CMS_URI`) for header/footer and `/cms-page/*` — plus an Axios client (`src/clients/apiReportClient/`) for CSV enrolment reports (`VITE_APP_API_REPORT_URI`).
- **i18n & routing**: App routes are locale-prefixed (`/fi`, `/sv`, `/en`) via `AppRoutes`/`LocaleRoutes` (except unprefixed OIDC callbacks `/callback`, `/silent-renew`, `/silent_renew.html`) using `i18next` (`src/domain/app/i18n/{fi,sv,en}.json`).

## Rules and Guardrails

- **Secrets**: Never read, print, or commit `.env*` files (except tracked `*.example`, `.env.test`, `.env.runtime.template`) or secrets.
- **Release-please**: Do not hand-edit `CHANGELOG.md`, `.release-please-manifest.json`, or `package.json` `version`.
- **Generated files & snapshots**: Never hand-edit `src/generated/graphql*.tsx` (run `pnpm codegen`). Update Vitest snapshots deliberately, never blindly.
- **Package manager & Node**: Use `pnpm` only (`pnpm-lock.yaml`; do not use `npm` or `yarn`); Node version per [.nvmrc](./.nvmrc) and `package.json` `engines`.
- **Commits & hooks**: Follow Conventional Commits per [commitlint.config.cjs](./commitlint.config.cjs) and git hooks in [.husky/](./.husky/) (`doctoc -u`, `lint-staged`, `commitlint`).
- **Destructive actions**: Ask for confirmation before destructive operations (force-pushes, hard resets, deleting branches/files, etc.).

## Cross-Repo Impact

- GraphQL schema/query changes, OIDC token/audience changes, report endpoints, and enrolment/queue mutations depend on `palvelutarjotin`.
- Changes to event/occurrence/enrolment semantics or CMS slugs/routes can impact `palvelutarjotin-ui`.
- Name all affected sibling repositories in PR descriptions when a change crosses repo boundaries.

_If a command or rule here no longer matches the repo, fix this file in the same change._
