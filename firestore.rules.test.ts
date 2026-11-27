/**
 * Phase 0 Payload-First Security Specification & Dirty Dozen Assertions
 * Mirrors the invariants enforced in firestore.rules and security_spec.md.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expectedResult: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Privilege Escalation on User Registration',
    collection: 'users',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { uid: 'attacker1', email: 'attacker@example.com', fullName: 'Mallory', role: 'admin' },
  },
  {
    id: 'DD-02',
    name: 'Role Tampering on User Profile Update',
    collection: 'users',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
  {
    id: 'DD-03',
    name: 'Email Spoof Admin Bypass (unverified email)',
    collection: 'products',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { id: 'p_spoof', name: 'Spoofed Item', price: 1000 },
  },
  {
    id: 'DD-04',
    name: 'Shadow Field Injection on Product Create',
    collection: 'products',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { id: 'p1', name: 'Kurta', isVerifiedBySystem: true },
  },
  {
    id: 'DD-05',
    name: 'Unscoped Order List Scraping',
    collection: 'orders',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    payload: { query: 'all_orders_without_owner_filter' },
  },
  {
    id: 'DD-06',
    name: 'Cross-User Order Read',
    collection: 'orders',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    payload: { targetOrderOwnerId: 'user_a', requesterUid: 'user_b' },
  },
  {
    id: 'DD-07',
    name: 'Order Tracking Collection Enumeration',
    collection: 'order_tracking',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    payload: { query: 'list_all_tracking' },
  },
  {
    id: 'DD-08',
    name: 'Orphaned Order Without Atomic Tracking Record',
    collection: 'orders',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { id: 'ord_orphan', orderNumber: 'CEL-9999', trackingKey: 'CEL-9999_01700000000' },
  },
  {
    id: 'DD-09',
    name: 'Customer Cancelling Already Shipped Order',
    collection: 'orders',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    payload: { previousStatus: 'Shipped', status: 'Cancelled' },
  },
  {
    id: 'DD-10',
    name: 'Document ID Poisoning',
    collection: 'products',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { id: '../admins/hacked_id_over_limit_' + 'x'.repeat(200) },
  },
  {
    id: 'DD-11',
    name: 'Client Timestamp Forgery on Order Create',
    collection: 'orders',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-12',
    name: 'Unauthorized Newsletter & Contact Message Read',
    collection: 'newsletter_subscribers',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    payload: { requesterRole: 'customer' },
  },
];
