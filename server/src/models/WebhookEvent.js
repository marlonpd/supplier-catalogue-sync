import mongoose from 'mongoose';

// One row per supplier event we have processed, so repeats can be ignored.
const webhookEventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    type: String,
    orderId: String,
    status: String,
  },
  { timestamps: true },
);

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
