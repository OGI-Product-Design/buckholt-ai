# Signed-off design: BrokerHub sign-in and access recovery

Build reads this file. It names what was signed off, so Build never works from
the sandbox.

| Item | Value |
|---|---|
| Build spec | `prototypes/brokerhub-login/prototype-build-spec.md` (read only) |
| Frames | Figma "BrokerHub Demo", section `10:639`, exported as PNGs in `prototypes/brokerhub-login/screens/` (read only) |
| Recovery link placement | D13: Option A, the standalone link below the password field (Laurence, 24 November 2026, recorded in `prototypes/brokerhub-login/PROTOTYPE.md`) |
| Review | SCR-01 to SCR-04 reviewed in Figma by Laurence, 24 November 2026 (D19 in the spec). Design review only, not user validation |
| Test tasks | TASK-01 to TASK-07, spec section 10 |

> **Two ways this file gets filled.**
>
> 1. **The real flow.** The shortlist gate chooses a direction. Laurence makes
>    the anchor screens (`anchors.md`), Extend builds the rest in Figma, Align
>    checks them, and the design sign-off gate approves them. Then replace the
>    table above with the signed-off frames, and log the gate with `/archive`.
> 2. **The fallback** (what's in the table now). It points at BrokerHub design
>    work Laurence had already done, signed off on 24 November 2026. Use it if
>    the Figma stage isn't ready in time.
