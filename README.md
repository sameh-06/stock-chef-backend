# Stock Chef Backend

Stock Chef's backend is a Node.js, Express and MySQL API written specifically for this project. It uses CommonJS modules, controllers and routers, parameterized SQL queries, and consistent JSON error responses.

## Setup

1. Install Node.js and MySQL.
2. Create a MySQL database.
3. Copy `.env.example` to `.env` and enter database settings and a long random JWT secret.
4. Run `npm install`.
5. Run `npm start`.

The server creates the required tables when it starts. Keep `.env` private. The first account registered at `/auth/register` becomes the administrator. After that, only an administrator can create host and kitchen accounts. Public staff registration is disabled.

## API

Staff authentication uses an HTTP-only cookie.

- `POST /auth/register` — create the first administrator
- `POST /auth/login` — log in a staff member
- `GET /auth/me` — read the signed-in staff member
- `POST /auth/logout` — log out
- `/users` — administrator staff-account management
- `POST /trips/sessions` — host starts a table session and receives its generated guest password
- `POST /trips/session/verify` — guest verifies a table number and password
- `POST /trips/sessions/:id/end` — host ends a session and invalidates its guest password
- `GET /trips/menu` — guest reads available menu items
- `POST /trips/orders` and `GET /trips/orders/:id` — guest places an order and tracks its status
- `GET /trips/kitchen/orders` — kitchen views active orders
- `PUT /trips/kitchen/orders/:id` — kitchen updates order status
- `GET /trips/menu/manage` — kitchen views all menu items, including unavailable items
- `/trips/menu` — kitchen creates and updates menu items; administrators can delete them

Run the frontend with Live Server on the origin configured by `FRONTEND_ORIGIN`.
