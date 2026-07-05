// Unit tests for the pure business logic: menu data, input validation,
// server-side pricing, the personal rule, and legal status transitions.
// Run with: npm test  (uses Node's built-in test runner, no extra libraries).

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { menu } from '../src/menu.js';
import {
  validateAndPriceOrder,
  isValidStatus,
  isLegalTransition,
} from '../src/orderService.js';

// Builds N minimal valid pizzas (Margherita / Small / no toppings).
function makePizzas(n) {
  return Array.from({ length: n }, () => ({
    pizzaId: 'margherita',
    sizeId: 'small',
    toppingIds: [],
  }));
}

const baseOrder = {
  customerName: 'Yovel',
  phone: '050-1234567',
  deliveryAddress: 'Herzl 1',
};

describe('menu (required items and exact prices)', () => {
  test('contains the required pizzas with correct prices', () => {
    const byId = Object.fromEntries(menu.pizzas.map((p) => [p.id, p.basePrice]));
    assert.equal(byId.margherita, 35);
    assert.equal(byId.vegetarian, 39);
    assert.equal(byId.pepperoni, 42);
  });

  test('contains the required sizes with correct prices', () => {
    const byId = Object.fromEntries(menu.sizes.map((s) => [s.id, s.price]));
    assert.equal(byId.small, 0);
    assert.equal(byId.medium, 8);
    assert.equal(byId.large, 15);
  });

  test('contains the required toppings with correct prices', () => {
    const byId = Object.fromEntries(menu.toppings.map((t) => [t.id, t.price]));
    assert.equal(byId.olives, 4);
    assert.equal(byId.mushrooms, 4);
    assert.equal(byId.corn, 4);
    assert.equal(byId.onion, 4.5);
    assert.equal(byId.extra_cheese, 3.5);
  });
});

describe('validateAndPriceOrder - required fields', () => {
  test('rejects a missing customer name', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: '', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a missing phone', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '   ', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a missing delivery address', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: '', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects an order with no pizzas', () => {
    const r = validateAndPriceOrder({ ...baseOrder, pizzas: [] });
    assert.equal(r.ok, false);
  });
});

describe('validateAndPriceOrder - phone format', () => {
  test('rejects letters in the phone number', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: 'abcdefg', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a phone that mixes letters and digits', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '050abc4567', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a phone that is too short', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '123', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a phone that is too long', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '1234567890123456', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('accepts a plain digit phone number', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '0501234567', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts a phone with hyphens', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '050-123-4567', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts a phone with an international +country code', () => {
    const r = validateAndPriceOrder({ ...baseOrder, phone: '+972501234567', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });
});

describe('validateAndPriceOrder - customer name format', () => {
  test('rejects a name made only of digits', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: '12345', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a name with digits mixed in', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: 'Yovel123', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects a name with symbols', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: 'abc!!!', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('accepts a plain English name', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: 'Yovel Kamari', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts a Hebrew name', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: 'יובל קמרי', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts a hyphenated name', () => {
    const r = validateAndPriceOrder({ ...baseOrder, customerName: 'Jean-Paul', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });
});

describe('validateAndPriceOrder - delivery address format', () => {
  test('rejects an address made only of digits', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: '12345', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('rejects an address made only of symbols', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: '!!!', pizzas: makePizzas(1) });
    assert.equal(r.ok, false);
  });

  test('accepts a street name with a house number', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: 'Herzl 1', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts a Hebrew address with a number', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: 'רחוב הרצל 1', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });

  test('accepts an address with an apartment number and comma', () => {
    const r = validateAndPriceOrder({ ...baseOrder, deliveryAddress: '123 Main St, Apt 4', pizzas: makePizzas(1) });
    assert.equal(r.ok, true);
  });
});

describe('validateAndPriceOrder - menu validation', () => {
  test('rejects an unknown pizza id', () => {
    const r = validateAndPriceOrder({ ...baseOrder, pizzas: [{ pizzaId: 'hawaii', sizeId: 'small' }] });
    assert.equal(r.ok, false);
  });

  test('rejects an invalid size', () => {
    const r = validateAndPriceOrder({ ...baseOrder, pizzas: [{ pizzaId: 'margherita', sizeId: 'xl' }] });
    assert.equal(r.ok, false);
  });

  test('rejects an unknown topping', () => {
    const r = validateAndPriceOrder({
      ...baseOrder,
      pizzas: [{ pizzaId: 'margherita', sizeId: 'small', toppingIds: ['pineapple'] }],
    });
    assert.equal(r.ok, false);
  });
});

describe('validateAndPriceOrder - topping limit (base rule: max 3)', () => {
  test('accepts exactly 3 toppings', () => {
    const r = validateAndPriceOrder({
      ...baseOrder,
      pizzas: [{ pizzaId: 'margherita', sizeId: 'small', toppingIds: ['olives', 'corn', 'onion'] }],
    });
    assert.equal(r.ok, true);
  });

  test('rejects 4 toppings', () => {
    const r = validateAndPriceOrder({
      ...baseOrder,
      pizzas: [{ pizzaId: 'margherita', sizeId: 'small', toppingIds: ['olives', 'corn', 'onion', 'mushrooms'] }],
    });
    assert.equal(r.ok, false);
  });
});

describe('validateAndPriceOrder - personal rule (max 5 pizzas per order)', () => {
  test('accepts exactly 5 pizzas', () => {
    const r = validateAndPriceOrder({ ...baseOrder, pizzas: makePizzas(5) });
    assert.equal(r.ok, true);
  });

  test('rejects 6 pizzas', () => {
    const r = validateAndPriceOrder({ ...baseOrder, pizzas: makePizzas(6) });
    assert.equal(r.ok, false);
  });
});

describe('validateAndPriceOrder - server-side pricing', () => {
  test('computes a single line price = base + size + toppings', () => {
    // Margherita(35) + Large(15) + Olives(4) + Corn(4) = 58
    const r = validateAndPriceOrder({
      ...baseOrder,
      pizzas: [{ pizzaId: 'margherita', sizeId: 'large', toppingIds: ['olives', 'corn'] }],
    });
    assert.equal(r.ok, true);
    assert.equal(r.pizzas[0].linePrice, 58);
    assert.equal(r.totalPrice, 58);
  });

  test('sums multiple pizzas', () => {
    // Margherita/Large/Olives+Corn = 58 ; Pepperoni(42)/Small(0) = 42 ; total 100
    const r = validateAndPriceOrder({
      ...baseOrder,
      pizzas: [
        { pizzaId: 'margherita', sizeId: 'large', toppingIds: ['olives', 'corn'] },
        { pizzaId: 'pepperoni', sizeId: 'small', toppingIds: [] },
      ],
    });
    assert.equal(r.totalPrice, 100);
  });

  test('ignores any total price sent by the client', () => {
    const r = validateAndPriceOrder({
      ...baseOrder,
      totalPrice: 9999, // must be ignored
      pizzas: [{ pizzaId: 'margherita', sizeId: 'small' }],
    });
    assert.equal(r.ok, true);
    assert.equal(r.totalPrice, 35); // real menu price, not 9999
  });
});

describe('status transitions', () => {
  test('valid statuses are recognised', () => {
    for (const s of ['new', 'preparing', 'ready', 'delivered']) {
      assert.equal(isValidStatus(s), true);
    }
    assert.equal(isValidStatus('shipped'), false);
    assert.equal(isValidStatus(undefined), false);
  });

  test('allows only single forward steps', () => {
    assert.equal(isLegalTransition('new', 'preparing'), true);
    assert.equal(isLegalTransition('preparing', 'ready'), true);
    assert.equal(isLegalTransition('ready', 'delivered'), true);
  });

  test('forbids skipping a step', () => {
    assert.equal(isLegalTransition('new', 'ready'), false);
    assert.equal(isLegalTransition('new', 'delivered'), false);
    assert.equal(isLegalTransition('preparing', 'delivered'), false);
  });

  test('forbids going backwards and staying in place', () => {
    assert.equal(isLegalTransition('ready', 'new'), false);
    assert.equal(isLegalTransition('delivered', 'ready'), false);
    assert.equal(isLegalTransition('preparing', 'preparing'), false);
  });
});
