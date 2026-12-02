import { Router } from 'express';
import { Order } from '../models/Order.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { isValidSignature } from '../services/signature.js';

const SUPPLIER_STATUSES = ['received', 'confirmed', 'picked', 'dispatched', 'delivered', 'cancelled'];

export const webhooksRouter = Router();

// req.body is the raw Buffer here (see app.js), because the signature
// is calculated on the exact bytes the supplier sent.
webhooksRouter.post('/supplier', async (req, res) => {
  const signature = req.get('X-Brightline-Signature');
  if (!isValidSignature(req.body, signature, process.env.WEBHOOK_SECRET)) {
    return res.status(401).json({ message: 'Invalid signature' });
  }

  let event;
  try {
    event = JSON.parse(req.body);
  } catch {
    return res.status(400).json({ message: 'Invalid JSON' });
  }

  if (event.type !== 'order.status_changed') {
    return res.status(200).json({ message: `Ignored event type ${event.type}` });
  }
  if (!event.event_id || !event.order_id || !SUPPLIER_STATUSES.includes(event.status)) {
    return res.status(400).json({ message: 'event_id, order_id and a valid status are required' });
  }

  const order = await Order.findOne({ supplierOrderId: event.order_id });
  if (!order) {
    return res.status(404).json({ message: `Unknown order ${event.order_id}` });
  }

  // Record the event first. The unique index on eventId rejects repeats.
  try {
    await WebhookEvent.create({
      eventId: event.event_id,
      type: event.type,
      orderId: event.order_id,
      status: event.status,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(200).json({ message: 'Duplicate event ignored' });
    }
    throw err;
  }

  order.status = event.status;
  await order.save();

  res.status(200).json({ message: 'Order updated', order });
});
