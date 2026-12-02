import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: String,
  brand: String,
  uom: String,
  price: { type: Number, required: true },
  stock: { type: Number, required: true },
});

export const Product = mongoose.model('Product', productSchema);
