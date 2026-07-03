# Pizza Ordering System – Exercise 2

A simple, working implementation of a pizza ordering system, based on the design
from Exercise 1. Server side: Node.js + Express (REST API). Client side: React
(Vite). Orders are kept in the server process memory only – no database.

## Authors

- Yovel Kamari, ID 318483815 (the student submitting this assignment)
- Rafael Mishayev, ID 318628716

## Repository link

<!-- Replace with the pair's GitHub repository link before submitting -->
https://github.com/<username>/pizza_app_318483815

## Project structure

```
pizza_app_318483815/
├── server/                 Express server – the source of truth for the system
│   ├── package.json
│   ├── src/
│   │   ├── server.js       Entry point: reads the port and starts the app
│   │   ├── app.js          Express app definition and routes
│   │   ├── menu.js         Menu data (source of truth for prices) + lookup helpers
│   │   ├── orderStore.js   In-memory order storage + id generation
│   │   └── orderService.js Validation, pricing, the personal rule, legal status transitions
│   └── tests/              Automated tests (Node's built-in test runner)
│       ├── orderService.test.js  Unit tests: menu, validation, pricing, statuses
│       └── api.test.js           Integration tests for the API routes
├── client/                 React client (Vite)
│   ├── package.json
│   └── src/
│       ├── App.jsx         Role switcher (customer / employee / delivery) + menu loading
│       ├── api.js          Functions that call the server's API
│       └── components/
│           ├── CustomerView.jsx   Menu, cart, summary, mock payment, order tracking
│           ├── EmployeeView.jsx   Active orders and status updates
│           └── DeliveryView.jsx   Orders ready for delivery and marking as delivered
└── README.md
```

## Installation and running

The server and client are run in two separate terminal windows. These steps
work the same way on **Linux, macOS, and Windows** (PowerShell, Git Bash, or WSL).

**Prerequisites:** Node.js 18+ and npm.

> **Important – don't mix environments.** Vite's build tools (esbuild, rollup)
> install OS-specific native binaries under `node_modules`. If you run
> `npm install` on Windows and then try to run the client from inside WSL (or
> vice versa) on the same `node_modules` folder, you will get errors such as
> `SyntaxError: Unexpected token '*'`. Always run `npm install` from the same
> shell/OS you intend to run the app in. `node_modules` is git-ignored, so a
> fresh `git clone` + `npm install` on any single OS always works correctly.
> If you switch environments, delete `node_modules` first and reinstall.
>
> **WSL users – install on the Linux filesystem, not on `/mnt/c/...`.**
> Running `npm install` on a Windows drive mounted into WSL
> (`/mnt/c/Users/...`) can silently produce a corrupted `node_modules` (stale
> or partially-written files), which shows up as the same
> `SyntaxError: Unexpected token '*'` even after reinstalling. This is a known
> WSL/DrvFs limitation, not a project issue. The fix is to copy the project
> into your Linux home directory first, then install there:
> ```bash
> cp -r /mnt/c/path/to/pizza_app_318483815 ~/pizza_app_318483815
> cd ~/pizza_app_318483815/server && rm -rf node_modules package-lock.json && npm install
> cd ~/pizza_app_318483815/client && rm -rf node_modules package-lock.json && npm install
> ```
> This was tested end-to-end (server tests, client build, and both dev
> servers) on native WSL2 Ubuntu and works cleanly once run from `~/...`
> instead of `/mnt/c/...`. On a real Linux machine (not WSL) this issue does
> not occur at all – just clone and `npm install` normally.

### Server

```bash
cd server
npm install
npm start
```

The server listens on the port from the `PORT` environment variable, defaulting
to **3001**: `http://localhost:3001`. All routes are under the `/api` prefix.
For development with auto-restart on file changes, use `npm run dev` (nodemon)
instead of `npm start`.

### Client

```bash
cd client
npm install
npm run dev
```

The Vite dev server runs on port **5173** by default: `http://localhost:5173`.
The client talks to the server at `http://localhost:3001/api` (configured in
`client/src/api.js`). For a production build: `npm run build`.

## API routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/menu` | Return the menu |
| POST | `/api/orders` | Create an order (validation + server-side pricing) |
| GET | `/api/orders/:id` | Get an order by id |
| GET | `/api/orders?status=` | Filter orders by status (empty array if none match) |
| PATCH | `/api/orders/:id/status` | Update order status (body: `{ "status": "preparing" }`) |

Response codes: `200` success, `201` order created, `400` missing/invalid input,
`404` order not found, `409` illegal status transition.

## Automated tests

The tests use Node's built-in test runner (`node --test`) – no extra libraries.
To run:

```bash
cd server
npm test
```

The tests cover: the required menu items and exact prices, input validation,
server-side price calculation (including ignoring any price sent by the
client), the personal rule (max 5 pizzas), the 3-topping limit, all response
codes (200/201/400/404/409), and legal/illegal status transitions.

## Where the price is calculated, and why

The total price is calculated **only on the server**, in
[`server/src/orderService.js`](server/src/orderService.js) (the
`validateAndPriceOrder` function). For each pizza: `base price + size price +
sum of toppings`, with every value taken from the server's menu (`menu.js`).
The server ignores any price sent by the client. Reason: the server is the
source of truth – data coming from the browser cannot be trusted, since the
user can modify it. The price shown on the client before checkout is only an
**estimate**; the final price comes from the server's response and is shown in
the confirmation area.

## The pair's personal rule

The last digit of the submitter's ID (318483815) is **5**, so the rule is:
**an order cannot contain more than five pizzas.**

The rule is enforced on the server in
[`server/src/orderService.js`](server/src/orderService.js)
(the constant `MAX_PIZZAS_PER_ORDER = 5`) – an order with more than 5 pizzas is
rejected with `400`. There is also a client-side guard in
[`client/src/components/CustomerView.jsx`](client/src/components/CustomerView.jsx)
that prevents adding a sixth pizza to the cart and shows a message, but the
binding enforcement is on the server.

## Changes from the Exercise 1 design

The design itself was kept as is. The only adjustments are technical ones
required by the implementation: the design's classes became data structures and
REST routes (for example, `Order`'s `createOrder`, `calculateTotal`, and
`updateStatus` operations are represented by the API routes), and payment is
represented as a `paymentStatus` field on the order instead of a separate class,
since payment is only simulated.

---

## תשובות לשאלות

**1. מה ההבדל בין צד הלקוח לצד השרת במערכת שלכם?**
השרת (Express) הוא מקור האמת: הוא מאמת קלט, בודק כל מזהה מול התפריט, מחשב את
המחיר, שומר את ההזמנות בזיכרון ואוכף את מעברי המצב החוקיים. הלקוח (React) אחראי
רק לתצוגה ולאיסוף קלט מהמשתמש, ושולח בקשות רשת לשרת. הלקוח לא מחליט מחירים ולא
שומר את התפריט בקוד – הוא מקבל את התפריט מהשרת.

**2. איפה מחושב המחיר הכולל ולמה?**
בשרת בלבד, ב‑`orderService.js`, מתוך נתוני התפריט. כך אי אפשר לזייף מחיר מהדפדפן,
והשרת נשאר מקור האמת היחיד לחישוב.

**3. מה קורה כאשר לקוח שולח הזמנה לא תקינה?**
השרת מבצע וולידציה (שם/טלפון/כתובת חסרים, אין פיצות, מזהה פיצה/גודל/תוספת לא
קיים, יותר מ‑3 תוספות לפיצה, יותר מ‑5 פיצות) ומחזיר `400` עם הודעת שגיאה ברורה.
ההזמנה לא נשמרת, והלקוח מציג את ההודעה למשתמש.

**4. מה קורה לאחר שהתשלום המדומה מצליח?**
הלקוח שולח `POST /api/orders`. השרת יוצר הזמנה עם מזהה ייחודי, מצב `new` ומצב
תשלום `paid`, ומחזיר `201` עם ההזמנה כולל המחיר שחושב בשרת. הלקוח מציג אישור עם
מספר ההזמנה, המצב הנוכחי והמחיר הסופי, ומאפשר לעקוב אחר ההזמנה לפי מזהה.

**5. מהו הכלל האישי שחל עליכם?**
ספרה אחרונה 5 – אי אפשר להזמין יותר מחמש פיצות באותה הזמנה (נאכף בשרת, עם מניעה
גם בלקוח).

**6. מה היה החלק הכי מאתגר בתרגיל?**
לוודא שהשרת נשאר מקור האמת: לחשב את המחיר רק בשרת ולאכוף את מעברי המצב החוקיים
(`new → preparing → ready → delivered`) בלי לדלג שלב ובלי לחזור אחורה, תוך החזרת
קודי התגובה הנכונים (בעיקר `409` למעבר לא חוקי).

**7. איזו החלטת תכנון אחת קיבלתם ולמה?**
בחרנו בעמוד אחד עם מחליף תפקידים (לקוח / עובד / שליח) במקום שלושה עמודים נפרדים.
זה מפשט את הניווט והמימוש, ועדיין שומר על אזורים נפרדים לכל תפקיד בהתאם לדרישות.
