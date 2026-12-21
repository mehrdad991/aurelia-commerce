# Aurelia Commerce

A full-stack e-commerce application: a Next.js storefront and admin console in front of an ASP.NET Core Web API, with SQL Server behind it through Entity Framework Core. Customers can browse a catalog, keep a cart and a wishlist, check out, and follow their orders, while staff manage products, inventory, orders, coupons and site content from the admin side.

I built this project with the help of AI coding tools.

## Screenshots

The storefront, running locally with its seeded sample catalog:

![Storefront home page](docs/screenshots/storefront.png)

Product cards with pricing, discounts and ratings:

![Product listing](docs/screenshots/products.png)

The admin dashboard, showing seeded sample data and orders placed during local testing:

![Admin dashboard](docs/screenshots/admin-dashboard.png)

## Quick start (Windows)

Clone the repository and double-click **`run.bat`**. That's the whole setup.

The script checks for the .NET 10 SDK and Node.js, generates the two signing secrets the API needs, and keeps them in user-secrets on your machine rather than anywhere in this repository. Then it starts the API, which creates and seeds its database, installs the frontend packages if this is a fresh clone, and starts the Next.js storefront. Your browser opens at `http://localhost:3000` once the shop is actually answering, and Swagger is at `http://localhost:5050/swagger`.

The first run takes a few minutes because packages have to download, and the log shows you where it has got to. Later runs are quick, and re-running the script won't replace secrets you already have. If your connection drops during the frontend download, the install retries and picks up from the cache instead of starting over.

The manual steps further down do exactly the same things by hand, if you'd rather see each piece.

## Features

**Storefront**

- Product, category and brand pages with search, plus blog posts and the usual static pages (about, FAQ, contact, privacy, returns, terms)
- Cart and wishlist that work for guests and for signed-in customers
- Checkout with shipping options, coupon codes and a mock payment gateway, then order confirmation and order tracking
- Customer accounts with order history and a profile page
- English and Persian interface text, with right-to-left layout for Persian, and light and dark themes

**Admin console**

- Dashboard and reports, with sections for products, categories, brands, inventory, orders, payments, shipping, coupons, discounts, customers, users, reviews, blog, newsletter, messages, settings and audit logs
- Role-based access, so SuperAdmin, Admin, Manager and Customer each see only what their role allows

**API and data**

- ASP.NET Core Identity for accounts, JWT access tokens that the API also accepts from an HttpOnly cookie, and authorization policies per role
- FluentValidation on incoming requests, a single exception-handling middleware, rate limiting, response compression and Serilog logging
- OpenAPI document with Swagger UI at `/swagger`, and a health check at `/api/health`
- Code-first EF Core migrations, and a seeder that creates roles, demo accounts and sample catalog data on first run

Payments go through a mock gateway that signs its callbacks with HMAC. No real payment provider is wired up, and the API refuses raw card numbers.

## Tech stack

- **Backend:** C#, ASP.NET Core 10 Web API, FluentValidation, Serilog
- **Database:** SQL Server, Entity Framework Core 10 with migrations
- **Authentication:** ASP.NET Core Identity, JWT bearer tokens, role-based policies
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion
- **Tests and tooling:** xUnit integration tests with `WebApplicationFactory` and SQLite, Docker and Docker Compose

## Project structure

The backend follows a layered (Clean Architecture) split, so the domain doesn't depend on the database or the web framework:

```text
src/
  Store.Domain/          Entities and enums, no framework dependencies
  Store.Application/     Service interfaces, DTOs and validators
  Store.Infrastructure/  EF Core DbContext, migrations, seeder and service implementations
  Store.API/             Controllers, middleware and Program.cs
  Store.Web/             Next.js frontend (storefront and admin console)
tests/
  Store.Tests/           xUnit integration tests
```

`Store.sln` contains the .NET projects. The frontend isn't in the solution, so you run it with npm as described below, although in development the API can also start the Next.js dev server for you.

## Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- SQL Server — LocalDB (which comes with Visual Studio), a full local instance, or the Docker container in `docker-compose.yml`
- [Node.js 20 or newer](https://nodejs.org/) with npm, for the frontend
- Docker, only if you'd rather run everything in containers

## Running it locally

### 1. Configure the secrets

No secret lives in this repository, and the API stops at startup with a clear message if one is missing, rather than falling back to a baked-in key. You need two values of your own, each at least 32 random characters:

```bash
cd src/Store.API
dotnet user-secrets set "Jwt:SecretKey" "<32+ random characters>"
dotnet user-secrets set "Payments:MockGatewaySecret" "<32+ random characters>"
```

Environment variables work too (`Jwt__SecretKey`, `Payments__MockGatewaySecret`). Generate the values however you like — `openssl rand -base64 48` is one easy way.

### 2. Database and migrations

`appsettings.Development.json` points at LocalDB with a trusted connection, so there's no database password to set for the default setup. If you use a full SQL Server instance instead, override `ConnectionStrings__DefaultConnection` through user-secrets or an environment variable.

In development, `Database:AutoMigrateAndSeed` is on, which means the first run creates `AureliaCommerceDb`, applies the migrations and seeds the sample data for you. To do it by hand instead:

```bash
dotnet tool install --global dotnet-ef   # once, if you don't have it
dotnet ef database update --project src/Store.Infrastructure --startup-project src/Store.API
```

### 3. Start the API

```bash
dotnet run --project src/Store.API
```

The API listens on `http://localhost:5050`, with Swagger UI at `http://localhost:5050/swagger`. In development it also starts the Next.js dev server on port 3000 if nothing is already listening there, installing the frontend packages first when `node_modules` isn't there yet, and it logs npm's and Next's errors rather than hiding them; set `Frontend__AutoStartFromApi=false` if you'd rather run the frontend yourself.

### 4. Start the frontend

```bash
cd src/Store.Web
cp .env.example .env.local
npm install
npm run dev
```

The storefront is then at `http://localhost:3000`. `.env.example` only contains the two public URLs (`NEXT_PUBLIC_API_ORIGIN` and `NEXT_PUBLIC_SITE_URL`), so the defaults are fine unless you change ports.

### 5. Demo accounts

The seeder creates demo accounts for local development only — an admin who holds the SuperAdmin and Admin roles, a Manager and two customers, all on the made-up `aurelia.store` domain. The login page has a clearly labelled development quick-fill for them, and the exact values are in `DatabaseSeeder.cs`. They're sample data, not real credentials, and you'd remove the seeder's accounts before putting this anywhere public.

### Docker

```bash
cp .env.example .env    # then fill in your own SQL password and both secrets
docker compose up --build
```

Compose refuses to start if any of those values is missing. It brings up SQL Server, the API on port 5050 and the frontend on port 3000.

## Tests

```bash
dotnet test
```

The integration tests run the real API through `WebApplicationFactory` against an in-memory SQLite database, and they generate their own throwaway signing keys at startup, so you don't need any configuration to run them.

## Notes and limits

This runs locally and in Docker; it isn't deployed anywhere, and there's no live demo. The payment gateway is a mock, email sending is a stub, and product images are a small set of sample photos that are duplicated in the API's `wwwroot` and the frontend's `public` folder. The frontend also isn't part of `Store.sln`, so a single `dotnet build` doesn't cover it.
