# Registration readiness — v5.0.0

Public registration remains closed. Owner generally confirmed dashboard closure and frontend `VITE_AUTH_SIGNUP_ENABLED=false`; no separate final server-side probe was supplied. Client signup also requires configured email auth and a valid non-placeholder privacy address. Frontend flags are not a server security boundary. Email auth enabled, phone/anonymous disabled, confirmed email required, minimum password length 8, OTP length 6 and expiry 600 seconds (dashboard inspection). Local redirect configuration verified; actual production origin pending.

Before opening registration: approve privacy notice, retention, eligibility and age/consent requirements; verify monitored contact and email delivery limits; confirm authoritative server configuration, production URLs, recovery and redirect behavior, and deployed security gates. Obtain owner authorization. Rollback closes both frontend and server signup. No paid SMS or email service is assumed.
