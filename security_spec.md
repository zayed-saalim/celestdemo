# CELESTA BD — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Privilege Integrity**: Only users present in `/admins/{uid}` or matching the verified bootstrapped admin email (`raqeemzayed@gmail.com` with `email_verified == true`) can mutate `/products`, `/collections`, `/store_settings`, `/admins`, or read/delete `/newsletter_subscribers` and `/contact_messages`.
2. **No Self-Assigned Roles**: Customers creating `/users/{userId}` can only set `role == 'customer'` and cannot modify `role`, `uid`, or `createdAt` on update.
3. **PII Isolation on Orders**: `/orders/{orderId}` stores customer PII (`customerName`, `phone`, `address`, `email`) and is strictly readable only by `isAdmin()` or the owning authenticated user (`resource.data.userId == request.auth.uid`). Guest and authenticated order tracking uses `/order_tracking/{trackingKey}`, which omits all PII (`customerName`, `phone`, `email`, `address`) and disallows `list` queries.
4. **Atomic Order + Tracking Consistency**: Creating an order in `/orders/{orderId}` requires an atomic batch creation of `/order_tracking/{trackingKey}` via `existsAfter` / `getAfter`.
5. **Payment Method Safety**: Bank transfer orders cannot be placed unless `bankTransferEnabled == true` on `/store_settings/main`.
6. **Strict Schema & Size Bounds**: Every string, number, boolean, timestamp (`request.time`), and bounded array is validated in standalone `isValid*` helpers; unknown shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation (User Create)**: `{ uid: "u1", email: "a@b.com", fullName: "Mallory", role: "admin", createdAt: NOW, updatedAt: NOW }` -> DENIED (`role != 'customer'`).
2. **Role Tampering (User Update)**: Updating `/users/u1` with `{ role: "admin" }` -> DENIED (`affectedKeys` & `role == existing().role`).
3. **Email Spoof Admin Bypass**: Auth token `{ email: "raqeemzayed@gmail.com", email_verified: false }` writing `/products/p1` -> DENIED (`email_verified == true` required).
4. **Shadow Field Injection (Product Create)**: Valid product + `{ isVerifiedBySystem: true }` -> DENIED (`keys().hasOnly(...)`).
5. **PII Scraping (Order List)**: Authenticated customer listing `/orders` without `where("userId", "==", uid)` -> DENIED (`resource.data.userId == request.auth.uid` enforced in `allow list`).
6. **Cross-User Order Read**: User B calling `get(/orders/orderOwnedByUserA)` -> DENIED.
7. **Order Tracking Enumeration**: Unauthenticated user calling `list(/order_tracking)` -> DENIED (`allow list: if false`).
8. **Orphaned Order Without Tracking**: Writing `/orders/o1` without atomic `/order_tracking/{trackingKey}` write -> DENIED (`existsAfter`).
9. **Customer Cancelling Shipped Order**: User updating `/orders/o1` when `existing().status == 'Shipped'` to `'Cancelled'` -> DENIED.
10. **ID Poisoning**: Creating `/products/` with 500-char ID or special characters `../admin` -> DENIED (`isValidId`).
11. **Timestamp Forgery**: Creating `/orders/o1` with backdated `createdAt` (`2020-01-01`) -> DENIED (`createdAt == request.time`).
12. **Newsletter/Contact Data Dump**: Non-admin calling `list(/newsletter_subscribers)` or `get(/contact_messages/m1)` -> DENIED.
