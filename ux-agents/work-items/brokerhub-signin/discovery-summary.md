# Discovery summary: BrokerHub sign-in and access recovery

> **Synthetic, for the demo.** Stands in for the Insight agent's output. The
> themes below are **assumptions written for the demo, not research
> findings**. No users were spoken to, and there are no quotations or
> numbers. In a real run, Insight would cite a source for every theme.

## Sources
- SRC-01: `prototypes/brokerhub-login/prototype-build-spec.md` (24 November 2026): scope, the rule never to reveal whether an account exists, and open question Q3.
- SRC-02: `ux-agents/work-items/brokerhub-signin/feature-card.md` (synthetic).

## Themes
### T1: Being locked out stops the working day (assumption)
A broker who can't sign in can't quote or service clients until they're back in. Speed matters more than anything else. Evidence: SRC-02 problem statement only.

### T2: Not every broker can reach the email (assumption)
Some use shared or restricted mailboxes, or have left the firm's email system. An email-only route leaves them stuck. Evidence: SRC-01, Q3 is open.

### T3: Brokers don't always know what went wrong (assumption)
Forgotten password, a mistyped address, an address that's changed, or an account that's been switched off all look the same from the sign-in screen. Evidence: none; to research.

### T4: Firms want control over who has access (assumption)
Firm administrators manage colleagues' access, and may need to be involved when someone's locked out. Evidence: SRC-02 users field only.

### T5: Security and privacy can't be traded away (constraint)
Nothing may reveal whether an account exists. Evidence: SRC-01, section 1.

## Pain points, ranked
1. T1, waiting on support to get back in
2. T2, no route without the email
3. T3, not knowing which problem you have

## Baselines (LogRocket)
Not available. No LogRocket data for this fictional product.

## Evidence gaps
- T2, T3, T4: need research with real brokers and firm administrators.
- How many recovery attempts end in a support contact: need support data.

All personal data removed: yes (there was none).
