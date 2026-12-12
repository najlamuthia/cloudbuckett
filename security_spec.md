# Security Specification — Bucket Storage (Firestore)

## 1. Data Invariants
1. Every `UserProfile` document at `/users/{userId}` belongs strictly to `request.auth.uid == userId`, with zero public/cross-user reads or listing.
2. Every `Bucket` at `/users/{userId}/buckets/{bucketId}` must have `bucketId == name`, `ownerId == request.auth.uid`, valid lowercase bucket naming (`^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$`), and `createdAt == request.time`.
3. Every `Folder` at `/users/{userId}/folders/{folderId}` cannot exist without an existing parent bucket (`existsAfter(/databases/$(database)/documents/users/$(userId)/buckets/$(incoming().bucketName))`) belonging to the same user.
4. Every `StoredFile` at `/users/{userId}/files/{fileId}` cannot exist without an existing parent bucket (`existsAfter(...)`), valid `fileType` in `['PDF', 'DOCX', 'XLSX', 'JPG']`, non-negative `fileSize`, and bounded `sampleContent` (`<= 4000` chars).
5. All writes require verified email (`request.auth.token.email_verified == true`), strict key allowlists (`hasAll` + `hasOnly`), and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/list on `/users/u1/buckets`
2. Cross-user read on `/users/u2` by `u1`
3. Cross-user list on `/users/u2/files` by `u1`
4. Shadow field injection (`isAdmin: true`) when creating `/users/u1`
5. Identity spoofing (`ownerId: 'u2'`) when creating `/users/u1/buckets/bucket-akademik`
6. Invalid bucket ID (`bucketId: '../../bad'` or `'Bucket_Uppercase'`)
7. Client-forged `createdAt` timestamp instead of `request.time`
8. Unverified email user (`email_verified: false`) writing a bucket
9. Orphaned folder referencing non-existent `bucketName: 'ghost-bucket'`
10. Orphaned file referencing non-existent `bucketName: 'ghost-bucket'`
11. Invalid `fileType: 'EXE'` or negative `fileSize: -10` on `StoredFile`
12. Value poisoning (`description` > 200 chars or `sampleContent` > 4000 chars, or modifying immutable `createdAt`/`ownerId` on update)
