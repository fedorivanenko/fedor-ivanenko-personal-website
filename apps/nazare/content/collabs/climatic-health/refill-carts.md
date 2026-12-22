---
summary: Updating saved carts without losing the subscription
date: "2026-06-18"
---

# Old carts after a product change

A cart can outlive the product setup it was created with. When refills moved to a single variant, returning customers could still have an older variant in their cart.

## Replace the line, keep the choice

When the cart is shown, each refill line is compared with the current variant. A line that does not match is replaced by one that does, with the same purchase option and line properties. A line already being replaced is skipped, so a second render of the cart does not start the work again.

## Match plans by length

Subscription plans had been named in different ways: by days in some places and by months in others. Comparing plan IDs or names would make an existing subscription look unselected.

Plans are now also matched by length. A 28-day plan and a 1-month plan are treated as the same choice, and so are 84 days and 3 months.
