# Legend's eSports — Cloud Functions v2 Payment Blueprint

This directory contains deployment-ready Firebase Cloud Functions v2 for server-side real-money payment processing once legal and payment gateway compliance is confirmed.

> **Important:** Real-money deposits remain disabled (`realMoneyEnabled: false`) in both the UI and `firestore.rules` until you complete compliance review, attach a verified merchant account, and deploy these functions.

## Functions Included

- `createPaymentOrder` (`onCall`): Verifies authentication, active account status, compliance flag (`app_config/rewards.realMoneyEnabled === true`), creates a gateway order server-side, and atomically locks an idempotency key in `/deposit_refs/{refKey}`.
- `paymentWebhook` (`onRequest`): Validates raw body `HMAC-SHA256` signature using `crypto.timingSafeEqual`, checks replay protection in `/deposit_refs/`, confirms exact INR amount match, and marks `gatewayVerified: true` while keeping status `pending_verification` for Owner Admin approval.
- `reviewDepositAdmin` (`onCall`): Restricted to verified Super Admin emails (`rakeshrawat77907@gmail.com`, `puranrawat77907@gmail.com`). Atomically reviews pending transactions and updates `/wallets/{uid}` strictly server-side.
- `syncSuperAdminClaim` (`onCall`): Sets `{ role: 'super_admin' }` custom claim strictly for verified allowlisted owners.

## Deployment Steps (Firebase Blaze Plan Required)

1. Configure secrets in Google Cloud Secret Manager:
   ```bash
   firebase functions:secrets:set PAYMENT_GATEWAY_KEY_ID
   firebase functions:secrets:set PAYMENT_GATEWAY_KEY_SECRET
   firebase functions:secrets:set PAYMENT_WEBHOOK_SECRET
   ```
2. Install dependencies & compile:
   ```bash
   npm --prefix functions install
   npm --prefix functions run build
   ```
3. Deploy functions:
   ```bash
   firebase deploy --only functions
   ```
4. Point your gateway webhook URL to the deployed `paymentWebhook` endpoint for `payment.captured` and `order.paid` events.
5. Keep `realMoneyEnabled` disabled until end-to-end sandbox webhook testing and legal compliance sign-off are complete.
