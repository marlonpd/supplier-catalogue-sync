# Part A: Brightline Supply Co. API review

## 1. The order flow

1. **Check stock.** At checkout we ask Brightline how many units are free (`GET /stock/{sku}`). We use `available`, not `on_hand`, which includes stock already promised to others.
2. **Place the order.** We send our reference number, the delivery address and the items (`POST /orders`). Brightline replies with their order number, which we save.
3. **Follow it to delivery.** Brightline sends us a signed message each time the order moves on (confirmed, picked, dispatched, delivered or cancelled). We check the signature before trusting it. As a safety net, we ask Brightline directly (`GET /orders/{order_id}`) about any order that has gone quiet, in case a message was lost.

## 2. Gaps and risks

| # | What is missing | Question for Brightline |
|---|---|---|
| 1 | **Duplicate orders.** If we send the same order twice (for example after a network error), nothing says whether you create a second order. We also cannot look an order up by our own reference. | If we send an order with a reference you have already seen, do you reject it or return the existing order? Can we search orders by our reference? |
| 2 | **Status messages (webhooks).** The docs say the messages are signed but not exactly how, where we get the secret, or what happens if our system is down when you send one. | How is the signature calculated, and how do we receive the secret? If a message fails, do you retry, how often, and for how long? Can messages arrive out of order? |
| 3 | **Errors and partial stock.** "Standard HTTP status codes" does not tell us what an error looks like, or what happens if you can only supply part of an order. | Can you list the errors we may receive, with an example? If you can only fill part of an order, do you reject it, split it, or back-order the rest? |
| 4 | **Prices and GST.** The catalogue has a price, but the order does not confirm one. The CSV says "ex GST", the API does not say. Some prices are "POA". | Is the API price ex or inc GST? Which price applies if it changes between stock check and order? How should we handle "POA" items? |
| 5 | **Testing.** There is no test environment, so we would be testing with real orders and real deliveries. | Do you have a test (sandbox) account where orders are not fulfilled? |

Also worth asking: the actual rate limit, and how to cancel or change an order.

## 3. The order call times out

We don't know if Brightline created the order. Resending blindly could mean two deliveries; doing nothing could mean none.

1. **Our order is already saved** before we contact Brightline, so nothing is lost. The customer sees "processing".
2. **We resend it with the same reference number.** This is safe only if Brightline confirms (question 1) that a repeated reference returns the existing order. The demo in this repository works this way.
3. **If they cannot confirm that,** we don't resend. We wait for a status message about the order. If none arrives in time, a person checks with Brightline before anything is sent again. The order is never quietly dropped or doubled.
