import { useState } from 'react';
import { createOrder, getOrder } from '../api.js';

const MAX_TOPPINGS = 3; // base rule from the exercise
const MAX_PIZZAS = 5; // personal rule (submitter ID ends in 5)

// Computes the estimated price of one cart line from the menu.
// This is only an estimate for the UI — the final price comes from the server.
function linePrice(menu, line) {
  const pizza = menu.pizzas.find((p) => p.id === line.pizzaId);
  const size = menu.sizes.find((s) => s.id === line.sizeId);
  const toppings = line.toppingIds.reduce((sum, id) => {
    const t = menu.toppings.find((x) => x.id === id);
    return sum + (t ? t.price : 0);
  }, 0);
  return (pizza?.basePrice || 0) + (size?.price || 0) + toppings;
}

// Mirrors the server's input validation for immediate UI feedback.
// The server remains the binding source of truth.
function isValidPhone(value) {
  const trimmed = value.trim();
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) return false;
  const digitCount = (trimmed.match(/\d/g) || []).length;
  return digitCount >= 7 && digitCount <= 15;
}

function isValidName(value) {
  return /^[a-zA-Z֐-׿\s'.-]+$/.test(value.trim());
}

function isValidAddress(value) {
  const trimmed = value.trim();
  return /^[a-zA-Z0-9֐-׿\s,./#'-]+$/.test(trimmed) && /[a-zA-Z֐-׿]/.test(trimmed);
}

function nameOf(list, id) {
  return list.find((x) => x.id === id)?.name || id;
}

export default function CustomerView({ menu }) {
  // Current pizza being built.
  const [pizzaId, setPizzaId] = useState('');
  const [sizeId, setSizeId] = useState('');
  const [toppingIds, setToppingIds] = useState([]);

  // Cart, customer details, and messages.
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [message, setMessage] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  // Order tracking.
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackError, setTrackError] = useState('');

  if (!menu) {
    return <p>Loading menu…</p>;
  }

  function toggleTopping(id) {
    setToppingIds((current) => {
      if (current.includes(id)) {
        return current.filter((t) => t !== id);
      }
      if (current.length >= MAX_TOPPINGS) {
        setMessage(`You can choose at most ${MAX_TOPPINGS} toppings per pizza.`);
        return current;
      }
      setMessage('');
      return [...current, id];
    });
  }

  function addToCart() {
    setMessage('');
    if (!pizzaId || !sizeId) {
      setMessage('Please choose a pizza and a size.');
      return;
    }
    // Personal rule guard on the client (the server enforces it too).
    if (cart.length >= MAX_PIZZAS) {
      setMessage(`You cannot order more than ${MAX_PIZZAS} pizzas in one order.`);
      return;
    }
    setCart([...cart, { pizzaId, sizeId, toppingIds }]);
    // Reset the builder for the next pizza.
    setPizzaId('');
    setSizeId('');
    setToppingIds([]);
  }

  function removeFromCart(index) {
    setCart(cart.filter((_, i) => i !== index));
  }

  const estimatedTotal = cart.reduce((sum, line) => sum + linePrice(menu, line), 0);

  async function handleCheckout() {
    setMessage('');
    setConfirmation(null);

    if (cart.length === 0) {
      setMessage('Your cart is empty.');
      return;
    }
    if (!customerName.trim() || !phone.trim() || !deliveryAddress.trim()) {
      setMessage('Please fill in name, phone and delivery address.');
      return;
    }
    if (!isValidName(customerName)) {
      setMessage('Please enter a name with letters only.');
      return;
    }
    if (!isValidPhone(phone)) {
      setMessage('Please enter a valid phone number (digits only, 7-15 digits).');
      return;
    }
    if (!isValidAddress(deliveryAddress)) {
      setMessage('Please enter a valid delivery address.');
      return;
    }

    // Simulated payment — no real charge, no card details are stored.
    setMessage('Processing payment…');

    try {
      const order = await createOrder({
        customerName,
        phone,
        deliveryAddress,
        pizzas: cart,
      });
      // Payment "succeeded" and the order was created on the server.
      setConfirmation(order);
      setMessage('');
      // Pre-fill the tracking box with the new order's id, since this is the
      // only place the id is ever shown — the customer must note it down.
      setTrackId(order.id);
      // Clear the cart for the next order.
      setCart([]);
      setPizzaId('');
      setSizeId('');
      setToppingIds([]);
    } catch (err) {
      setMessage(`Order failed: ${err.message}`);
    }
  }

  async function handleTrack() {
    setTrackError('');
    setTrackedOrder(null);
    if (!trackId.trim()) {
      setTrackError('Please enter an order id.');
      return;
    }
    try {
      const order = await getOrder(trackId.trim());
      setTrackedOrder(order);
    } catch (err) {
      setTrackError(err.message);
    }
  }

  return (
    <div className="customer-view">
      {/* Menu received from the server */}
      <section className="panel" data-testid="menu-list">
        <h2>Menu</h2>
        <div className="menu-columns">
          <div>
            <h3>Pizzas</h3>
            {menu.pizzas.map((p) => (
              <label key={p.id} className="menu-item">
                <input
                  type="radio"
                  name="pizza"
                  checked={pizzaId === p.id}
                  onChange={() => setPizzaId(p.id)}
                />
                {p.name} — ₪{p.basePrice}
              </label>
            ))}
          </div>
          <div>
            <h3>Size</h3>
            {menu.sizes.map((s) => (
              <label key={s.id} className="menu-item">
                <input
                  type="radio"
                  name="size"
                  checked={sizeId === s.id}
                  onChange={() => setSizeId(s.id)}
                />
                {s.name} — ₪{s.price}
              </label>
            ))}
          </div>
          <div>
            <h3>Toppings (up to {MAX_TOPPINGS})</h3>
            {menu.toppings.map((t) => (
              <label key={t.id} className="menu-item">
                <input
                  type="checkbox"
                  checked={toppingIds.includes(t.id)}
                  onChange={() => toggleTopping(t.id)}
                />
                {t.name} — ₪{t.price}
              </label>
            ))}
          </div>
        </div>
        <button onClick={addToCart}>Add pizza to cart</button>
      </section>

      {/* Cart */}
      <section className="panel" data-testid="cart">
        <h2>Cart ({cart.length}/{MAX_PIZZAS})</h2>
        {cart.length === 0 ? (
          <p>No pizzas yet.</p>
        ) : (
          <ul className="cart-list">
            {cart.map((line, i) => (
              <li key={i}>
                {nameOf(menu.pizzas, line.pizzaId)} ({nameOf(menu.sizes, line.sizeId)})
                {line.toppingIds.length > 0 &&
                  ' + ' + line.toppingIds.map((t) => nameOf(menu.toppings, t)).join(', ')}
                {' — ₪'}
                {linePrice(menu, line)}
                <button className="link" onClick={() => removeFromCart(i)}>
                  remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Order summary panel: items, subtotals and the estimated total */}
      <section className="panel" data-testid="order-summary-panel">
        <h2>Order Summary</h2>
        {cart.map((line, i) => (
          <div key={i} className="summary-row">
            <span>
              {nameOf(menu.pizzas, line.pizzaId)} ({nameOf(menu.sizes, line.sizeId)})
            </span>
            <span>₪{linePrice(menu, line)}</span>
          </div>
        ))}
        <div className="summary-row total">
          <span>Estimated total</span>
          <span>₪{estimatedTotal}</span>
        </div>
        <p className="hint">The final price is calculated by the server.</p>

        <div className="fields">
          <input
            placeholder="Full name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <input
            placeholder="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <input
            placeholder="Delivery address"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
          />
        </div>

        <button data-testid="checkout-button" onClick={handleCheckout}>
          Pay &amp; place order
        </button>
        {message && <p className="message">{message}</p>}
      </section>

      {/* Confirmation shown after a successful order */}
      {confirmation && (
        <section className="panel confirmation" data-testid="order-confirmation">
          <h2>Order confirmed ✓</h2>
          <p>
            Order number: <strong>{confirmation.id}</strong>
          </p>
          <p>
            Current status: <strong>{confirmation.status}</strong>
          </p>
          <p>
            Total charged (from server): <strong>₪{confirmation.totalPrice}</strong>
          </p>
          <p className="hint">
            Save this order number — it's the only way to check your order's
            status later. It's already filled in below.
          </p>
        </section>
      )}

      {/* Track an existing order by id */}
      <section className="panel">
        <h2>Track an order</h2>
        <div className="track-row">
          <input
            placeholder="Order id"
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
          />
          <button onClick={handleTrack}>Check status</button>
        </div>
        {trackError && <p className="error">{trackError}</p>}
        {trackedOrder && (
          <p>
            Order {trackedOrder.id}: status <strong>{trackedOrder.status}</strong>,
            total ₪{trackedOrder.totalPrice}
          </p>
        )}
      </section>
    </div>
  );
}
