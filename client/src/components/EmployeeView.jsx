import { useEffect, useState } from 'react';
import { getOrdersByStatus, updateOrderStatus } from '../api.js';

// The employee handles active orders: new -> preparing -> ready.
export default function EmployeeView() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  // Loads all active orders (new + preparing) from the server.
  async function load() {
    setError('');
    try {
      const [newOrders, preparing] = await Promise.all([
        getOrdersByStatus('new'),
        getOrdersByStatus('preparing'),
      ]);
      setOrders([...newOrders, ...preparing]);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function advance(order, nextStatus) {
    setError('');
    try {
      await updateOrderStatus(order.id, nextStatus);
      await load();
    } catch (err) {
      // Clear message when the server rejects the update (e.g. illegal transition).
      setError(`Could not update order ${order.id}: ${err.message}`);
    }
  }

  return (
    <section className="panel" data-testid="employee-orders">
      <div className="panel-header">
        <h2>Active orders</h2>
        <button onClick={load}>Refresh</button>
      </div>

      {error && <p className="error">{error}</p>}

      {orders.length === 0 ? (
        <p>No active orders.</p>
      ) : (
        <table className="orders-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Price</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.customerName}</td>
                <td>
                  {o.pizzas.map((p, i) => (
                    <div key={i}>
                      {p.pizzaId} ({p.sizeId})
                      {p.toppingIds.length > 0 && ` +${p.toppingIds.length} toppings`}
                    </div>
                  ))}
                </td>
                <td>₪{o.totalPrice}</td>
                <td>{o.status}</td>
                <td>
                  {o.status === 'new' && (
                    <button onClick={() => advance(o, 'preparing')}>
                      Start preparing
                    </button>
                  )}
                  {o.status === 'preparing' && (
                    <button onClick={() => advance(o, 'ready')}>Mark ready</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
