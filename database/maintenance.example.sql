-- REFERENCE ONLY. Do not run without authorisation, backup and retention policy.
-- Review the latest records (read only):
SELECT id, created_at, status FROM public.enquiries ORDER BY created_at DESC LIMIT 20;

-- After the business chooses a retention period, a privileged Neon DB owner can
-- delete old enquiries in a scheduled process. This is intentionally NOT automatic.
-- Example for an approved 365-day policy (UNCOMMENT ONLY AFTER APPROVAL):
-- DELETE FROM public.enquiries WHERE created_at < now() - interval '365 days';

-- Expired limits contain only HMAC digests; delete after their window expires:
-- DELETE FROM public.enquiry_rate_limits WHERE reset_at < now() - interval '2 days';

-- Individual customer deletion requests should be verified by the business, then
-- deleted in Neon by a privileged owner. Do not grant DELETE to the public web role.
