# Security and credential rotation

## Credentials exposed in repository history

Removing a secret from the latest version does not remove it from earlier Git commits. Treat every credential ever committed as compromised.

1. Cloudflare R2: revoke any previously committed access key and create a new least-privilege key scoped to the Student Hub bucket.
2. Supabase: rotate/revoke any exposed service-role or secret key. Never place a service-role key in browser code.
3. Django: generate a new high-entropy SECRET_KEY and set it only in encrypted deployment settings.
4. OpenRouter and any other API provider: revoke exposed API keys and issue replacements.
5. Review provider audit logs for unexpected use.

Do not paste replacement credentials into GitHub, issues, chat, or source files. Add them only to your hosting provider's encrypted environment-variable settings.

## Required environment settings

Use `.env.example` as a checklist. The application now requires `SECRET_KEY` and a Supabase anon/publishable key at runtime. Configure the R2 access key and secret for uploads.

Administrative access is allowlisted by `ADMIN_EMAILS` (comma-separated exact account email addresses). If empty, admin routes deny access. Set a new unpredictable `SECRET_ADMIN_PATH`; the old path must be considered public because it appeared in source history.

## Git history

The committed `.env` and earlier source revisions may remain visible in Git history. Rotate credentials first. Then consider rewriting repository history with a coordinated force-push only after backing up the repository and confirming collaborators and deployment workflows are ready.
