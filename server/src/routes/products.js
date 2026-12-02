import { Router } from 'express';
import { Product } from '../models/Product.js';

export const productsRouter = Router();

// GET /api/products?search=paper  matches SKU or name, case-insensitive.
productsRouter.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = {};

  if (search) {
    // Escape regex characters so a search like "A4 (new" is taken literally.
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ sku: pattern }, { name: pattern }];
  }

  const products = await Product.find(filter).sort({ sku: 1 });
  res.json(products);
});
