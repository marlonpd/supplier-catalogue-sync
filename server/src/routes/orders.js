import { Router } from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { sendToSupplier } from '../services/placeOrder.js';

export const ordersRouter = Router();

ordersRouter.get('/', async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(100);
  res.json(orders);
});

ordersRouter.post('/', async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) {
    return res.status(400).json({ message: 'Idempotency-Key header is required' });
  }

  // Same key again: return the order we already have, never create a second one.
  const existing = await Order.findOne({ idempotencyKey: key });
  if (existing) return res.status(200).json(existing);

  const { sku, qty } = req.body ?? {};
  if (typeof sku !== 'string' || !sku.trim()) {
    return res.status(400).json({ message: 'sku is required' });
  }
  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ message: 'qty must be a whole number of at least 1' });
  }

  const product = await Product.findOne({ sku: sku.trim().toUpperCase() });
  if (!product) {
    return res.status(404).json({ message: `Unknown SKU ${sku}` });
  }

  // Save first, so the order exists before we talk to the supplier.
  const order = new Order({ idempotencyKey: key, sku: product.sku, qty });
  order.reference = `MKT-${order._id}`;

  try {
    await order.save();
  } catch (err) {
    // Two requests with the same key at the same moment: the unique index lets only one in.
    if (err.code === 11000) {
      return res.status(200).json(await Order.findOne({ idempotencyKey: key }));
    }
    throw err;
  }

  await sendToSupplier(order);
  res.status(201).json(order);
});
