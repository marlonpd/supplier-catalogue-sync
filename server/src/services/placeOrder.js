import * as supplier from './mockSupplier.js';

const MAX_ATTEMPTS = 3;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Sends a saved order to the supplier, retrying up to 3 times.
// Always ends with the order saved as placed or as "failed".
export async function sendToSupplier(order) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    order.attempts = attempt;

    try {
      const stock = await supplier.checkStock(order.sku);

      // Not enough stock will not fix itself, so don't retry.
      if (stock.available < order.qty) {
        order.status = 'failed';
        order.error = `Not enough stock (${stock.available} available)`;
        return order.save();
      }

      const result = await supplier.createOrder({
        reference: order.reference,
        items: [{ sku: order.sku, qty: order.qty }],
      });

      order.supplierOrderId = result.order_id;
      order.status = result.status;
      order.error = undefined;
      return order.save();
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) await wait(200 * attempt);
    }
  }

  order.status = 'failed';
  order.error = `${lastError.message} after ${MAX_ATTEMPTS} attempts`;
  return order.save();
}
