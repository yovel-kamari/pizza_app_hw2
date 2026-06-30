import { useEffect, useState } from 'react';
import { getOrdersByStatus, updateOrderStatus } from '../api.js';

// The delivery person sees only orders that are ready, and marks them delivered.
export default function DeliveryView() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      const ready = await getOrdersByStatus('ready');
      setOrders(ready);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markDelivered(order) {
    setError('');
    try {
      await updateOrderStatus(order.id, 'delivered');
      // Refresh the list after a successful update.
      await load();
    } catch (err) {
      setError(`Could not update order ${order.id}: ${err.message}`);
    }
  }

  return (
    <section className="panel" data-testid="delivery-orders">
      <div className="panel-header">
        <h2>Ready for delivery</h2>
        <button onClick={load}>Refresh</button>
      </div>

      {error && <p className="error">{error}</p>}

      {orders.length === 0 ? (
        <p>No orders ready for delivery.</p>
      ) : (
        <table className="orders-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.customerName}</td>
                <td>{o.phone}</td>
                <td>{o.deliveryAddress}</td>
                <td>
                  <button onClick={() => markDelivered(o)}>Mark as delivered</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
