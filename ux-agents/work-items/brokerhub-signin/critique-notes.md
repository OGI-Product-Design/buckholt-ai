# Critique: BrokerHub sign-in and access recovery

Written by Critic on 4 December 2026 (second run, replacing the earlier test run
of the same day; see the end). Directions:
`directions.md` (first drawn as HTML pages, before exploration moved to Figma). Read alongside
`ux-agents/work-items/brokerhub-signin/` (`ux-brief.md`, `discovery-summary.md`,
`worklist.md`).

**A recommendation only. The shortlist gate decides.** The discovery themes T1
to T4 are synthetic assumptions, not research, and T5 is a constraint, so every
judgement below is only as good as they are. Effort ratings are about product
and service work, and are Critic's assumptions until an engineer checks them.
Design-system fit isn't assessed here, on purpose: that starts after the gate.

A ticked edge case means the direction shows a state for it. Heavy data barely
applies to sign-in; it matters only for the administrator's queue in
direction 5.

## Direction 1: Reset by email
- User needs served: T5, because step 3 shows the same message whether or not the address is registered. T1 partly: it's self-service, but the broker waits for an email. Tasks W1, W2, W3 and W6.
- User needs missed: T2 and W4 (no route without the inbox, so Q3 stays open, as the page says). T3 (one route for every problem). T4. W5 only partly: it says what happens next, not how long.
- Edge cases: empty [ ] error [ ] loading [ ] permissions [ ] heavy data [ ] long text [ ]. The page names the wait for an email that doesn't arrive but leaves it unsolved, so loading isn't ticked. Missing: wrong password on sign-in, an empty or mistyped email, an expired or already-used reset link, a new password that fails the rules, and a long address inside the step 3 message.
- Constraints: none found.
- Build effort: low to medium, because the brief says brokers have "no self-service way back" today, so the reset service itself (one-time tokens, expiry, sending the email) is new back-end work, even though it's a well-known pattern. *Assumption:* BrokerHub can send transactional email; not confirmed.
- Risks: for customers, brokers who can't reach their inbox are as stuck as today, and a reset link sent to a shared mailbox (T2) can be used by anyone with access to it. For the business, support contacts about sign-in (SM-02) won't fall for the T2 group.

## Direction 2: Email me a sign-in link
- User needs served: T1, the fewest steps back to work. T5, because step 2's message is neutral. Tasks W1, W2, W3 and W6.
- User needs missed: T2 and W4 (still email-only). T3. T4. W5 partly (nothing on timing).
- Edge cases: empty [ ] error [ ] loading [ ] permissions [ ] heavy data [ ] long text [ ]. Missing: the link not arriving (step 2 offers only "Use my password instead", which a locked-out broker can't do), a link that's expired or already used, opening the link on a different device, wrong password on sign-in, and a long address in the message.
- Constraints: possibly out of scope. The brief rules out multifactor authentication and single sign-on. A sign-in link is neither, but it's a new way to authenticate rather than a recovery step. **Gate to decide.**
- Build effort: high on its own, because a link that creates a session directly needs one-time tokens, expiry, session rules and a security review. *Assumption:* if direction 1's reset service exists, the token and email plumbing is shared, and the extra cost is mainly the security decision.
- Risks: for customers, the same shared-mailbox exposure as direction 1 (T2), except that one click signs someone straight in. *Assumption, not from discovery:* email security scanners that open links automatically could use up a one-time link before the broker clicks it. For the business, it puts the security team's agreement on the critical path.

## Direction 3: "Trouble signing in?" helper (guided)
- User needs served: T3 is its aim: "forgotten password", "email not arriving" and "address has changed" each get a route. T2 partly: 3b's checklist names shared mailboxes, and 3c hands over to a person. T4 partly: the firm's administrator is the way back in 3c. T5 by design (the page's note says every answer must be safe to give anyone). Tasks W2, W3 and W6, and W4 partly.
- User needs missed: T3 for the broker who needs it most: "I'm not sure" goes straight to 3c ("Ask your firm to help") with no help working out what's wrong. T1 for the commonest case, because "I've forgotten my password" is one step longer than in direction 1. W5: nothing on timing.
- Edge cases: empty [ ] error [ ] loading [x] permissions [x] heavy data [ ] long text [ ]. The wait for an email that doesn't arrive has its own step (3b), and "needs your firm" is covered (3c). Missing: wrong password on sign-in, an empty or invalid email on 3a, a "check your email" confirmation (3a goes straight to "Still waiting?"), an expired reset link, and a broker whose firm has no administrator.
- Constraints: at risk on "My work email address has changed". Any follow-up must not confirm whether the old or the new address is registered (T5, SM-03).
- Build effort: medium if 3c only points to an offline process at the firm; high if the administrator can "send a new invitation" inside BrokerHub, as 3c says, because that's direction 5's administrator tooling. The routing reuses direction 1's reset. The wording needs research, because T3 has no evidence yet.
- Risks: for customers, 3c is a dead end if the firm has no administrator or they're away: it offers only "Back to sign in". For the business, those brokers go back to support (SM-02), and the route assumes an administrator role exists (unknown, Q3).

## Direction 4: Everything on one screen (expert, dense)
- User needs served: T1 for brokers who already know which route they need. T5: the result appears in place, with a neutral message. Tasks W1, W2 and W3; W4 only as a link.
- User needs missed: T3: four routes at once, with nothing to help a stressed broker choose. T2 and T4 only as links. W5: nothing on timing.
- Edge cases: empty [ ] error [ ] loading [x] permissions [ ] heavy data [ ] long text [ ]. The in-place result says "Nothing arrived? Pick another route". Missing: all four routes lead to the same "it's on its way" message, which doesn't fit "Ask my firm's administrator" or "Contact support". Also wrong password, and a long address in the message. *Not on the worklist:* how two columns behave on a narrow screen.
- Constraints: none broken, but it includes the sign-in link (a scope question; see direction 2) and the firm route (Q3), which need their own decisions.
- Build effort: high, because it needs every route at once: reset, sign-in link, firm request and a support contact route.
- Risks: for customers, choice overload, and "pick another route" may leave several emails in flight at once. For the business, "Contact support" sits alongside the self-service routes, which works against the outcome and SM-02, and it commits to building every route before knowing which ones work.

## Direction 5: Your firm lets you back in
- User needs served: T2 and W4: the only route that doesn't depend on the broker's inbox, answering Q3. T4: firms decide who gets back in. T5: step 3's message is the same for everyone.
- User needs missed: T1 and W3 for everyone, not only when the administrator is away. "Ask your firm" is the only recovery route on the sign-in screen, so even a simple forgotten password waits on a person. T3. W5: "What happens next, and roughly how long" is marked "to decide".
- Edge cases: empty [ ] error [ ] loading [ ] permissions [x] heavy data [ ] long text [ ]. The administrator's side is shown. Missing: what the broker sees while waiting and after a decline, the administrator's view with many requests, a firm name typed differently from the firm's record, and long names and firm names (long firm names are on the worklist).
- Constraints: not broken by the screens shown. The decline route isn't shown, and must not tell the requester anything that confirms an account exists (T5, SM-03).
- Build effort: high, because it needs a request queue, matching a typed firm name to a firm, administrator tools, notifications, invitations and an identity-check process.
- Risks: for customers and the business, **impersonation**. Anyone can request access in a colleague's name and give "an email you can reach now", which can be any address, and approval sends the invitation there. "Check and approve" doesn't say how the administrator checks. For the business, a new responsibility for firms that they may not want, and an administrator role that may not exist (Q3).

## Direction 6: Help appears only when needed (minimal)
- User needs served: T1 for brokers who sign in fine (nothing in the way). T5: "That email and password don't match" and the reset message are both neutral. Tasks W1, W2, W3 and W6.
- User needs missed: T3: a broker who knows they've forgotten has to fail once before the reset link appears. T2 and W4: "I can't reach my email" is marked "route to decide". T4. W5: nothing on timing.
- Edge cases: empty [ ] error [x] loading [ ] permissions [ ] heavy data [ ] long text [ ]. One failed attempt and several in a row are both shown (several in a row is on the worklist). Missing: empty fields, an email that doesn't arrive, an expired reset link, and long text.
- Constraints: at risk. If the screen changes after "several" failed attempts, it must change in exactly the same way for an unregistered address, or the change itself reveals that an account exists (T5, SM-03). *Assumption:* this depends on how attempts are counted, which isn't defined.
- Build effort: low to medium, because it reuses direction 1's reset service; the failure count touches lockout rules, which the page labels Q4. Q4 isn't defined in the brief, discovery summary or worklist, and the brief doesn't list lockout as out of scope.
- Risks: for customers, failing first, and if failed attempts count towards a lockout, looking for help could lock the broker out. For the business, unclear until the lockout rules are known.

## Recommendation (for the shortlist gate to decide)
1. **Direction 3, the helper**, because it's the only direction aimed at T3, and it gives the "can't reach my email" route a natural home. Use direction 1's reset as its "forgotten password" branch. Before design, "I'm not sure" needs to help the broker work out the problem rather than going straight to the firm, and 3c needs a way forward when the firm can't help.
2. **Direction 5's firm route, as 3c's branch rather than the main way in**, because it's the only answer to Q3 and W4, but on its own it slows down everyone who could have reset by email (T1). It shouldn't go further until the impersonation risk has an answer.
3. **Direction 1, reset by email, as the baseline**, because it's the cheapest, and it's what directions 3 and 5 should be measured against (SM-01, SM-02). It's still new back-end work, not a given.

Not recommended: direction 2 for the scope question and the shared-mailbox risk; direction 4 for overload, cost and putting support alongside self-service; direction 6 for the forced failure, the lockout risk and the risk that the attempt count reveals an account.

## Questions for the gate
- Q3: is a firm administrator route acceptable in principle, and does BrokerHub have, or want, an administrator role? Directions 3 and 5 both depend on it.
- If there's a firm route, how does an administrator check that a request is genuine before approving it?
- Is a sign-in link (direction 2) inside this feature's scope, given that multifactor authentication and single sign-on are out of scope?
- Lockout (labelled Q4 on direction 6): do failed attempts count towards a lockout, and is lockout in scope? Not defined in the brief, discovery summary or worklist.
- W5 asks that brokers know how long things might take, and no direction says. Realistic timings (email delivery, administrator response): not available. Who can supply them?
- When nothing else works, is "contact support" an acceptable last step? Direction 3 has no last step; direction 4 offers support up front.
- T2, T3 and T4 are assumptions. Is research needed before design starts, or is it acceptable to design and then test?
- For the engineer: do the effort ratings hold, and does BrokerHub send transactional email today?

## Changes since the earlier test run
4 December 2026: Critic re-run against the same six directions. The
recommendation is unchanged. These findings changed:
- Direction 1's effort is now low to medium, not low: the brief says there's no self-service route today, so the reset service is new work.
- Loading is no longer ticked for directions 1 and 2: neither handles an email that doesn't arrive.
- An expired or used reset link is now listed as missing in every reset-based direction, not only direction 2.
- Direction 3: added that "I'm not sure" skips diagnosis, that 3c is a dead end without an administrator, and that 3c depends on direction 5's tooling if it sends invitations.
- Direction 4: added that one result message doesn't fit the firm and support routes, and that "Contact support" works against SM-02.
- Direction 5 now misses T1 and W3 for everyone, not only when the administrator is away. Withdrawn: that it "may reveal that a firm is a customer" (the message is conditional), and that its missing edge cases were "all on the worklist" (only long firm names are).
- Direction 6: added the risk that the attempt count could reveal an account. Withdrawn: that lockout is out of scope (the brief doesn't say so).
