# Security Specification: Content Planner Firebase Security Rules

## 1. Data Invariants
- Each scheduled post (`contentItem`) must be owned by a authenticated user (`userId == request.auth.uid`).
- A user can only read, create, update or delete their own posts, unless sharing with their team workspace if permitted, but strictly bounded on user validation.
- All scheduled posts MUST contain valid values for platforms and statuses, with length and size limits on text parameters to prevent Denial of Wallet and ID poisoning.
- Custom generated image assets (`mediaAsset`) are private to the generating user (`userId == request.auth.uid`).
- Server timestamps are set with `request.time` to prevent client spoofing.

## 2. The "Dirty Dozen" Malicious Payloads
Here are 12 specific payloads designed to attempt identity spoofing, state bypassing, and field injection:

1. **Spoofed User Ownership (Create)**
   - Payload: `{ id: "malicious-post-1", title: "Spying", platform: "twitter", userId: "target-user-uid", status: "idea" }`
   - Intended result: `PERMISSION_DENIED` (auth.uid must exactly match `userId`).

2. **Shadow Field Injection / Ghost Field Attack (Create)**
   - Payload: `{ id: "post-1", title: "Valid Title", platform: "blog", userId: "my-uid", status: "idea", isAdminVerified: true, hacker_inject: "malicious" }`
   - Intended result: `PERMISSION_DENIED` (Strict schema validation blocks unapproved fields).

3. **Hijacking Title Updates (Update)**
   - Payload: `{ title: "Hacked Account Content", userId: "target-user-uid" }`
   - Intended result: `PERMISSION_DENIED` (Cannot overwrite another user's post).

4. **Terminal State Shuffling (Update)**
   - Modifying a post after reaching a published or locked status.
   - Intended result: `PERMISSION_DENIED` (Terminal status guard prevents revisions).

5. **Resource Poisoning with Massive ID (Create)**
   - Document ID is 1MB long.
   - Intended result: `PERMISSION_DENIED` (Path variable validation `isValidId(itemId)` rejects inputs).

6. **Spoofing Creation Date (Create)**
   - Payload: `{ id: "post-1", title: "Test", platform: "twitter", userId: "my-uid", status: "idea", createdAt: "1999-12-31" }`
   - Intended result: `PERMISSION_DENIED` (Strict requirement that `createdAt` is validated against `request.time`).

7. **Injecting Boolean Type into Number field (Update)**
   - Payload: `{ reachEstimate: true }`
   - Intended result: `PERMISSION_DENIED` (Type check validation filters incorrect values).

8. **Blanket Query Read Try (List)**
   - Loading posts table without filtering by the authenticated user's uid.
   - Intended result: `PERMISSION_DENIED` (Ensuring rules reject blanket collections without explicit ownership filters).

9. **Self-Elevating Admin Role (Create)**
   - Payload: `{ id: "post-1", title: "Test", platform: "twitter", status: "idea", role: "admin", userId: "my-uid" }`
   - Intended result: `PERMISSION_DENIED` (Cannot inject shadow roles into collections).

10. **Malicious Sibling Linkage (Create Media Asset)**
    - Creating a media asset mapped to a `contentItem` owned by another user.
    - Intended result: `PERMISSION_DENIED` (Requires validating that the associated post exists and is owned by the same user).

11. **Spoofing Email Verification Status (Login/Auth)**
    - Requesting admin or premium access with `email_verified == false`.
    - Intended result: `PERMISSION_DENIED` (Mandates `request.auth.token.email_verified == true`).

12. **Bypassing Invariant via Empty Title (Create)**
    - Payload: `{ id: "post-1", title: "", platform: "twitter", status: "idea", userId: "my-uid" }`
    - Intended result: `PERMISSION_DENIED` (Enforces title minimum length boundaries).

---

## 3. Security Rules Draft (To be implemented in firestore.rules)
Implementation covers constraints for all rules using standalone validation helpers.
