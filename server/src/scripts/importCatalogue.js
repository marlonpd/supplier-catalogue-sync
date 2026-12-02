import fs from 'node:fs';
import mongoose from 'mongoose';
import { parse } from 'csv-parse/sync';
import { connectDb } from '../db.js';
import { Product } from '../models/Product.js';
import { parseCatalogueRow } from '../services/catalogueRow.js';

const file = process.argv[2] || '../data/supplier_catalogue.csv';

const rows = parse(fs.readFileSync(file), { columns: true, skip_empty_lines: true });

const report = { created: 0, updated: 0, unchanged: 0, skipped: [] };
const seenSkus = new Set();

await connectDb();

for (const [index, row] of rows.entries()) {
  const line = index + 2; // +1 for the header, +1 because lines start at 1
  const { product, error } = parseCatalogueRow(row);

  if (error) {
    report.skipped.push({ line, sku: row.supplier_sku, reason: error });
    continue;
  }

  // Same SKU twice in one file: keep the first, report the rest.
  if (seenSkus.has(product.sku)) {
    report.skipped.push({ line, sku: product.sku, reason: 'duplicate SKU in file' });
    continue;
  }
  seenSkus.add(product.sku);

  // Upsert on SKU, so running the import twice never creates duplicates.
  const result = await Product.updateOne({ sku: product.sku }, { $set: product }, { upsert: true });

  if (result.upsertedCount) report.created++;
  else if (result.modifiedCount) report.updated++;
  else report.unchanged++;
}

await mongoose.disconnect();

console.log(`Created:   ${report.created}`);
console.log(`Updated:   ${report.updated}`);
console.log(`Unchanged: ${report.unchanged}`);
console.log(`Skipped:   ${report.skipped.length}`);
for (const s of report.skipped) {
  console.log(`  line ${s.line} (${s.sku || 'no SKU'}): ${s.reason}`);
}
