// The menu is the single source of truth for prices.
// Every pizzaId / sizeId / toppingId sent by the client is validated against this data,
// and the total price is computed only from these values (never from the client).
// Prices are in ILS (shekels). Required items and prices must not be changed.

export const menu = {
  pizzas: [
    { id: 'margherita', name: 'Margherita', basePrice: 35 },
    { id: 'vegetarian', name: 'Vegetarian', basePrice: 39 },
    { id: 'pepperoni', name: 'Pepperoni', basePrice: 42 },
  ],
  sizes: [
    { id: 'small', name: 'Small', price: 0 },
    { id: 'medium', name: 'Medium', price: 8 },
    { id: 'large', name: 'Large', price: 15 },
  ],
  toppings: [
    { id: 'olives', name: 'Olives', price: 4 },
    { id: 'mushrooms', name: 'Mushrooms', price: 4 },
    { id: 'corn', name: 'Corn', price: 4 },
    { id: 'onion', name: 'Onion', price: 4.5 },
    { id: 'extra_cheese', name: 'Extra Cheese', price: 3.5 },
  ],
};

// Lookup helpers used by the validation / pricing logic.
export function findPizza(pizzaId) {
  return menu.pizzas.find((p) => p.id === pizzaId);
}

export function findSize(sizeId) {
  return menu.sizes.find((s) => s.id === sizeId);
}

export function findTopping(toppingId) {
  return menu.toppings.find((t) => t.id === toppingId);
}
