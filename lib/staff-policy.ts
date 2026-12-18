type StaffIdentity = {
  uid?: string;
  email?: string;
  email_verified?: boolean;
  firebase?: { sign_in_provider?: string };
};
// Only call after the Firebase Admin SDK has verified the token signature,
// expiry, audience and issuer. Request bodies and client roles are never trusted.
export function isAllowedStaff(identity: StaffIdentity, allowedEmails: string): boolean {
  const owners = allowedEmails.split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  return Boolean(identity.uid && identity.email && identity.email_verified === true &&
    identity.firebase?.sign_in_provider === 'google.com' && owners.includes(identity.email.toLowerCase()));
}
