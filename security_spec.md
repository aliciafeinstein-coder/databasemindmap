# Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Strict Owner Isolation**: Every user document (`/users/{userId}`) and every subcollection document (`/users/{userId}/workspaces/{workspaceId}`, `/users/{userId}/state/{stateKey}`) is readable and writable **only** by the verified authenticated user whose `request.auth.uid == userId` (`request.auth.token.email_verified == true`).
2. **Master Gate Parent Existence**: Subcollection workspaces and state bundles cannot be read or written unless the parent `/users/{userId}` document exists.
3. **Immutable Ownership & Creation Time**: `uid`, `ownerId`, `id`/`key`, and `createdAt` cannot be modified after creation.
4. **Server-Enforced Timestamps**: Both `createdAt` (on create) and `updatedAt` (on create and update) MUST equal `request.time`.
5. **Bounded Payloads & Allowlisted Keys**: Every write validates required + allowed keys (`hasAll` / `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), path ID format (`^[a-zA-Z0-9_-]+$`, `<= 128`), string size caps, and array `.size()` limits (and first-element map type check when non-empty).

## 2. The "Dirty Dozen" Attack Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated read/write on `/users/uid_a/workspaces/ws_1`.
2. Unverified-email user (`email_verified: false`) attempting create/update on `/users/uid_a`.
3. Cross-user access: `uid_b` attempting `get` or `list` on `/users/uid_a/workspaces`.
4. Cross-user PII read: `uid_b` attempting `get` on `/users/uid_a`.
5. Ownership spoofing on create: `uid_a` creating `/users/uid_a/workspaces/ws_1` with `ownerId: "uid_b"`.
6. Ghost field ("Shadow Update"): `uid_a` adding `isAdmin: true` on `/users/uid_a` or `/users/uid_a/workspaces/ws_1`.
7. Mutable `ownerId` or `createdAt` on update: `uid_a` attempting to change `ownerId` or `createdAt`.
8. Forged client timestamp: `uid_a` sending `updatedAt: Timestamp.fromMillis(123)` instead of `serverTimestamp()`.
9. Path ID poisoning: `uid_a` creating workspace with ID > 128 chars or containing invalid characters (`../bad`).
10. Invalid workspace mode enum: `mode: "admin_mode"` or string > 20 chars.
11. Unallowlisted `stateKey`: writing `/users/uid_a/state/arbitrary_key` outside `['meta', 'datablocks', 'templates', 'fonts', 'palette_studio', 'media_catalog']`.
12. Unbounded or type-poisoned `nodes`: `nodes: ["not_a_map"]` or `nodes` length > 2500, or oversized `name` > 160 chars.
