# Committee Management

A mobile-first committee management application built with React + Vite + Tailwind CSS and Express + MongoDB/Mongoose.

## Requirements
- Node.js 20+
- MongoDB Atlas database
- npm

## Setup

1. Create a MongoDB Atlas database and copy its connection string.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.
3. Install dependencies:

```bash
cd server && npm install
cd ../client && npm install
```

4. Start the API in one terminal:

```bash
cd server
npm run dev
```

5. Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## First admin
For safety, public registration is disabled. Create the first admin using the one-time seed script:

```bash
cd server
npm run seed:admin
```

Set `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `server/.env` before running it. After that, sign in using the email and password and select Admin.

## Notes
- All financial writes are performed by authenticated Admin APIs and stored in MongoDB.
- Member APIs scope financial records to the authenticated member.
- The app stores amounts as INR numeric values (rupees, not paise).
- MongoDB transactions are used when the deployment supports replica sets; standalone MongoDB deployments may reject multi-document transactions.
- The sample member names shown in the interface are created as real member accounts by the Admin through the Add Member form.
