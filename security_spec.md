# Security Specification — ميزانيتي الوردية (My Pink Budget)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every user profile (`/users/{userId}`) contains private email and financial figures. Only the authenticated owner (`request.auth.uid == userId` with `request.auth.token.email_verified == true`) can read or write their profile and subcollections.
2. **Master Gate**: No document in `/users/{userId}/transactions`, `/users/{userId}/upcoming`, or `/users/{userId}/savingsEntries` may be created unless the parent `/users/{userId}` document exists.
3. **Immutable Ownership & Creation Timestamps**: `uid` / `ownerId` and `createdAt` can never be changed after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Strict Keys & Types**: All writes must contain strictly the allowed schema keys (no ghost/shadow fields). All strings have strict `.size()` bounds and numeric fields are validated as numbers within sane ranges (`> 0` for transactions/deposits/upcoming amounts, `>= 0` for salary/goals/limits).
5. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. **Atomic Savings Sync**: Creating a `savingsEntries` document requires the parent `/users/{userId}` document to be updated in the same batch (`getAfter(...)` check on `updatedAt == request.time`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user profile read**: User B attempts `GET /users/userA`. Must return `PERMISSION_DENIED`.
2. **Cross-user transaction list**: User B attempts `LIST /users/userA/transactions`. Must return `PERMISSION_DENIED`.
3. **Identity spoofing on create**: User A creates transaction with `ownerId: "userB"`. Must return `PERMISSION_DENIED`.
4. **Unverified email write**: User A with `email_verified: false` creates profile or transaction. Must return `PERMISSION_DENIED`.
5. **Ghost / shadow field on create**: User A creates profile with extra field `isAdmin: true`. Must return `PERMISSION_DENIED`.
6. **Ghost / shadow field on update**: User A updates upcoming expense with extra field `verified: true`. Must return `PERMISSION_DENIED`.
7. **ID poisoning**: User A attempts `CREATE /users/userA/transactions/bad$id!...`. Must return `PERMISSION_DENIED`.
8. **Negative amount injection**: User A creates transaction with `amount: -500`. Must return `PERMISSION_DENIED`.
9. **Oversized string DoW**: User A creates transaction with `title` of 5,000 characters. Must return `PERMISSION_DENIED`.
10. **Fake client timestamp**: User A creates transaction with `createdAt` set to past date instead of `request.time`. Must return `PERMISSION_DENIED`.
11. **Mutating immutable ownerId**: User A updates transaction changing `ownerId`. Must return `PERMISSION_DENIED`.
12. **Invalid currency / category enum**: User A updates profile with `currency: "BTC"` or transaction with `category: "Unknown"`. Must return `PERMISSION_DENIED`.

## 3. Verification Matrix
| Collection | Auth | Verified Email | isValidId | isValidEntity | affectedKeys | Immutable Fields | Server Time |
|---|---|---|---|---|---|---|---|
| `/users/{userId}` | Owner only | Required for writes | Yes | Yes | Action-based branches | `uid`, `createdAt` | `request.time` |
| `/users/{userId}/transactions/{transactionId}` | Owner only | Required for writes | Yes | Yes | Yes | `ownerId`, `createdAt` | `request.time` |
| `/users/{userId}/upcoming/{upcomingId}` | Owner only | Required for writes | Yes | Yes | Action-based branches | `ownerId`, `createdAt` | `request.time` |
| `/users/{userId}/savingsEntries/{entryId}` | Owner only | Required for writes | Yes | Yes | Create/Delete only | `ownerId`, `createdAt` | `request.time` |
