// Integration tests for the REST API. They start the real Express app on a
// random free port and send real HTTP requests, checking status codes and
// bodies for every route. Run with: npm test (Node's built-in runner).

import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import app from '../src/app.js';
import { resetStore } from '../src/orderStore.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  resetStore(); // each test starts from a clean, empty store
});

// Small helper: POST a valid order and return the parsed body.
async function createValidOrder(overrides = {}) {
  const body = {
    customerName: 'Yovel',
    phone: '050-1234567',
    deliveryAddress: 'Herzl 1',
    pizzas: [{ pizzaId: 'margherita', sizeId: 'large', toppingIds: ['olives', 'corn'] }],
    ...overrides,
  };
  const res = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { res, order: await res.json() };
}

describe('GET /api/menu', () => {
  test('returns 200 with the menu', async () => {
    const res = await fetch(`${baseUrl}/api/menu`);
    assert.equal(res.status, 200);
    const menu = await res.json();
    assert.ok(Array.isArray(menu.pizzas));
    assert.ok(Array.isArray(menu.sizes));
    assert.ok(Array.isArray(menu.toppings));
  });
});

describe('POST /api/orders', () => {
  test('creates an order (201) with server-computed total and defaults', async () => {
    const { res, order } = await createValidOrder();
    assert.equal(res.status, 201);
    assert.ok(order.id);
    assert.equal(order.status, 'new');
    assert.equal(order.paymentStatus, 'paid');
    assert.equal(order.totalPrice, 58); // 35 + 15 + 4 + 4
    assert.ok(order.createdAt);
  });

  test('rejects a missing required field (400)', async () => {
    const { res } = await createValidOrder({ customerName: '' });
    assert.equal(res.status, 400);
  });

  test('rejects an order with no pizzas (400)', async () => {
    const { res } = await createValidOrder({ pizzas: [] });
    assert.equal(res.status, 400);
  });

  test('rejects a phone number containing letters (400)', async () => {
    const { res } = await createValidOrder({ phone: 'abcdefg' });
    assert.equal(res.status, 400);
  });

  test('rejects a customer name containing digits (400)', async () => {
    const { res } = await createValidOrder({ customerName: 'Yovel123' });
    assert.equal(res.status, 400);
  });

  test('rejects a delivery address with no letters (400)', async () => {
    const { res } = await createValidOrder({ deliveryAddress: '12345' });
    assert.equal(res.status, 400);
  });

  test('accepts an address containing a house number (201)', async () => {
    const { res } = await createValidOrder({ deliveryAddress: 'Herzl 1' });
    assert.equal(res.status, 201);
  });

  test('rejects more than 5 pizzas - personal rule (400)', async () => {
    const pizzas = Array.from({ length: 6 }, () => ({ pizzaId: 'margherita', sizeId: 'small' }));
    const { res } = await createValidOrder({ pizzas });
    assert.equal(res.status, 400);
  });

  test('accepts exactly 5 pizzas (201)', async () => {
    const pizzas = Array.from({ length: 5 }, () => ({ pizzaId: 'margherita', sizeId: 'small' }));
    const { res } = await createValidOrder({ pizzas });
    assert.equal(res.status, 201);
  });

  test('rejects an unknown pizza id (400)', async () => {
    const { res } = await createValidOrder({ pizzas: [{ pizzaId: 'hawaii', sizeId: 'small' }] });
    assert.equal(res.status, 400);
  });
});

describe('GET /api/orders/:id', () => {
  test('returns an existing order (200)', async () => {
    const { order } = await createValidOrder();
    const res = await fetch(`${baseUrl}/api/orders/${order.id}`);
    assert.equal(res.status, 200);
    const fetched = await res.json();
    assert.equal(fetched.id, order.id);
  });

  test('returns 404 for an unknown id', async () => {
    const res = await fetch(`${baseUrl}/api/orders/does-not-exist`);
    assert.equal(res.status, 404);
  });
});

describe('GET /api/orders?status=', () => {
  test('filters by status and returns an array', async () => {
    await createValidOrder(); // status: new
    const res = await fetch(`${baseUrl}/api/orders?status=new`);
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].status, 'new');
  });

  test('returns an empty array when nothing matches', async () => {
    await createValidOrder(); // only a "new" order exists
    const res = await fetch(`${baseUrl}/api/orders?status=delivered`);
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.deepEqual(list, []);
  });
});

describe('PATCH /api/orders/:id/status', () => {
  test('advances one legal step (200)', async () => {
    const { order } = await createValidOrder();
    const res = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'preparing' }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, 'preparing');
  });

  test('rejects an illegal skip new->ready (409)', async () => {
    const { order } = await createValidOrder();
    const res = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ready' }),
    });
    assert.equal(res.status, 409);
  });

  test('rejects a missing status field (400)', async () => {
    const { order } = await createValidOrder();
    const res = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });

  test('returns 404 for an unknown id', async () => {
    const res = await fetch(`${baseUrl}/api/orders/nope/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'preparing' }),
    });
    assert.equal(res.status, 404);
  });

  test('supports the full lifecycle new -> preparing -> ready -> delivered', async () => {
    const { order } = await createValidOrder();
    for (const status of ['preparing', 'ready', 'delivered']) {
      const res = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      assert.equal(res.status, 200);
    }
    // A delivered order cannot go back.
    const back = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ready' }),
    });
    assert.equal(back.status, 409);
  });
});
