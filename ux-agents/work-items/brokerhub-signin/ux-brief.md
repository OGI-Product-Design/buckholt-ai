# UX brief: BrokerHub sign-in and access recovery

> **Stand-in, synthetic.** In the full demo this file comes from the Brief
> agent in Microsoft 365 Copilot, brought in by `/archive`. This version was
> written by hand from `feature-card.md` so the Cursor agents can be tried
> without Copilot. Master copy: none yet (would be SharePoint).

## Problem
Brokers who can't sign in have no self-service way back. They contact support and wait.

## Outcome
A broker who can't sign in gets back to work without contacting support. Sign-in and recovery never reveal whether an account exists.

## Products and styling mode
BrokerHub (fictional). Buckholt. *Exploration agents ignore this section.*

## Users
Brokers at intermediary firms (primary). Firm administrators (secondary).

## Priority and quarter
High · Q1 2027 (synthetic).

## Constraints
- Never reveal whether an account exists.
- No real authentication or email in any prototype.
- Out of scope: registration, multifactor authentication, single sign-on.

## Route
**Full.** There's a new flow (recovering access), and an open question that needs exploring: what happens for brokers who never receive the email or can't reach their inbox (Q3 in `prototypes/brokerhub-login/prototype-build-spec.md`).

## Success measures
- SM-01: Share of brokers who start recovery and get back in without contacting support. Baseline not available (would come from LogRocket and support data).
- SM-02: Support contacts about sign-in. Baseline not available.
- SM-03: No screen or message reveals whether an account exists (pass or fail, checked by Audit and review).

## Scope confirmed by the PM
Not yet (stand-in).
