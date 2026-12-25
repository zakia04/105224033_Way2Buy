# Data Classification

Classification follows the current application models and the existing asset
inventory. It describes sensitivity, not a claim that every listed field is
encrypted.

| Class | Examples in Way2Buy | Current handling |
|---|---|---|
| Restricted secrets | Database URL/password, Better Auth secret, legacy admin token, AES key, X25519 private key, backup encryption key, session tokens | Environment/secret volume; `.env*`, `*.pem`, and `.lab/` are ignored by Git. Session tokens and key material must never be logged. |
| Confidential personal/order data | Account email/name; order customer name, email, phone, notes; shipping destination | Server-side access controls. New shipping addresses use the hybrid envelope; legacy AES data remains readable with its legacy key. Other order contact fields remain plaintext in the current data model. |
| Internal operational data | User IDs, roles, order status, key IDs/status, security event IDs and alert metadata | Server-only access where applicable; log events pseudonymize login identities and sanitize string fields. |
| Public catalog data | Product title, description, price, category, public location and public image fields | Returned through public catalog DTOs according to route behavior. |

The repository schema has no payment model or payment credential integration.
Do not classify a future payment flow as implemented based on planning
documents. See [`asset-inventory.md`](./asset-inventory.md) for the broader
CIA inventory and [`../keamanan.md`](../keamanan.md) for route-level
authorization details.

## Backup implications

A PostgreSQL archive can contain confidential account and order information,
including fields that are not encrypted at the column level. The backup
utility encrypts the complete archive before it is written to its final file.
Access to the separate backup key and any restore target remains sensitive.
