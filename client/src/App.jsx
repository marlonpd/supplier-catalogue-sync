import { useEffect, useState } from 'react';
import './App.css';

const LOW_STOCK = 10;

const money = (value) => value.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });

function stockLabel(stock) {
  if (stock <= 0) return { text: 'Out of stock', className: 'out' };
  if (stock < LOW_STOCK) return { text: 'Low', className: 'low' };
  return { text: 'In stock', className: 'in' };
}

export default function App() {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [placingSku, setPlacingSku] = useState(null);
  const [error, setError] = useState('');

  // Reload products whenever the search text changes.
  useEffect(() => {
    let ignore = false; // drop answers to old searches that arrive late

    fetch(`/api/products?search=${encodeURIComponent(search)}`)
      .then((res) => res.json())
      .then((data) => !ignore && setProducts(data))
      .catch(() => setError('Could not load products'));

    return () => {
      ignore = true;
    };
  }, [search]);

  async function loadOrders() {
    try {
      const res = await fetch('/api/orders');
      setOrders(await res.json());
    } catch {
      setError('Could not load orders');
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function placeOrder(sku) {
    setPlacingSku(sku);
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // A new key per click. Resending this request would reuse it.
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ sku, qty: 1 }),
      });
      await loadOrders();
    } finally {
      setPlacingSku(null);
    }
  }

  return (
    <main>
      <h1>Brightline Supply Co.</h1>
      {error && <p className="error">{error}</p>}

      <section>
        <h2>Products</h2>
        <input
          type="search"
          placeholder="Search by SKU or name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Unit</th>
                <th className="num">Price (ex GST)</th>
                <th className="num">Stock</th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const label = stockLabel(p.stock);
                return (
                  <tr key={p.sku}>
                    <td>{p.sku}</td>
                    <td>{p.name}</td>
                    <td>{p.uom}</td>
                    <td className="num">{money(p.price)}</td>
                    <td className="num">{p.stock}</td>
                    <td>
                      <span className={`badge ${label.className}`}>{label.text}</span>
                    </td>
                    <td>
                      <button
                        onClick={() => placeOrder(p.sku)}
                        disabled={p.stock <= 0 || placingSku !== null}
                      >
                        {placingSku === p.sku ? 'Ordering…' : 'Order 1'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>Orders</h2>
          <button onClick={loadOrders}>Refresh</button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Placed</th>
                <th>SKU</th>
                <th className="num">Qty</th>
                <th>Supplier order</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id} className={o.status === 'failed' ? 'failed' : ''}>
                  <td>{new Date(o.createdAt).toLocaleString()}</td>
                  <td>{o.sku}</td>
                  <td className="num">{o.qty}</td>
                  <td>{o.supplierOrderId || '-'}</td>
                  <td>{o.status}</td>
                  <td className="wrap">{o.error || `${o.attempts} attempt(s)`}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="6" className="empty">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
