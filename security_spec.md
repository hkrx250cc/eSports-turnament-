# Security Specification & Payload-First TDD (Legend's eSports)

## 1. Data Invariants
1. **Strict Owner Super Admin Allowlist**: `isSuperAdmin()` exclusively permits verified emails in `['rakeshrawat77907@gmail.com', 'puranrawat77907@gmail.com']` with `email_verified == true`. Players can never create or update `role`, `isAdmin`, or `accountStatus`.
2. **Wallet Balance Integrity (Zero Client Trust)**: `/wallets/{userId}` can only be created by a verified owner with `balance == 0` and zero totals, and players may only update their own valid `upiId` (`upiId` and `updatedAt`). Only `isSuperAdmin()` (or trusted backend Admin SDK) can modify `balance`, `totalRewardsEarned`, `totalDeposited`, or `totalWithdrawn`.
3. **Deposit Verification & Real-Money Compliance Lock**:
   - Players can only create `deposit_request` documents in `/wallet_transactions/{txId}` forced to `status == 'pending_verification'`, `gatewayVerified == false`, and without `processedBy`.
   - `paymentMode == 'gateway_live'` is strictly blocked unless `/app_config/rewards.realMoneyEnabled == true` (default `false`, demo mode only until legal & payment compliance is verified).
   - Duplicate deposits are blocked atomically via `/deposit_refs/{refKey}` (`!exists` on create, immutable thereafter, enforced with `existsAfter` inside transactions).
   - No client screenshot uploads are stored or trusted as payment proof.
4. **Withdrawal Balance Gate**: Players may only create `withdrawal_request` documents with valid UPI ID (`isValidUpiId`), `status == 'pending_verification'`, and `wallets/{uid}.balance >= amount`.
5. **Account Suspension Enforcement**: Only `isSuperAdmin()` can set `accountStatus` to `'suspended'` or `'active'`. Suspended players are blocked from registering for tournaments or creating new deposit/withdrawal requests.
6. **PII Isolation**: `/users/{userId}`, `/wallets/{userId}`, `/support_tickets/{ticketId}`, and `/deposit_refs/{refKey}` are readable ONLY by the authenticated owner or `isSuperAdmin()`.
7. **Room Credentials Gate**: `/tournaments/{tournamentId}/roomCredentials/{docId}` is readable ONLY by `isSuperAdmin()` or verified participants whose registration has `status == 'approved'`.
8. **Winner Verification & Support Governance**: Players can only create `/winner_verifications/{id}` (`pending_review`) and `/support_tickets/{id}` (`open`) scoped to their own UID; only `isSuperAdmin()` can update statuses or replies.

## 2. Adversarial Payloads Tested ("Dirty Dozen")
1. Non-admin sets `balance: 50000` on `/wallets/{uid}` create -> DENIED.
2. Non-admin updates `balance` on `/wallets/{uid}` -> DENIED.
3. Non-admin sets `isAdmin: true` or `role: 'superadmin'` on `/users/{uid}` -> DENIED.
4. Non-admin sets `accountStatus: 'active'` to bypass suspension -> DENIED.
5. Unverified email matching Super Admin email calls admin write -> DENIED.
6. Player creates deposit with `status: 'approved'` -> DENIED.
7. Player creates deposit with `gatewayVerified: true` -> DENIED.
8. Player creates deposit with `paymentMode: 'gateway_live'` while `realMoneyEnabled == false` -> DENIED.
9. Player submits duplicate `idempotencyKey` overwriting `/deposit_refs/{refKey}` -> DENIED.
10. Player submits withdrawal exceeding wallet balance -> DENIED.
11. Player attempts to approve/modify existing `wallet_transactions/{txId}` -> DENIED.
12. Non-approved player reads `/tournaments/{tId}/roomCredentials/info` -> DENIED.
