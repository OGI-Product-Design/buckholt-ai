# Critique: BrokerHub sign-in and access recovery

Written by Critic on 4 December 2026 (a test run). Directions:
`ux-agents/sandbox/brokerhub-signin/index.html`. Read alongside
`ux-agents/work-items/brokerhub-signin/` (brief, discovery summary, worklist).

**A recommendation only. The shortlist gate decides.** The discovery themes
(T1 to T5) are synthetic assumptions, not research, so every judgement below is
only as good as they are. Design-system fit isn't assessed here, on purpose: that
starts after the gate.

## Direction 1: Reset by email
- User needs served: T5 (one neutral message for everyone); T1 partly (still a wait for the email).
- User needs missed: T2 (no route without the inbox; open question Q3 stays open); T3; T4.
- Edge cases: empty [ ] error [ ] loading [x] permissions [ ] heavy data [ ] long text [ ]. Waiting for the email is shown but not solved. There's no mistyped-address or empty-field state, and no long email address in the confirmation message.
- Constraints: none broken.
- Build effort: low, because it's a standard reset email and a set-password step. *Assumption:* BrokerHub could send such an email; not confirmed.
- Risks: for customers, brokers without inbox access are as stuck as today. For the business, support contacts (SM-02) don't fall for that group.

## Direction 2: Email me a sign-in link
- User needs served: T1 (fewest steps back to work); T5, provided the message stays neutral.
- User needs missed: T2 (still email-only); T3; T4.
- Edge cases: empty [ ] error [ ] loading [x] permissions [ ] heavy data [ ] long text [ ]. There's no state for a link that's expired or already used.
- Constraints: possibly out of scope. Changing how brokers authenticate sits close to "multifactor authentication and single sign-on" being out of scope. **Gate to decide.**
- Build effort: high, because it needs a new one-time link service, expiry rules and a security review.
- Risks: for customers and the business, T2 mentions shared mailboxes. A sign-in link sent to a shared mailbox lets anyone with access to that mailbox sign in as the broker. A reset link has the same exposure, but here it's one click.

## Direction 3: "Trouble signing in?" helper (guided)
- User needs served: T3 (works out what's wrong); T2 partly (the "needs a person" branch); T5 by design (the note on the page flags the risky answer).
- User needs missed: T1 for the commonest case. "I've forgotten my password" takes one more step than direction 1. T4 only as a signpost.
- Edge cases: empty [ ] error [ ] loading [x] permissions [x] heavy data [ ] long text [ ]. Email not arriving and "needs your firm" are covered. Empty or invalid email on step 3a isn't shown.
- Constraints: at risk on "My work email address has changed". Any follow-up must not confirm whether the old or the new address is registered.
- Build effort: medium, because it reuses the reset email, but the routing and wording need careful design and research (T3 has no evidence yet).
- Risks: for customers, an extra step when they already know the problem. For the business, the "ask your firm" branch only helps if firms have an administrator role (unknown).

## Direction 4: Everything on one screen (expert, dense)
- User needs served: T1 for brokers who know which route they need; T5 (the result appears in place, neutral).
- User needs missed: T3. Four routes at once is a lot for a stressed broker who doesn't know what's wrong. T2 and T4 only as links.
- Edge cases: empty [ ] error [ ] loading [x] permissions [ ] heavy data [ ] long text [ ]. Nothing shows how two columns behave on a narrow screen.
- Constraints: none broken, but it offers routes (sign-in link, firm approval) that other directions show need their own decisions.
- Build effort: high, because it needs every route at once: reset, link, firm request and support.
- Risks: for customers, choice overload. For the business, it commits to building all routes before knowing which ones work.

## Direction 5: Your firm lets you back in
- User needs served: T2 and W4 (the only route that works without the inbox, answering Q3); T4 (firms stay in control).
- User needs missed: T1 when the administrator is away, because recovery waits on a person; T3.
- Edge cases: empty [ ] error [ ] loading [x] permissions [x] heavy data [ ] long text [ ]. The administrator's view doesn't show many requests at once, declined requests, or long firm names (all on the worklist).
- Constraints: at risk. "If your firm uses BrokerHub, its administrators will see your request" doesn't reveal an account, but it may reveal that a firm is a customer. **Security risk:** anyone can request access in a colleague's name and give their own email. Administrators would need a way to check identity before approving.
- Build effort: high, because it needs a request queue, administrator tools, notifications and an identity-check process.
- Risks: for customers, impersonation and slow approvals. For the business, a new administrator responsibility that firms may not want.

## Direction 6: Help appears only when needed (minimal)
- User needs served: T1 for the many who sign in fine (nothing in the way); T5 (a neutral failure message).
- User needs missed: T3, because a broker who knows they've forgotten must fail first. T2 is explicitly undecided. T4.
- Edge cases: empty [ ] error [x] loading [ ] permissions [ ] heavy data [ ] long text [ ]. Failed attempts are covered. The point where help grows depends on lockout rules (Q4), which are out of scope.
- Constraints: none broken. But if failed attempts count towards a lockout, making people fail to find help could lock them out.
- Build effort: low to medium, because it reuses the reset email; the failure-count logic touches lockout policy.
- Risks: for customers, being forced to fail, and possible lockout. For the business, unclear until Q4 is answered.

## Recommendation (for the shortlist gate to decide)
1. **Direction 3, the helper**, because it's the only direction aimed at T3, and it gives a natural place for the "can't reach my email" route. Use direction 1's reset as its "forgotten password" branch.
2. **Direction 5, the firm route, as a branch of direction 3 rather than the main way in**, because it's the only answer to Q3 and W4. It shouldn't go further until the identity-check risk has an answer.
3. **Direction 1, reset by email**, kept as the baseline. It's the cheapest, and it's what directions 3 and 5 should be measured against (SM-01, SM-02).

Directions 2, 4 and 6 aren't recommended: 2 for scope and the shared-mailbox risk, 4 for overload and cost, 6 for the forced-failure and lockout risk.

## Questions for the gate
- Q3: is a firm administrator route acceptable in principle, and does BrokerHub have, or want, an administrator role?
- Is a sign-in link (direction 2) inside this feature's scope, given that multifactor authentication and single sign-on are out of scope?
- Q4: do failed attempts count towards a lockout? This decides whether direction 6 is safe.
- T2 and T3 are assumptions. Is research needed before design starts, or is it acceptable to design and then test?
