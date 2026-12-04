# Spec: BrokerHub sign-in and access recovery

> **Synthetic demo work item.** BrokerHub is fictional and there's no customer
> data. This is the one living document for the work item: every agent updates
> its own section and the "At a glance" box, and never rewrites anyone else's.

## At a glance

| | |
|---|---|
| Stage | Explore: done. **Waiting for the shortlist gate.** |
| Waiting for | Lead and reviewing designers, PM, engineer |
| Recommended shortlist | Direction 3 (helper), with direction 5 as its "ask your firm" branch, and direction 1 as the baseline |
| Next step | Hold the shortlist gate, then type `/next brokerhub-signin` and say what was chosen |
| Last updated | 4 December 2026, by Critic |

---

## 1. Context (from discovery)

**Problem.** Brokers who can't sign in have no self-service way back. They
contact support and wait.

**Outcome.** A broker who can't sign in gets back to work without contacting
support, and nothing reveals whether an account exists.

**Users.** Brokers at intermediary firms (primary). Firm administrators
(secondary).

**What we think we know.** These are synthetic assumptions for the demo, not
research findings.

| ID | Finding | Evidence |
|---|---|---|
| T1 | Being locked out stops the working day. Speed matters most. | Feature card only |
| T2 | Not every broker can reach their email (shared or restricted mailboxes). | Open question Q3 |
| T3 | Brokers don't always know what went wrong. | None yet: to research |
| T4 | Firms want control over who has access. | Feature card only |
| T5 | Nothing may reveal whether an account exists. | Constraint, SRC-01 |

**Constraints.** Never reveal whether an account exists. No real
authentication or email in any prototype. Out of scope: registration,
multifactor authentication, single sign-on.

**Success measures.** SM-01: brokers who start recovery and get back in
without support. SM-02: support contacts about sign-in. SM-03: no screen
reveals whether an account exists. Baselines: not available.

Sources: `discovery-summary.md`, `ux-brief.md`, `feature-card.md`.

## 2. Design asks

What the design has to let a broker do:

- **W1** Sign in with a work email address and password.
- **W2** Realise they can't get in, and find a way to recover.
- **W3** Recover access when they can reach their email.
- **W4** Recover access when they **can't** reach their email (open question Q3).
- **W5** Know what happens next, and how long it might take.
- **W6** Get back to work once access is restored.

States to cover: empty fields, mistyped email, wrong password, several failed
attempts, waiting for an email that hasn't arrived, an unregistered address
(must look the same as a registered one), needing the firm administrator, and
long email addresses and firm names.

Source: `worklist.md`.

## 3. Directions explored (Range)

Six greybox directions, with no design system. Open
`ux-agents/sandbox/brokerhub-signin/index.html` to click through them.

| # | Direction | The idea in one line |
|---|---|---|
| 1 | Reset by email | The route people expect: a link, an email, a new password. |
| 2 | Email me a sign-in link | Skip the password; one click signs you in. |
| 3 | "Trouble signing in?" helper | Ask what's wrong, then send the broker down the right route. |
| 4 | Everything on one screen | Every recovery route side by side, for people who know what they need. |
| 5 | Your firm lets you back in | The firm's administrator approves access. No inbox needed. |
| 6 | Help appears only when needed | A calm sign-in screen; help shows up after a failed attempt. |

**Clickable prototypes (Sketch).** No design system: type, choose, see
errors and switch scenarios.

| Prototype | File | Zip | Canvas |
|---|---|---|---|
| Direction 3, with Critic's fixes | `ux-agents/sandbox/brokerhub-signin/prototype-3-helper.html` | `prototype-3-helper.zip` | [Open in Cursor](https://cursor.com/canvas/store-91e4bcb1-eaae-4ed3-9dc0-6bf8be25da11/1c103310-9da6-433f-9619-45d0bbb5b108) |

Not posted to Azure DevOps: BrokerHub's feature card is synthetic and isn't in ADO.

## 4. Critique (Critic)

A recommendation only. **The shortlist gate decides.** Updated 4 December 2026.

### Scorecard

How well each direction meets the findings in section 1.

| # | Back to work fast (T1) | Works without email (T2) | Helps work out the problem (T3) | Involves the firm (T4) | Keeps accounts private (T5) | Build effort | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | Partly | No | No | No | Yes | Low to medium | **Baseline** |
| 2 | Yes | No | No | No | Yes | High | Not recommended |
| 3 | Partly | Partly | Yes | Partly | Yes | Medium to high | **Recommended** |
| 4 | Yes, if you know what you need | Link only | No | Link only | Yes | High | Not recommended |
| 5 | No | Yes | No | Yes | Yes | High | **Recommended as a branch of 3** |
| 6 | Partly | No | No | No | At risk | Low to medium | Not recommended |

### Recommendation

1. **Direction 3, the helper.** It's the only one aimed at brokers who don't
   know what's wrong, and it has a natural place for the "can't reach my
   email" route. Use direction 1's reset as its "forgotten password" branch.
2. **Direction 5, as direction 3's "ask your firm" branch.** It's the only
   answer to "no email access", but as the main route it makes everyone wait
   for a person.
3. **Direction 1 as the baseline** to measure the others against. It's the
   cheapest, but still new back-end work.

### Problems to solve before design

- **Direction 3:** "I'm not sure" sends brokers straight to their firm without
  helping them work out what's wrong. "Ask your firm" is a dead end if the
  firm has no administrator.
- **Direction 5:** anyone could request access in a colleague's name.
  How the administrator checks a request is genuine isn't defined.
- **Every reset route:** an expired or already-used link isn't handled.
- **Nobody** tells brokers how long things will take (W5).

### Why the others weren't recommended

- **2:** may be out of scope (a new way to sign in, not recovery), and one
  click from a shared mailbox signs someone straight in.
- **4:** too much to take in when stressed, the most expensive, and puts
  "contact support" next to the self-service routes.
- **6:** brokers have to fail before they see help, and the screen changing
  after failed attempts could reveal that an account exists.

### Questions for the gate

1. Is a firm administrator route acceptable, and does BrokerHub have that role? (Q3)
2. How would an administrator check a request is genuine?
3. Do failed attempts count towards a lockout, and is lockout in scope?
4. Is "contact support" acceptable as a last resort?
5. Research first, or design and then test? (T2, T3 and T4 are assumptions.)
6. For the engineer: do the effort ratings hold, and does BrokerHub send email today?

Full notes, direction by direction: `ux-agents/sandbox/brokerhub-signin/critique.md`.

## 5. Shortlist decision

Not held yet. After the gate, `/next brokerhub-signin` (or `/archive
brokerhub-signin`) records who decided what here and in `decision-log.md`.

## 6. Design in Figma (Extend, Align)

Not started. Needs the Figma links in `anchors.md` and the Figma connection.

## 7. Prototype and audit (Build, Audit)

Not started.

## 8. Handoff (Relay)

Not started.

---

## Change history

- 4 December 2026: work item created; Range and Critic test runs.
- 4 December 2026: Critic re-run by Laurence; findings corrected, same recommendation.
- 4 December 2026: Sketch made a clickable prototype of direction 3, with Critic's fixes for "I'm not sure" and "no administrator".
- 4 December 2026: this spec created; it replaces `status.md` as the place to see where the work item is.
