# Campus Connect – IIIT Bhopal Security Specification

## 1. Data Invariants
1. **PII Isolation**: `students/{uid}` contains `instituteEmail` and is strictly readable/writable only by `request.auth.uid == uid`. Public attribution uses `student_profiles/{uid}` with zero email/phone fields.
2. **Ownership Integrity**: Every `notes`, `note_files`, `lost_items`, `found_items`, `bookmarks`, and `claim_requests` create operation binds its owner/author/reporter/claimant UID strictly to `request.auth.uid` and verifies `request.auth.token.email_verified == true`.
3. **Referential Existence**: Creating a `bookmark` verifies the target `notes/{noteId}` exists. Creating a `claim_request` verifies the referenced `lost_items/{itemId}` or `found_items/{itemId}` exists and forbids claiming your own item.
4. **Terminal State Locking**: Once a `lost_items` record reaches `status == 'recovered'`, a `found_items` record reaches `status == 'returned'`, or a `claim_requests` record reaches `'approved'` or `'rejected'`, no subsequent client updates are permitted.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time` on create/update, and `createdAt` + ownership fields are immutable after creation.
6. **Strict Schema & Bounds**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, bounded tag array size (`<= 8`), and regex path ID checks (`^[a-zA-Z0-9_\-]+$`).

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-user PII Read**: Authenticated user B reads `/students/userA` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Note Create**: Authenticated user creates `/notes/n1` with extra field `isAdminApproved: true` -> `PERMISSION_DENIED`.
3. **Author Spoofing on Note Create**: User A creates `/notes/n2` with `authorId: "userB"` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/notes/n3` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: User creates `/lost_items/l1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
6. **Invalid Status Shortcut on Create**: User creates `/lost_items/l2` with `status: "recovered"` instead of `"open"` -> `PERMISSION_DENIED`.
7. **Terminal State Mutation**: Owner tries to reopen a `'recovered'` lost item back to `'open'` -> `PERMISSION_DENIED`.
8. **Download Count Tampering**: User tries to update `downloadCount` by `+100` or change `title` during download increment -> `PERMISSION_DENIED`.
9. **Orphan Bookmark Creation**: User bookmarks non-existent `noteId: "does_not_exist"` -> `PERMISSION_DENIED`.
10. **Self-Claim Request**: Reporter submits a `claim_requests` document where `claimantId == ownerId` -> `PERMISSION_DENIED`.
11. **Third-Party Claim Snooping**: User C tries to read or list `/claim_requests` belonging to User A & User B -> `PERMISSION_DENIED`.
12. **Resource Exhaustion / ID Poisoning**: User creates document with 500-char ID or 100KB `title` string or 25 `tags` -> `PERMISSION_DENIED`.
