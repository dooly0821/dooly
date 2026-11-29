# Credential security

Gemini credentials must be server-only. Revoke any previously committed Gemini keys immediately; do not reuse them. Configure the three server-only variables in .env.example in your actual deployment. Choose a supported model, a new restricted API key, and a cryptographically random access token of at least 32 characters. The summary endpoint fails closed unless configured and authorized. Enter the access token only when requesting a summary; do not commit it or store it in browser storage. Rotate it if disclosed. Apply provider quotas and billing alerts. This is a shared-token containment gate, not per-user authentication or distributed rate limiting.

Firebase web configuration is public by design and is not a database authorization mechanism. Restrict the Firebase key to required Firebase APIs, verify Firestore and Storage rules, and enable appropriate Authentication and App Check before using private data. Do not revoke the Firebase browser key without checking dependent apps.

Removing a key from main does not erase old commits, clones, or deployed bundles. Rotate exposed secrets and rebuild deployments. Enable GitHub secret scanning and push protection.
