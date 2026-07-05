// Core business logic: input validation, server-side price calculation,
// the pair's personal rule, and legal order status transitions.
// The server is the source of truth — nothing here trusts values sent by the client.

import { findPizza, findSize, findTopping } from './menu.js';

// Base rule from the exercise: at most 3 toppings per pizza.
const MAX_TOPPINGS_PER_PIZZA = 3;

// Personal rule for submitter ID ending in 5:
// "It is not allowed to order more than five pizzas in the same order."
const MAX_PIZZAS_PER_ORDER = 5;

// Valid order statuses, in their legal forward order. No skipping, no going back.
export const STATUSES = ['new', 'preparing', 'ready', 'delivered'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// A phone number may contain digits, spaces, hyphens, parentheses and an
// optional leading '+', and must contain between 7 and 15 digits overall.
const PHONE_CHARS_REGEX = /^\+?[\d\s\-()]+$/;

function isValidPhone(value) {
  if (!isNonEmptyString(value)) {
    return false;
  }
  const trimmed = value.trim();
  if (!PHONE_CHARS_REGEX.test(trimmed)) {
    return false;
  }
  const digitCount = (trimmed.match(/\d/g) || []).length;
  return digitCount >= 7 && digitCount <= 15;
}

// A name may contain Hebrew/Latin letters, spaces, hyphens, apostrophes and
// dots (e.g. "Jean-Paul", "O'Brien") - but no digits or other symbols.
const NAME_REGEX = /^[a-zA-Z֐-׿\s'.-]+$/;

function isValidName(value) {
  return isNonEmptyString(value) && NAME_REGEX.test(value.trim());
}

// An address may contain Hebrew/Latin letters, digits (house/street/apartment
// numbers) and basic punctuation, but must include at least one letter so a
// bare number or symbols alone aren't accepted as an address.
const ADDRESS_CHARS_REGEX = /^[a-zA-Z0-9֐-׿\s,./#'-]+$/;
const ADDRESS_HAS_LETTER_REGEX = /[a-zA-Z֐-׿]/;

function isValidAddress(value) {
  if (!isNonEmptyString(value)) {
    return false;
  }
  const trimmed = value.trim();
  return ADDRESS_CHARS_REGEX.test(trimmed) && ADDRESS_HAS_LETTER_REGEX.test(trimmed);
}

// Validates the incoming order body and, if valid, builds the priced pizza lines.
// Returns { ok: true, pizzas, totalPrice } or { ok: false, error }.
export function validateAndPriceOrder(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body is missing or invalid.' };
  }

  const { customerName, phone, deliveryAddress, pizzas } = body;

  // Required customer details.
  if (!isValidName(customerName)) {
    return { ok: false, error: 'customerName must contain letters only.' };
  }
  if (!isValidPhone(phone)) {
    return { ok: false, error: 'phone must be a valid phone number (7-15 digits).' };
  }
  if (!isValidAddress(deliveryAddress)) {
    return { ok: false, error: 'deliveryAddress must be a valid address.' };
  }

  // At least one pizza is required.
  if (!Array.isArray(pizzas) || pizzas.length === 0) {
    return { ok: false, error: 'At least one pizza is required.' };
  }

  // Personal rule: no more than five pizzas per order.
  if (pizzas.length > MAX_PIZZAS_PER_ORDER) {
    return {
      ok: false,
      error: `An order cannot contain more than ${MAX_PIZZAS_PER_ORDER} pizzas.`,
    };
  }

  const pricedPizzas = [];

  for (let i = 0; i < pizzas.length; i++) {
    const pizza = pizzas[i];
    if (!pizza || typeof pizza !== 'object') {
      return { ok: false, error: `Pizza #${i + 1} is invalid.` };
    }

    // Validate the pizza id against the menu.
    const menuPizza = findPizza(pizza.pizzaId);
    if (!menuPizza) {
      return { ok: false, error: `Pizza #${i + 1} has an unknown pizzaId.` };
    }

    // Validate the size id against the menu.
    const menuSize = findSize(pizza.sizeId);
    if (!menuSize) {
      return { ok: false, error: `Pizza #${i + 1} has an invalid size.` };
    }

    // Toppings are optional, but if present must be an array of known ids.
    const toppingIds = pizza.toppingIds ?? [];
    if (!Array.isArray(toppingIds)) {
      return { ok: false, error: `Pizza #${i + 1} has invalid toppings.` };
    }
    if (toppingIds.length > MAX_TOPPINGS_PER_PIZZA) {
      return {
        ok: false,
        error: `Pizza #${i + 1} cannot have more than ${MAX_TOPPINGS_PER_PIZZA} toppings.`,
      };
    }

    let toppingsPrice = 0;
    for (const toppingId of toppingIds) {
      const menuTopping = findTopping(toppingId);
      if (!menuTopping) {
        return { ok: false, error: `Pizza #${i + 1} has an unknown topping.` };
      }
      toppingsPrice += menuTopping.price;
    }

    // Line price is computed only from menu data.
    const linePrice = menuPizza.basePrice + menuSize.price + toppingsPrice;

    pricedPizzas.push({
      pizzaId: menuPizza.id,
      sizeId: menuSize.id,
      toppingIds: [...toppingIds],
      linePrice,
    });
  }

  const totalPrice = pricedPizzas.reduce((sum, p) => sum + p.linePrice, 0);

  return { ok: true, pizzas: pricedPizzas, totalPrice };
}

// Checks whether a status value is one of the known statuses.
export function isValidStatus(status) {
  return STATUSES.includes(status);
}

// A transition is legal only if it moves exactly one step forward.
// new -> preparing -> ready -> delivered. No skipping, no going back.
export function isLegalTransition(currentStatus, nextStatus) {
  const currentIndex = STATUSES.indexOf(currentStatus);
  const nextIndex = STATUSES.indexOf(nextStatus);
  if (currentIndex === -1 || nextIndex === -1) {
    return false;
  }
  return nextIndex === currentIndex + 1;
}
