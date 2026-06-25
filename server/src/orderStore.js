// In-memory storage for orders. Data lives only for the lifetime of the process,
// exactly as required by the exercise (no database).

let orders = [];
let nextId = 1;

export function createId() {
  return String(nextId++);
}

export function saveOrder(order) {
  orders.push(order);
  return order;
}

export function getOrderById(id) {
  return orders.find((o) => o.id === id);
}

// Returns all orders, or only those matching a given status when provided.
export function listOrders(status) {
  if (status) {
    return orders.filter((o) => o.status === status);
  }
  return orders.slice();
}
