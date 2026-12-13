# Security Specification — Noi Doi Firestore Sync

## 1. Data Invariants
1. A `/couples/{pairCode}` room can only be read by its creator (`ownerUid`) or paired partner (`partnerUid`). Unauthenticated users or non-members receive `PERMISSION_DENIED`.
2. Listing `/couples` is strictly forbidden so pairing codes cannot be enumerated or scraped.
3. Joining a couple room (`update` with `partnerUid`) is allowed ONLY when `existing().partnerUid == ''` and the incoming `partnerUid == request.auth.uid`, preserving `ownerUid`, `pairCode`, and `createdAt`. The room `ownerUid` may reset `partnerUid` back to `''` to allow re-pairing a new partner session.
4. All subcollections (`secretChallenges`, `coupons`, `history`, `fantasyVotes`, `sharedSections`) enforce the Master Gate (`isCoupleMember(pairCode)`), checking `ownerUid` or `partnerUid` on the parent `/couples/{pairCode}` document.
5. `authorUid` / `updatedBy` on creates and updates must strictly equal `request.auth.uid`.
6. Terminal statuses (`status == 'dismissed'` on secrets, `status == 'redeemed'` on coupons) cannot be overwritten back into active states.
7. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
8. All strings enforce `.size()` limits, all document IDs match `^[a-zA-Z0-9_-]+$`, `sharedSections/{sectionId}` is restricted to the allowlisted section IDs, and all writes enforce `hasAll` + `hasOnly` / `affectedKeys().hasOnly(...)`.
9. Encrypted `distanceChat` messages and their `chunks` subcollection are strictly scoped to `isCoupleMember(pairCode)`, enforce `chunkCount` (`0..32`), `chunkIndex` (`0..31`), immutable `chunks`, and terminal `viewOnceConsumed: false -> true`.
10. End-to-end encrypted `vaultItems` (for shared `'both'` vault photos/videos) and their immutable binary `chunks` subcollection are strictly scoped to `isCoupleMember(pairCode)`, with all sensitive metadata encrypted inside `metaCipher` and bounded `chunkCount` (`1..32`). Strictly private `'mine'` vault items are never written to Firestore.
11. `sharedSections` accepts `'board_game'` within the strict allowlist for synchronized couple board game sessions.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read/write on `/couples/ND1234`.
2. Listing `/couples` collection to discover active pairing codes.
3. Creating `/couples/ND1234` with forged `ownerUid != request.auth.uid`.
4. Creating `/couples/ND1234` with a pre-filled `partnerUid` or extra shadow field `isAdmin: true`.
5. Third-party user attempting to join an already paired `/couples/ND1234` where `partnerUid != ''`.
6. Non-member reading or listing `/couples/ND1234/secretChallenges`, `/couples/ND1234/distanceChat`, or `/couples/ND1234/vaultItems`.
7. Creating a secret challenge, encrypted chat message, or vault item with `authorUid` spoofed to partner's UID.
8. Injecting a 10KB string into `pairCode`, `secretId`, `msgId`, or `itemId` path IDs.
9. Shadow update adding `extraField: "hack"` on `/couples/ND1234/coupons/{id}`, `/couples/ND1234/distanceChat/{msgId}`, or `/couples/ND1234/vaultItems/{itemId}`.
10. Re-opening a redeemed coupon (`status: 'redeemed'` -> `status: 'available'`) or resetting `viewOnceConsumed` back to `false`.
11. Spoofing client timestamp `createdAt` different from `request.time`.
12. Unverified email auth token (`email_verified == false`) attempting read/write.

