import { useEffect, useState } from 'react';
import { getMenu } from './api.js';
import CustomerView from './components/CustomerView.jsx';
import EmployeeView from './components/EmployeeView.jsx';
import DeliveryView from './components/DeliveryView.jsx';

// Single page with a role switcher. Each role sees its own area.
const ROLES = [
  { id: 'customer', label: 'Customer' },
  { id: 'employee', label: 'Restaurant Employee' },
  { id: 'delivery', label: 'Delivery Person' },
];

export default function App() {
  const [role, setRole] = useState('customer');

  // The menu is loaded once from the server and passed down.
  // The client never hardcodes the required menu items.
  const [menu, setMenu] = useState(null);
  const [menuError, setMenuError] = useState('');

  useEffect(() => {
    getMenu()
      .then(setMenu)
      .catch((err) => setMenuError(err.message));
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>🍕 Pizza Ordering System</h1>
        <nav className="role-tabs">
          {ROLES.map((r) => (
            <button
              key={r.id}
              className={role === r.id ? 'tab active' : 'tab'}
              onClick={() => setRole(r.id)}
            >
              {r.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {menuError && (
          <p className="error">
            Could not load the menu from the server: {menuError}. Make sure the
            server is running on port 3001.
          </p>
        )}

        {role === 'customer' && <CustomerView menu={menu} />}
        {role === 'employee' && <EmployeeView />}
        {role === 'delivery' && <DeliveryView />}
      </main>
    </div>
  );
}
