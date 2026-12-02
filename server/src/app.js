import express from 'express';
import { ordersRouter } from './routes/orders.js';
import { productsRouter } from './routes/products.js';
import { webhooksRouter } from './routes/webhooks.js';

export const app = express();

// The webhook needs the raw body to check the signature,
// so it is mounted before the JSON parser.
app.use('/api/webhooks', express.raw({ type: '*/*' }), webhooksRouter);

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});
