// Turns one CSV row into a product, or explains why the row is invalid.
export function parseCatalogueRow(row) {
  const sku = (row.supplier_sku || '').trim().toUpperCase();
  const name = (row.name || '').trim();
  const priceText = (row.price_ex_gst || '').trim();
  const stockText = (row.stock || '').trim();

  if (!sku) return { error: 'missing SKU' };
  if (!name) return { error: 'missing name' };

  // "1,249.00" is a valid price, so remove thousands separators first.
  const price = Number(priceText.replaceAll(',', ''));
  if (!priceText || !Number.isFinite(price) || price < 0) {
    return { error: `invalid price "${priceText}"` };
  }

  if (!stockText) return { error: 'missing stock' };
  const stock = Number(stockText);
  if (!Number.isInteger(stock)) return { error: `invalid stock "${stockText}"` };
  if (stock < 0) return { error: `negative stock "${stockText}"` };

  return {
    product: {
      sku,
      name,
      category: (row.category || '').trim(),
      brand: (row.brand || '').trim(),
      uom: (row.uom || '').trim(),
      price,
      stock,
    },
  };
}
