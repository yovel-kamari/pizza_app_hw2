// Express application definition (routes only, no network startup).
// Kept separate from server.js so it can be imported by tests without
// opening a fixed port. The server is the source of truth: it validates
// input, computes prices, stores orders in memory, and enforces legal
// status transitions.

import express from 'express';
import cors from 'cors';

import { menu } from './menu.js';
import { createId, saveOrder, getOrderById, listOrders } from './orderStore.js';
import {
  validateAndPriceOrder,
  isValidStatus,
  isLegalTransition,
} from './orderService.js';

const app = express();
app.use(cors());
app.use(express.json());

// GET /api/menu — return the full menu (client must load the menu from here).
app.get('/api/menu', (req, res) => {
  res.status(200).json(menu);
});

// GET /api/orders?status=... — list orders, optionally filtered by status.
// Returns an empty array when nothing matches.
// NOTE: this must be registered before '/api/orders/:id'.
app.get('/api/orders', (req, res) => {
  const { status } = req.query;
  res.status(200).json(listOrders(status));
});

// GET /api/orders/:id — fetch a single order by id.
app.get('/api/orders/:id', (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  res.status(200).json(order);
});

// POST /api/orders — create a new order after validation and server-side pricing.
app.post('/api/orders', (req, res) => {
  const result = validateAndPriceOrder(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  const order = {
    id: createId(),
    customerName: req.body.customerName.trim(),
    phone: req.body.phone.trim(),
    deliveryAddress: req.body.deliveryAddress.trim(),
    pizzas: result.pizzas,
    totalPrice: result.totalPrice,
    status: 'new',
    paymentStatus: 'paid', // payment is simulated on the client before sending
    createdAt: new Date().toISOString(),
  };

  saveOrder(order);
  res.status(201).json(order);
});

// PATCH /api/orders/:id/status — advance an order to the next legal status.
app.patch('/api/orders/:id/status', (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const { status } = req.body || {};
  if (!isValidStatus(status)) {
    return res.status(400).json({ error: 'A valid status field is required.' });
  }

  if (!isLegalTransition(order.status, status)) {
    return res.status(409).json({
      error: `Illegal status transition from '${order.status}' to '${status}'.`,
    });
  }

  order.status = status;
  res.status(200).json(order);
});

export default app;
