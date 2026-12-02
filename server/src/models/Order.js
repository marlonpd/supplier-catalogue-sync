import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'pending', // saved by us, not yet accepted by the supplier
  'failed', // supplier could not take it after all retries
  // Supplier statuses (Appendix A)
  'received',
  'confirmed',
  'picked',
  'dispatched',
  'delivered',
  'cancelled',
];

const orderSchema = new mongoose.Schema(
  {
    idempotencyKey: { type: String, required: true, unique: true },
    reference: { type: String, required: true }, // our reference, sent to the supplier
    sku: { type: String, required: true },
    qty: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    supplierOrderId: { type: String, index: true },
    attempts: { type: Number, default: 0 },
    error: String,
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
