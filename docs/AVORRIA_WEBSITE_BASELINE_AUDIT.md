# AVORRIA — Website Baseline Audit

**Date:** 2026-12-22  
**Workspace:** `/Users/petercurrey/Desktop/Projects/Websites/Avorria Cycles`  
**Status:** Greenfield Repository (No prior codebase present)

---

## 1. Environment & Tooling Inventory

| Component | Observed State | Notes |
|---|---|---|
| Workspace Directory | Empty (`total 0`) | No existing source files, `package.json`, or git history |
| Node.js | `v26.13.1` | Modern LTS/Current runtime available |
| npm | `11.20.0` | Available |
| pnpm | `12.26.0` | Available (recommended for fast, deterministic installs) |
| Git | `2.50.1 (Apple Git-155)` | Available; repository not yet initialised (`git init` required) |
| Playwright | Not globally installed | Will be installed as a project devDependency (`@playwright/test`) |

## 2. Existing Application Audit

- **Framework and version:** None (greenfield).
- **Existing routes and layouts:** None.
- **Existing design system:** None.
- **Current database and authentication configuration:** None configured. No `.env` or Supabase/Postgres instance is linked in the workspace.
- **Existing hosting and deployment setup:** None configured (`vercel.json` or CI workflows not present).
- **Existing integrations:** None (no Stripe, calendar API, email provider, or analytics keys present).
- **Existing assets and image licences:** None. A dedicated `ASSET_REGISTER.md` and `src/data/assets.ts` will track all provisional bespoke editorial imagery generated for launch so every asset can be cleanly replaced with commissioned photography.
- **Existing forms and booking functionality:** None.
- **Current test coverage:** 0% (no test runner or specs present).

## 3. Baseline Decision

Because no existing stack is present, we will establish a clean, modern, production-grade Next.js App Router + TypeScript + Tailwind CSS v4 architecture with:
- File-backed/SQLite-ready local persistence for booking requests and commercial enquiries during pre-launch, paired with a documented PostgreSQL/Supabase schema and Row-Level Security (RLS) policy migration ready for production provisioning.
- Strict separation between public commercial routes and future authenticated admin/passport functionality.
- Full Vitest unit/integration coverage and Playwright end-to-end + responsive visual QA.
