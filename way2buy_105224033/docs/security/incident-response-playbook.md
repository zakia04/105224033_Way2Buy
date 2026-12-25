# Incident Response Playbook

This playbook is for an operator investigating an application alert. Actions
that affect accounts, infrastructure, or data require the authorized
operator's approval and must be recorded in the incident ticket.

## 1. Triage

1. Record the alert ID, UTC time, scenario, matched event IDs, and correlation
   IDs. Store evidence in an access-controlled location; do not copy cookies,
   passwords, private keys, or full request bodies into the ticket.
2. Confirm whether the alert came from a real runtime or the explicitly
   synthetic `security:simulate` command.
3. Check adjacent authentication, authorization, ownership, and admin events.
   Validate affected account role and session through trusted server-side
   systems.

## 2. Containment (operator action, not automated)

- For suspected credential abuse, use approved identity-provider/edge
  controls to rate-limit or temporarily restrict the affected account and
  initiate the normal credential/session revocation process.
- For privilege abuse or IDOR probing, preserve the server-side deny behavior,
  review targeted resource IDs, and use approved edge controls only if the
  operator confirms abusive traffic.
- For suspected key compromise, follow the keyring rotation/revocation
  procedure in `KEPUTUSAN.md`; preserve recoverability for encrypted records.
- Do not claim the application blocked an IP, disabled an account, or rotated
  a key unless the operator actually performed and verified that action.

## 3. Eradication and recovery

Patch the root cause, review account/session status, validate the deployment
configuration, and restore only from an authenticated backup into an
isolated target. Re-enable normal access after verification and monitor for
recurrence. The current Docker restore verification is not evidence of a live
production recovery.

## 4. Lessons learned

Document scope, timeline, evidence references, operator actions, data
affected, recovery checks, and follow-up owners. Keep sensitive evidence
restricted and retain it according to the organization's approved schedule.
