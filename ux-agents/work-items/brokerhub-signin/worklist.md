# Design worklist: BrokerHub sign-in and access recovery

> **Synthetic, for the demo.** Stands in for the Map agent's output. Written as
> tasks and states, not screens, so exploration isn't tied to a layout.

## Tasks to cover
- W1: Sign in with a work email address and password.
- W2: Realise you can't get in, and find a way to recover.
- W3: Recover access when you can reach your email.
- W4: Recover access when you **can't** reach your email (open question Q3).
- W5: Know what happens next, and how long it might take, without the system
  revealing whether an account exists.
- W6: Get back to work once access is restored.

## States and edge cases
- Empty fields, mistyped email, wrong password
- Several failed attempts in a row
- Waiting: an email that hasn't arrived yet
- An address that isn't registered (must look the same as one that is)
- A broker whose firm administrator has to be involved
- Long email addresses and long firm names
