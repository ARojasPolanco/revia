DELETE FROM kyc_verifications;

UPDATE users
SET kyc_status = 'not_started'
WHERE kyc_status <> 'not_started';
