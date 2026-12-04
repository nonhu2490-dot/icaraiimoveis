# Firestore Security Specification — Icaraí Imóveis

## 1. Data Invariants
1. **Default-Deny Catch-All**: No document outside explicitly modeled collections can be read or written.
2. **PII Isolation**: Visitor `leads` contain personal contact information (`name`, `phone`, `email`). Public clients may ONLY `create` a lead with `status == 'new'` and `lgpdConsent == true`. Only verified admins may `get`, `list`, `update`, or `delete` leads.
3. **Catalog & Editorial Integrity**: Public visitors may read (`get`, `list`) `properties`, `instagramMedia`, `pages`, `neighborhoods`, `settings`, and `testimonials` (which contain zero PII). Only verified admins may write to them.
4. **Admin-Only Operational Collections**: `instagramSyncLogs`, `auditLogs`, and `admins` are never publicly readable or writable.
5. **Path ID & Payload Bounds**: Every single-document operation enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128`), strict `keys().hasAll(...) && keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, string `.size()` bounds, array `.size()` bounds, and server timestamp checks (`request.time`).
6. **Verified Admin Identity**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true` matching the provisioned owner email (`nonhu2490@gmail.com`) or an explicit document in `/admins/$(request.auth.uid)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Property Creation**: `{ "id": "hack", "title": "Fake" }` written to `/properties/hack` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User signs in with unverified email `nonhu2490@gmail.com` (`email_verified: false`) and writes `/settings/main` -> `PERMISSION_DENIED`.
3. **Lead Scraping (`list` PII)**: Unauthenticated or non-admin user queries `/leads` -> `PERMISSION_DENIED`.
4. **Lead Status Tampering on Create**: Visitor submits lead with `status: "contacted"` instead of `"new"` -> `PERMISSION_DENIED`.
5. **Lead Shadow Field Injection**: Visitor submits lead with extra `"isAdmin": true` field -> `PERMISSION_DENIED`.
6. **Lead Without LGPD Consent**: Visitor submits lead with `lgpdConsent: false` -> `PERMISSION_DENIED`.
7. **Lead Forged Timestamp**: Visitor submits lead with client-side timestamp `createdAt != request.time` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Attempt to write `/properties/a...200chars...` or `/properties/bad$id` -> `PERMISSION_DENIED`.
9. **Denial-of-Wallet Oversized String**: Visitor submits lead with `message` > 2000 chars -> `PERMISSION_DENIED`.
10. **Self-Privilege Escalation**: Non-admin user writes `/admins/{ownUid}` -> `PERMISSION_DENIED`.
11. **Audit Log Forgery**: Non-admin reads or writes `/auditLogs/{id}` -> `PERMISSION_DENIED`.
12. **Property Array Bomb**: Unbounded `media` or `features` array (> 30 items) -> `PERMISSION_DENIED`.
