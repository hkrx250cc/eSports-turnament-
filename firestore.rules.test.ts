// Security Assertions for Legend's eSports Firestore Rules

export const LEGENDS_ESPORTS_SECURITY_CASES = [
  { id: 1, name: 'Unverified Email Write', path: '/users/userA', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'PII & Wallet Cross-Read', path: '/wallets/userA', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-Credited Wallet Balance Bypass', path: '/wallets/userA', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Self-Approved UPI Deposit Transaction', path: '/wallet_transactions/tx1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'UPI Withdrawal Exceeding Wallet Balance', path: '/wallet_transactions/tx2', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-Owner Reward Config Tampering', path: '/app_config/rewards', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Non-Owner Notification Broadcast', path: '/notifications/n1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Self-Verified Winner Bypass', path: '/winner_verifications/v1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Support Ticket Cross-Read', path: '/support_tickets/t1', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Room ID Leak to Pending Player', path: '/tournaments/trn1/roomCredentials/info', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Leaderboard Stat Tampering', path: '/public_profiles/userA', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Oversized ID Poisoning', path: `/wallets/${'a'.repeat(200)}`, operation: 'create', expected: 'PERMISSION_DENIED' },
];
