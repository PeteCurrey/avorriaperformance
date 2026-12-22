# DIRECTIVE 005 — Initial Audit, Gap Assessment & AI Platform Architecture

**Date:** 2026-12-22  
**Project:** AVORRIA Performance Engineering

---

## 1. Initial Audit Summary

| Component | Current State | Gap Against Directive 005 |
|---|---|---|
| Architecture & Design System | Locked matte graphite `#292C2D`, deep graphite `#202324`, obsidian `#161819`, muted sage `#89917A`, soft white `#F4F4F0` | Preserve locked system across upgraded AI Assistant & Admin AI Controls |
| `domain.ts` & `ecosystem-store.ts` | Supports passports, components, maintenance schedules, memberships, entitlements, invoices, bookings | Missing `ai_conversations`, `ai_messages`, `ai_recommendations`, `ai_usage_transactions`, `customer_cycling_profiles`, and `ai_config` |
| Migrations `0001`–`0004` | Local SQL migrations ready (0 applied remotely) | Add additive `0005_ai_cycling_intelligence.sql` (do not apply remotely) |
| AI Engine (`src/lib/ai-engine.ts`, `/api/ai`) | Single-file deterministic engine with 20/min IP/user rate limit | Needs modular provider abstraction, authorised context retrieval, membership-based monthly AI entitlements, structured recommendations, conversation history, cycling profile, prompt-injection resistance, and admin AI controls |
| Membership & Entitlements | `src/lib/entitlements.ts` governs labour discounts & service plan visits | Extend with membership-tier AI interaction allowances & capability gating |

## 2. Modular AI Architecture

```text
src/lib/ai/
  provider.ts           # Provider abstraction (deterministic grounded + optional LLM hook)
  context-retriever.ts  # Authorised bike, component, service history, schedule, booking & profile retrieval
  entitlements.ts       # Membership-tier AI quotas, capability gating & atomic usage accounting
  recommendations.ts    # Structured recommendation engine (provenance, confidence, priority, status)
  orchestrator.ts       # Prompt-injection guard, safety rules, conversation persistence & response assembly
```
