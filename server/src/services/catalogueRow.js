// Spreadsheet cells can be numbers or empty, so read every value as text.
// `?? ''` (not `|| ''`) keeps a stock of 0 instead of treating it as missing.
const text = (value) => String(value ?? '').trim();

// Turns one catalogue row into a product, or explains why the row is invalid.
export function parseCatalogueRow(row) {
  const sku = text(row.supplier_sku).toUpperCase();
  const name = text(row.name);
  const priceText = text(row.price_ex_gst);
  const stockText = text(row.stock);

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
      category: text(row.category),
      brand: text(row.brand),
      uom: text(row.uom),
      price,
      stock,
    },
  };
}
