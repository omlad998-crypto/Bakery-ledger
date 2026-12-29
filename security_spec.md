# Hearth & Flour — Firestore Security Specification

## 1. Data Invariants
1. Each authenticated, email-verified user owns exactly one bakery profile document at `/bakeries/{ownerId}` where `ownerId == request.auth.uid` and `data.ownerId == request.auth.uid`.
2. Every transaction under `/bakeries/{ownerId}/transactions/{transactionId}` requires its parent `/bakeries/{ownerId}` document to exist and belong to `request.auth.uid`.
3. `ownerId` and `createdAt` are immutable on all documents; `createdAt` (on create) and `updatedAt` (on create & update) must equal `request.time`.
4. Monetary amounts (`amountCents` and `monthlyExpenseBudgetCents`) are strictly bounded integers (`amountCents` between `1` and `100000000`).
5. Income transactions may only use income categories; expense transactions may only use expense categories.
6. No unauthenticated access, cross-user access, shadow fields, or client-trusted timestamps are allowed.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read/write**: Missing `request.auth` on `/bakeries/u1/transactions/t1` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `email_verified: false` creating `/bakeries/u1` -> `PERMISSION_DENIED`.
3. **Cross-user impersonation on create**: User `u2` writing `/bakeries/u1/transactions/t1` with `ownerId: "u1"` -> `PERMISSION_DENIED`.
4. **Owner ID spoofing**: User `u1` creating `/bakeries/u1/transactions/t1` with `ownerId: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow field injection**: Adding `isAdmin: true` or `extraField: "x"` to a transaction or bakery create/update -> `PERMISSION_DENIED`.
6. **Negative or zero amount**: `amountCents: -500` or `amountCents: 0` -> `PERMISSION_DENIED`.
7. **Float or string amount poisoning**: `amountCents: "50.00"` or `amountCents: 12.5` -> `PERMISSION_DENIED`.
8. **Category/type mismatch**: `type: "income"` with `category: "Ingredients"` -> `PERMISSION_DENIED`.
9. **Oversized string / DoW payload**: `title` > 120 chars, `notes` > 400 chars, or `transactionId` > 128 chars -> `PERMISSION_DENIED`.
10. **Invalid date format**: `date: "12/28/2026"` or `"2026-12-28T00:00:00Z"` -> `PERMISSION_DENIED`.
11. **Mutating immutable fields**: Updating `ownerId` or `createdAt` on an existing transaction -> `PERMISSION_DENIED`.
12. **Client-spoofed timestamp**: Passing a backdated `createdAt` or `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
