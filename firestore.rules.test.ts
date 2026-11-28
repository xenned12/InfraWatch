/**
 * Phase 0 Payload-First Security TDD Spec for DPWH Infra-Watch PH Firestore Rules.
 * Verifies that all 12 adversarial "Dirty Dozen" payloads are structurally covered
 * by firestore.rules invariants.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string | null;
    email?: string;
    emailVerified?: boolean;
    role?: 'citizen' | 'officer' | 'admin';
  };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Complaint Read',
    operation: 'get',
    path: '/complaints/DPWH-NCR-1001',
    actor: { uid: null },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isSignedIn() master authentication gate'
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoofing',
    operation: 'create',
    path: '/officers/attacker-uid',
    actor: { uid: 'attacker-uid', email: 'xenned12@gmail.com', emailVerified: false },
    payload: { uid: 'attacker-uid', role: 'admin', active: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser() requiring request.auth.token.email_verified == true'
  },
  {
    id: 3,
    name: 'Citizen Self-Promotion to Officer',
    operation: 'create',
    path: '/officers/citizen-a',
    actor: { uid: 'citizen-a', email: 'citizen@example.com', emailVerified: true, role: 'citizen' },
    payload: { uid: 'citizen-a', role: 'admin', active: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() gate on /officers/{officerUid} writes'
  },
  {
    id: 4,
    name: 'Cross-Citizen PII Read',
    operation: 'get',
    path: '/citizens/citizen-b',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(citizenUid) || isOfficer() on /citizens/{citizenUid}'
  },
  {
    id: 5,
    name: 'Citizen Collection Scraping',
    operation: 'list',
    path: '/citizens',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if false on /citizens'
  },
  {
    id: 6,
    name: 'Orphan Complaint Without Citizen KYC Profile',
    operation: 'create',
    path: '/complaints/DPWH-NCR-2001',
    actor: { uid: 'unregistered-uid', email: 'new@example.com', emailVerified: true },
    payload: { id: 'DPWH-NCR-2001', citizenUid: 'unregistered-uid', status: 'Submitted' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'exists(/databases/$(database)/documents/citizens/$(request.auth.uid))'
  },
  {
    id: 7,
    name: 'Citizen Identity Spoofing on Create',
    operation: 'create',
    path: '/complaints/DPWH-NCR-2002',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    payload: { id: 'DPWH-NCR-2002', citizenUid: 'citizen-b', status: 'Submitted' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().citizenUid == request.auth.uid inside isValidComplaint()'
  },
  {
    id: 8,
    name: 'State Shortcutting on Complaint Create',
    operation: 'create',
    path: '/complaints/DPWH-NCR-2003',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    payload: { id: 'DPWH-NCR-2003', citizenUid: 'citizen-a', status: 'Resolved' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: "incoming().status == 'Submitted' on complaint create"
  },
  {
    id: 9,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/complaints/DPWH-NCR-2004',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    payload: { id: 'DPWH-NCR-2004', citizenUid: 'citizen-a', isVerified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...]) inside isValidComplaint()'
  },
  {
    id: 10,
    name: 'Citizen Attempting Self-Verification Update',
    operation: 'update',
    path: '/complaints/DPWH-NCR-1001',
    actor: { uid: 'citizen-a', email: 'a@example.com', emailVerified: true, role: 'citizen' },
    payload: { status: 'Verified', remarks: 'Self verified' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOfficer() gate on /complaints/{complaintId} update'
  },
  {
    id: 11,
    name: 'Terminal State Mutation by Non-Admin Officer',
    operation: 'update',
    path: '/complaints/DPWH-NCR-RESOLVED',
    actor: { uid: 'officer-1', email: 'deo@dpwh.gov.ph', emailVerified: true, role: 'officer' },
    payload: { status: 'Crew Dispatched', remarks: 'Reopened without admin' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: "isAdmin() || (isOfficer() && existing().status != 'Resolved')"
  },
  {
    id: 12,
    name: 'Document ID & Type Value Poisoning',
    operation: 'update',
    path: '/complaints/' + 'A'.repeat(200),
    actor: { uid: 'officer-1', email: 'deo@dpwh.gov.ph', emailVerified: true, role: 'officer' },
    payload: { status: 12345, remarks: 'bad type' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(complaintId) && isValidComplaint(incoming())'
  }
];
