# Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity & PII Isolation (`/users/{userId}`)**:
   - A `UserProfile` document can only be created, read, or updated by the authenticated owner whose `request.auth.uid == userId` and whose email is verified (`request.auth.token.email_verified == true`).
   - Blanket `list` queries on `/users` are strictly denied (`allow list: if false`) so no user can enumerate or scrape other users' email addresses.
   - `userId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

2. **Storefront Ownership & Immutability (`/storefronts/{storeId}`)**:
   - A `Storefront` document can only be read (`get`/`list`) or modified by its `ownerId == request.auth.uid`.
   - `storeId`, `ownerId`, and `createdAt` are immutable after creation.
   - All nested objects (`brand`, `hero`, `about`, `specialist`, `contact`) must match exact key allowlists (`hasAll` + `hasOnly`) and volumetric string/list size limits.
   - `differentiators` is strictly capped at 6 entries and `deliveryModes` at 2 allowed enum values (`'pickup' | 'delivery'`).

3. **Master Gate & Parent Existence (`/storefronts/{storeId}/products/{productId}`)**:
   - A `StorefrontProduct` cannot exist without an existing parent `/storefronts/{storeId}` document owned by `request.auth.uid`.
   - `id`, `storeId`, `ownerId`, and `createdAt` are immutable after creation.
   - `list` queries explicitly enforce BOTH `resource.data.ownerId == request.auth.uid` and parent Master Gate ownership (`get(...)`).

4. **Default-Deny Catch-All**:
   - Any path not explicitly matched under `/users/{userId}`, `/storefronts/{storeId}`, or `/storefronts/{storeId}/products/{productId}` is denied (`allow read, write: if false`).

---

## 2. The "Dirty Dozen" Adversarial Payloads

Every payload below MUST return `PERMISSION_DENIED`:

1. **Unauthenticated Write to `/users/uid1`**: Missing `request.auth`.
2. **Unverified Email Write to `/users/uid1`**: `request.auth.token.email_verified == false` with valid UID.
3. **Cross-User PII Read on `/users/uid2`**: Signed in as `uid1` attempting `getDoc('/users/uid2')`.
4. **Users Collection Scrape (`list`)**: Signed in as `uid1` attempting `getDocs(collection(db, 'users'))`.
5. **Shadow / Ghost Field Injection on `/users/uid1`**: Adding `"isAdmin": true` or `"hasActiveSubscription": true` on create or update.
6. **User ID Spoofing in Payload**: Signed in as `uid1` creating `/users/uid1` with `userId: "uid2"` or `/storefronts/uid1` with `ownerId: "uid2"`.
7. **ID Poisoning on Path Variable**: Creating `/storefronts/invalid$id!with/junk` or >128 chars ID.
8. **Client-Forged Timestamp**: Creating `/storefronts/uid1` with `createdAt: Timestamp.fromMillis(1000)` instead of `serverTimestamp()`.
9. **Immutable Field Tampering on Update**: Updating `/storefronts/uid1` with modified `ownerId` or `createdAt`.
10. **Oversized Base64 / String Exhaustion**: Writing a 200KB string into `brand.logoUrl` or `product.imageUrl` (`size() > 1000`).
11. **Orphaned / Unauthorized Product Creation**: Signed in as `uid2` creating `/storefronts/uid1/products/p1` (parent belongs to `uid1`) or creating `/storefronts/nonexistent/products/p1`.
12. **Unbounded Array / Invalid Delivery Mode**: Writing `about.differentiators` with 7 items (`> 6`) or `contact.deliveryModes: ["drone"]`.
