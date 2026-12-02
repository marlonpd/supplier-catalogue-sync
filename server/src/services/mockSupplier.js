// A fake Brightline API. Every call fails about 30% of the time,
// like a flaky network or a busy supplier.
import { Product } from '../models/Product.js';

const FAIL_RATE = 0.3;

// The supplier remembers our reference, so sending the same order
// twice returns the first one instead of creating a duplicate.
const ordersByReference = new Map();

function maybeFail() {
  if (Math.random() < FAIL_RATE) {
    throw new Error('Supplier unavailable');
  }
}

// GET /stock/{sku}
export async function checkStock(sku) {
  maybeFail();
  const product = await Product.findOne({ sku });
  return { sku, available: product ? product.stock : 0 };
}

// POST /orders
export async function createOrder({ reference, items }) {
  maybeFail();
  if (ordersByReference.has(reference)) {
    return ordersByReference.get(reference);
  }
  // Time-based id, so ids stay unique when the server restarts.
  const order = { order_id: `BO-${Date.now()}`, status: 'received', items };
  ordersByReference.set(reference, order);
  return order;
}
