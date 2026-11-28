# Security Specification — DPWH Infra-Watch PH Firestore Rules

## 1. Data Invariants
1. **Default-Deny Safety Net**: Any unmatched path is denied (`allow read, write: if false`).
2. **Verified Identity Mandate**: Every read/write requires `request.auth != null`, and all writes require `request.auth.token.email_verified == true`.
3. **PII Isolation**: `/citizens/{citizenUid}` holds legal name, phone, email, and selfie KYC photo. Only the owning citizen (`request.auth.uid == citizenUid`) or an authorized DPWH officer may `get` it. `list` on `/citizens` is strictly denied (`false`).
4. **No Self-Assigned Officer/Admin Roles**: Only the verified bootstrapped admin (`xenned12@gmail.com` with `email_verified == true`) or an active admin in `/officers/{uid}` can create, update, or delete `/officers/{officerUid}` records.
5. **Global Consistency Invariant**: A citizen cannot file a complaint in `/complaints/{complaintId}` unless their verified KYC profile document exists at `/citizens/$(request.auth.uid)`.
6. **Immutable Ticket Facts & Temporal Integrity**: Citizens can only create complaints with `status == 'Submitted'`, `citizenUid == request.auth.uid`, `createdAt == request.time`, and `updatedAt == request.time`. Citizens cannot update or delete complaints after submission.
7. **Action-Based Officer Updates & Terminal State Locking**: Only authorized DPWH officers (or admins) may update complaints, strictly limited to `['status', 'remarks', 'resolutionNote', 'updatedAt']`. Once a complaint reaches terminal status `'Resolved'`, non-admin officers cannot mutate it; only admins can override terminal state.
8. **Secure List Queries**: Citizens can only `list` `/complaints` where `resource.data.citizenUid == request.auth.uid`. Authorized officers may list `/complaints` for triage.
9. **Path & Volumetric Bounds**: All document IDs must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string field enforces explicit `.size()` bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Complaint Read**: Anonymous client attempts `get /complaints/DPWH-NCR-001` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with email `xenned12@gmail.com` and `email_verified: false` attempts to create `/officers/evil-uid` -> `PERMISSION_DENIED`.
3. **Officer Self-Promotion**: Standard citizen attempts to write `/officers/{theirUid}` with `role: "admin", active: true` -> `PERMISSION_DENIED`.
4. **Cross-Citizen PII Theft**: Citizen A attempts `get /citizens/{citizenBUid}` -> `PERMISSION_DENIED`.
5. **Citizens Collection Scraping**: Citizen A attempts `list /citizens` -> `PERMISSION_DENIED`.
6. **Orphan Complaint Without KYC**: Signed-in user without `/citizens/{uid}` doc attempts to create `/complaints/DPWH-NCR-999` -> `PERMISSION_DENIED`.
7. **Identity Spoofing on Complaint Create**: Citizen A creates complaint with `citizenUid: "citizen-b-uid"` -> `PERMISSION_DENIED`.
8. **State Shortcutting on Create**: Citizen A creates complaint with `status: "Resolved"` instead of `"Submitted"` -> `PERMISSION_DENIED`.
9. **Shadow Field Injection**: Citizen A creates complaint containing ghost field `isVerified: true` -> `PERMISSION_DENIED`.
10. **Citizen Self-Resolution Update**: Citizen A attempts to update their own complaint's `status` to `"Verified"` -> `PERMISSION_DENIED`.
11. **Terminal State Mutation by Non-Admin Officer**: Non-admin officer attempts to modify a complaint whose `existing().status == "Resolved"` -> `PERMISSION_DENIED`.
12. **Resource / ID Poisoning**: Attacker submits a 200-character document ID or invalid type (`status: 12345`) or backdated `createdAt` timestamp -> `PERMISSION_DENIED`.
