---
bug: 2026-12-27-expired-session-leaks-customer-data
status: fixed
severity: critical
related_spec:
---

# Bug: The next customer sees the previous customer's address book (BUG-18, TC-34)

## Report

- **Expected**: after signing in, only the customer's own data is shown.
- **Actual**: names, phone numbers and addresses of the previous customer until F5.
- **Environment**: `dev` at ca6fdc3, local backend.

## Reproduce

1. Customer A signs in and opens the address book.
2. A's password is changed on another device, so this session ends.
3. A opens the profile and is sent to sign-in, without a page load.
4. Customer B signs in on the same tab and opens the address book: A's address is shown.

## Root Cause

An expired session redirects inside the app, so the query cache survives.
`adoptCustomerCart` only replaced the cart, while addresses, orders, returns and the
wishlist are cached for 5 minutes under keys without a customer id.

**Blast radius**: both callers of `adoptCustomerCart` (password and Google sign-in).

## Fix

- Drop every query that is not on screen when a customer signs in, in
  `src/features/auth/utils/adoptCustomerCart.ts`.

## Regression Test

- `tests/customerSignIn.test.mjs`: failed on `customer-addresses/list` before the fix.

## Follow-ups

- Two tabs: when tab 2 signs out and signs in as someone else, tab 1 keeps its cache
  until it reloads. Not reproduced; adding the customer id to the keys would cover it.
