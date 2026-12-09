# Yatra - Money Tracking for Lazy People

Stop tracking every transaction. Just periodically record your balance and see where you stand. Simple, effortless finance tracking.

## Features

- **Wallet Management** - Create, edit, and delete multiple wallets/accounts
- **Balance Tracking** - Periodically add balance records; latest record = current balance
- **Category Organization** - Organize wallets by category (Idle Cash, Hot Cash, Emergency Fund)
- **Visualizations** - Pie chart for category distribution, line chart for balance history
- **Data Export** - Export data to CSV or JSON
- **Field-Level Encryption** - Sensitive data (amounts, notes) encrypted at rest

## Tech Stack

| Technology    | Purpose                         |
| ------------- | ------------------------------- |
| Next.js 16    | React framework with App Router |
| TypeScript    | Type safety                     |
| Prisma        | ORM for database                |
| tRPC          | Type-safe API layer             |
| Better Auth   | User authentication             |
| PostgreSQL    | Database                        |
| shadcn/ui     | Component library               |
| Tailwind CSS  | Styling                         |
| Recharts      | Charts                          |

## Getting Started

### Prerequisites

- Node.js 24+
- PostgreSQL database
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd yatra
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/yatradb

BETTER_AUTH_SECRET=auth_secret
BETTER_AUTH_URL=https://yatra.algieba.top

RESEND_API_KEY=api_key
RESEND_FROM="Yatra <yatra@algieba.top>"

# Generate a strong random string: openssl rand -base64 32
ENCRYPTION_SECRET=very-secret-key

UPLOAD_DIR=./data/uploads
```

4. Generate Prisma client:

```bash
npm run db:generate
```

5. Push schema to database:

```bash
npm run db:migrate
```

6. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript type checking
npm test             # Run unit tests (node:test)

# Database
npm run db:generate  # Create a new migration in development (prisma migrate dev)
npm run db:migrate   # Apply pending migrations (prisma migrate deploy)
```

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Auth routes (login, register)
│   ├── (dashboard)/       # Protected routes
│   │   ├── accounts/     # Wallet management
│   │   ├── categories/    # Category management
│   │   └── page.tsx      # Dashboard
│   └── api/trpc/         # tRPC API handler
├── components/            # Shared components
│   ├── ui/                # shadcn components
│   ├── charts/            # Chart components
│   └── landing/           # Landing page components
├── features/              # Feature-based organization
│   ├── accounts/          # Wallet feature
│   ├── auth/              # Auth feature
│   ├── categories/        # Category feature
│   └── records/           # Balance records feature
├── lib/                   # Utilities
│   ├── auth.ts            # Better Auth server config
│   ├── prisma/            # Prisma client
│   ├── trpc/              # tRPC client
│   └── encryption.ts      # Field encryption utilities
└── server/                # tRPC server
    ├── routers/           # Feature routers
    └── trpc.ts            # tRPC initialization
```

## Docker

```bash
docker compose up -d --build
```

The `migrate` service applies pending migrations before the app starts.
Set `DB_USER`, `DB_NAME` and `DB_PASSWORD` in `.env` for the database container.

## Usage

1. **Sign Up** - Create an account with email and password
2. **Add Categories** - Create categories (idle cash, hot cash, emergency fund)
3. **Create Wallets** - Add wallets (bank accounts, cash, digital wallets)
4. **Record Balances** - Periodically add your current balance
5. **View Dashboard** - See total balance, category distribution charts
6. **Track History** - View wallet balance trends over time

## Security

- Every query is filtered by the signed-in user id for data isolation
- Field-level encryption for sensitive data (amounts, notes)
- Encryption key derived per user from `ENCRYPTION_SECRET` (not stored in database)
- All API routes require authentication

## License

MIT
