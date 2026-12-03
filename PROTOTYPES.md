# Live prototypes

Click and go. No build, no checkout.

> **Password protection.** On the Cloudflare deployment (the `mobius-nav`
> Worker) everything under `/prototypes/` asks for a password; ask the team
> for it. Every prototype below is served there too, at the same
> `/prototypes/<folder>/` path. The GitHub Pages links below are **not**
> protected: GitHub Pages cannot ask for a password, and while this
> repository is public the source is readable on github.com anyway. They stop
> working once the repository is made private and Pages is switched off.

## BACS — GitHub Pages

Three tabs of one application; they link to each other, so you can start
anywhere.

| Prototype | Link |
| --- | --- |
| **Originators** | https://ogi-product-design.github.io/buckholt-ai/prototypes/Originators/ |
| **BACS Import** | https://ogi-product-design.github.io/buckholt-ai/prototypes/BACS-import/ |
| **BACS Calendar** | https://ogi-product-design.github.io/buckholt-ai/prototypes/BACS-calendar/ |

Process is still a placeholder inside BACS Import.

## Configuration Hub — GitHub Pages

| Prototype | Link |
| --- | --- |
| **CH shell** | https://ogi-product-design.github.io/buckholt-ai/prototypes/CH-SHELL/ |
| **CH users** (User Management) | https://ogi-product-design.github.io/buckholt-ai/prototypes/CH-USERS/home.html |
| **CH Audit Centre** (Mobius users and Config Hub users tabs) | https://ogi-product-design.github.io/buckholt-ai/prototypes/CH-AUDIT-UM/home.html |

Seed variants: add `?seed=long-names`, `all-apps`, `test-only`,
`staged-rollout` or `live-only`. CH users also takes `?variant=only-me`.
CH Audit Centre opens a tab directly from `CH-AUDIT-UM/index.html#config-hub-users`,
`#automate` or `#third-party-services`; Test shows the empty Config Hub users tab.

## Screen Builder — GitHub Pages

| Prototype | Link |
| --- | --- |
| **Screen Builder** (line of business builder) | https://ogi-product-design.github.io/buckholt-ai/prototypes/screen-builder/ |

Add `?sample=hfisland` to open the sample straight away. Works once this
branch is merged.

## Mobius navigation — Cloudflare

| Prototype | Link |
| --- | --- |
| **Mobius navigation** | the `mobius-nav` Worker, at `/prototypes/Mobius-navigation/` |

This one is deployed separately, from `wrangler.jsonc`, behind the password
gate in `worker/index.js`. Its old URL, `/Mobius-navigation/`, still works:
`_redirects` sends it on with a 301, and the password is asked for on arrival.

## Reference pages

| Page | Link |
| --- | --- |
| **Buckholt style guide** — every documented component, rendered against the real runtime | https://ogi-product-design.github.io/buckholt-ai/tools/style-guide/ |
| **Runtime verification harness** — what renders correctly and what needs attention | https://ogi-product-design.github.io/buckholt-ai/tools/runtime-verification/ |

## If an old link 404s

The prototypes moved into `prototypes/` on 15 October 2026, so the three
BACS URLs changed. GitHub Pages has no redirect mechanism, so `404.html` at
the repository root forwards the old paths to the new ones. Nothing to do —
old links land in the right place.

## Running them locally instead

Open any `prototypes/*/index.html` straight from a checkout. Everything is
relative and nothing is compiled.
