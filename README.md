### ACTIVITY 10==============================================================================



# Professional Boilerplate API

A REST API starter built with **Node.js, Express 5, TypeScript, TypeORM and MySQL**.
Now with **email verification** and **password reset**.

## Features

- User registration with email verification
- Login with JWT (only for verified users)
- Forgot / reset password by email
- User CRUD with pagination
- Joi validation, centralized error handling, Winston logging
- Helmet, CORS and rate limiting
- Migrations and seed data

## Setup

```bash
npm install
cp .env.example .env      # then fill in the values
npm run migration:run
npm run seed              # optional
npm run dev               # http://localhost:3000
```

Create the database first: `CREATE DATABASE boilerplate_db;`

### Environment variables

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `3000`) |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | MySQL connection |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT signing secret and lifetime (e.g. `24h`) |
| `FRONTEND_URL` | Used for CORS and for links inside emails |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email server (Ethereal for testing) |
| `EMAIL_FROM` | Sender address |

## Authentication Flow

**Email verification**

1. `POST /api/auth/register` creates the user as unverified and emails a link (valid 24 hours).
2. The user opens the link, which contains a `token`.
3. `GET /api/auth/verify-email?token=...` marks the account as verified.
4. `POST /api/auth/login` now returns a JWT.
5. If the link expired, call `POST /api/auth/resend-verification`.

**Password reset**

1. `POST /api/auth/forgot-password` emails a reset link (valid 1 hour).
2. `POST /api/auth/reset-password` with the `token` and `newPassword` saves the new password.
3. The user logs in with the new password.

Login is blocked until the email is verified.

## Testing Emails with Ethereal

[Ethereal](https://ethereal.email) is a fake SMTP inbox. Emails are never delivered, but you can read them.

1. Go to https://ethereal.email and click **Create Ethereal Account**.
2. Copy the username and password into `.env`:
   ```env
   SMTP_HOST=smtp.ethereal.email
   SMTP_PORT=587
   SMTP_USER=your-user@ethereal.email
   SMTP_PASS=your-password
   ```
3. Start the server and register a user.
4. View the email in either place:
   - the **Ethereal preview URL** printed in the server logs, or
   - https://ethereal.email/messages (log in with the same credentials).
5. Copy the `token` from the link in the email and call the matching endpoint.
   The links point to `FRONTEND_URL`, so without a frontend you use the token directly with the API.

## Endpoints

Base URL: `http://localhost:3000`

Success responses look like `{ "success": true, "message": "...", "data": ... }`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Uptime and database check |
| `POST` | `/api/auth/register` | No | Register and send verification email |
| `GET` | `/api/auth/verify-email?token=` | No | Verify email |
| `POST` | `/api/auth/resend-verification` | No | Resend verification email |
| `POST` | `/api/auth/login` | No | Log in, returns JWT |
| `GET` | `/api/auth/me` | Bearer | Current user |
| `POST` | `/api/auth/forgot-password` | No | Send reset email |
| `POST` | `/api/auth/reset-password` | No | Set a new password |
| `GET` | `/api/users?page=1&limit=10` | Bearer | List users |
| `GET` | `/api/users/:id` | No | Get a user |
| `POST` | `/api/users` | No | Create a user |
| `PUT` | `/api/users/:id` | No | Update a user |
| `DELETE` | `/api/users/:id` | No | Delete a user |

### Examples

**Register**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Password123","age":25}'
```

**Verify email**
```bash
curl "http://localhost:3000/api/auth/verify-email?token=<TOKEN_FROM_EMAIL>"
```

**Resend verification**
```bash
curl -X POST http://localhost:3000/api/auth/resend-verification \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com"}'
```

**Login**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"Password123"}'
```
Returns `{ "data": { "token": "...", "user": { "id": 1, "name": "Jane Doe", "email": "jane@example.com" } } }`

**Current user**
```bash
curl http://localhost:3000/api/auth/me -H "Authorization: Bearer <JWT>"
```

**Forgot password**
```bash
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com"}'
```

**Reset password**
```bash
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"<TOKEN_FROM_EMAIL>","newPassword":"NewPassword456"}'
```

**List users**
```bash
curl "http://localhost:3000/api/users?page=1&limit=10&sort=name&order=ASC" \
  -H "Authorization: Bearer <JWT>"
```

Passwords must be 8 to 50 characters with at least one letter and one number.

### Common errors

| Status | Meaning |
| --- | --- |
| `400` | Invalid input, or invalid/expired token |
| `401` | Missing/invalid JWT, wrong credentials, or email not verified |
| `409` | Email already registered |
| `429` | Rate limit exceeded |

## Security Features

- **Password hashing:** bcrypt (10 rounds). Passwords are never returned by queries.
- **Secure tokens:** random 32-byte tokens for verification and reset.
- **Token expiry:** 24 hours for verification, 1 hour for reset. Tokens are cleared after use.
- **No email enumeration:** resend and forgot-password give the same reply whether or not the email exists.
- **Verified accounts only:** unverified users cannot log in.
- **JWT auth:** signed tokens with expiry, checked by middleware.
- **Input validation:** Joi on all request bodies, params and queries.
- **Helmet** security headers, **CORS** limited to `FRONTEND_URL`, **rate limiting** (100 requests per 15 minutes on `/api`).
- **Logging:** Winston request and error logs.
- **Environment validation:** the app will not start with missing config.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start in development mode |
| `npm run build` / `npm start` | Build and run production |
| `npm run migration:run` | Apply migrations |
| `npm run migration:revert` | Undo last migration |
| `npm run seed` | Add sample users (`admin@example.com` / `Admin123!`) |

## Reflection

**1. Why is email verification important? What does it prevent?**
It proves the person owns the email address. This stops fake or mistyped signups, people registering with someone else's email, and spam accounts. It also makes sure password reset emails reach the real owner.

**2. What is the "always return success" pattern in forgot password?**
The endpoint gives the same reply ("If an account exists, a reset link has been sent") whether or not the email is registered. If it said "email not found", attackers could use it to find out who has an account.

**3. Verification token vs. reset token: why different expiry times?**
A verification token confirms a new email and lasts 24 hours, because users may not check their inbox right away. A reset token can take over an existing account, so it is more dangerous and lasts only 1 hour.

**4. Why `crypto.randomBytes(32)` and not `Math.random()` or `Date.now()`?**
`Math.random()` and `Date.now()` are predictable, so an attacker could guess a token. `crypto.randomBytes(32)` uses a secure random source and gives 256 bits of randomness, which cannot realistically be guessed.

**5. What if a user never verifies their email?**
They cannot log in. They can request a new link with `/api/auth/resend-verification` after the 24-hour link expires. The unverified account stays in the database; there is no automatic cleanup yet. A scheduled job to delete old unverified accounts would be a good addition.

**6. Why are tokens cleared after use?**
So a token works only once. If someone later finds the email, browser history or a log, they cannot reuse the link to reset the password again.

**7. What is email enumeration and how is it prevented?**
It is when an attacker tests many emails to learn which ones have accounts. Forgot-password and resend-verification return the same message for every email, and login says "Invalid email or password" for wrong credentials. One gap remains: register returns "Email already registered" and login tells unverified users to verify. Both reveal that the account exists, which is a common trade-off for usability.

**8. How would I add two-factor authentication (2FA)?**
Add a TOTP method (Google Authenticator style). The user scans a QR code to save a secret, which is stored encrypted on the user record. Login then becomes two steps: password first, then a 6-digit code, and only then is the JWT issued. I would also add one-time backup codes in case the phone is lost.

**9. Ethereal vs. SendGrid: what are the trade-offs?**
Ethereal is free, needs no real domain, and never sends real emails, so it is safe for testing. But emails are not delivered and it says nothing about real inbox behavior. SendGrid delivers real emails with good reputation, analytics and scale, but costs money, needs domain setup (SPF/DKIM) and API key management. Use Ethereal in development and SendGrid in production, switching only the `.env` settings.

**10. What if a user's email provider marks our emails as spam?**
Set up SPF, DKIM and DMARC on the sending domain and use a trusted provider. Send from a real address with a clear subject and plain-text version, and avoid spammy wording. In the app, tell users to check their spam folder and offer the resend button. Monitor bounce and spam-complaint rates, and offer another way to verify if needed.


### ACTIVITY 9 ================================================================================



# JWT Secret code:
1689187dd6d00e773b728b529a5e58c7eac0b04a3a312ffe007edd338be4efb228107bbd4870287de645551df736145241b898677822e3e39a182e31cb0a3d67


# Professional Boilerplate API

A RESTful backend starter project built with **Node.js, Express 5,
TypeScript, TypeORM, and MySQL**. It provides a structured foundation
for managing user records through validated HTTP endpoints, with
database migrations, seed data, centralized error handling, request
logging, and basic security middleware.

## 1. Project Description

Professional Boilerplate API is a TypeScript-based REST API designed to
provide a maintainable starting point for backend application
development. It separates routes, controllers, services, entities,
middleware, and utility functions so that application logic is organized
and easier to extend.

The current implementation focuses on user management. It connects to a
MySQL database through TypeORM and uses migrations to manage database
schema changes. Joi validates incoming request data, while bcrypt hashes
passwords before they are stored.

> **Current scope:** The project includes user CRUD operations, JWT login, a protected current-user endpoint, and a health-check endpoint.

## 2. Features

-   **User management:** Create, retrieve, update, and delete user
    records.
-   **MySQL integration:** Uses TypeORM to connect to and query a MySQL
    database.
-   **Database migrations:** Maintains database schema changes without
    relying on automatic schema synchronization.
-   **Seed data:** Includes sample administrator and test-user records.
-   **Request validation:** Uses Joi schemas to validate user data,
    route parameters, and pagination query parameters.
-   **Password hashing:** Uses bcrypt to hash passwords before saving
    them.
-   **JWT authentication:** Provides login and a protected endpoint for retrieving the authenticated user.
-   **Centralized error handling:** Returns consistent JSON error
    responses for validation, missing-resource, conflict, and server
    errors.
-   **Pagination and sorting:** Supports paginated user listings with
    selectable sort fields and sort order.
-   **Security middleware:** Uses Helmet, CORS configuration, and rate
    limiting.
-   **Request logging:** Records request details, response status, and
    request duration with Winston.
-   **Health check:** Provides an endpoint that checks application
    uptime and database connectivity.
-   **Graceful shutdown:** Closes the HTTP server and database
    connection when the process receives a shutdown signal.

## 3. Technology Stack

  Technology              Purpose
  ----------------------- ------------------------------------------
  Node.js                 JavaScript runtime
  Express 5               HTTP server and routing
  TypeScript              Static typing
  TypeORM                 Object-relational mapping and migrations
  MySQL / mysql2          Relational database
  Joi                     Request and environment validation
  bcrypt                  Password hashing
  Helmet                  HTTP security headers
  CORS                    Cross-origin request configuration
  express-rate-limit      API request rate limiting
  Winston                 Application and request logging
  dotenv                  Environment variable loading
  ts-node / ts-node-dev   TypeScript execution during development

## 4. Project Structure

``` text
professional-boilerplate/
├── src/
│   ├── config/          # Environment and database configuration
│   ├── controllers/     # HTTP request handlers
│   ├── dto/             # Joi validation schemas
│   ├── entities/        # TypeORM entities
│   ├── middleware/      # Validation, security, logging, error handling
│   ├── migrations/      # Database migration files
│   ├── routes/          # API route definitions
│   ├── seeds/           # Database seed scripts
│   ├── services/        # Business logic and database operations
│   ├── utils/           # Errors, logging, response helpers
│   └── index.ts         # Application entry point
├── tests/
│   ├── integration/
│   └── unit/
├── .env.example
├── package.json
└── tsconfig.json
```

## 5. Setup Instructions

### Prerequisites

Install the following before running the project:

-   Node.js and npm
-   MySQL Server
-   A MySQL client such as MySQL Workbench or phpMyAdmin
-   Git (optional)

### Step 1: Install dependencies

Open a terminal in the project directory and run:

``` bash
npm install
```

### Step 2: Create the database

Create the database in MySQL:

``` sql
CREATE DATABASE boilerplate_db;
```

### Step 3: Configure environment variables

Copy `.env.example` to a new file named `.env`:

``` bash
cp .env.example .env
```

On Windows PowerShell, you can use:

``` powershell
Copy-Item .env.example .env
```

Open `.env` and enter the settings for your local MySQL installation.
Make sure `DB_PASSWORD` is set to the MySQL password; the application's
environment validation requires this variable.

### Step 4: Run database migrations

Apply the migrations to create the required tables. See the migration
instructions below.

### Step 5: Start the development server

``` bash
npm run dev
```

The API uses the port configured by `PORT` (3000 by default). The
health-check endpoint is:

``` text
http://localhost:3000/health
```

### Step 6: Build and run the production version

``` bash
npm run build
npm start
```

The build output is placed in the `dist/` directory.

## 6. Environment Variables

Create a `.env` file in the project root. Do not commit this file or
publish real database credentials.

  ------------------------------------------------------------------------------
  Variable                   Required Default / Example         Description
  ---------------- ------------------ ------------------------- ----------------
  `NODE_ENV`                       No `development`             Application
                                                                environment:
                                                                `development`,
                                                                `production`, or
                                                                `test`.

  `PORT`                           No `3000`                    Port used by the
                                                                Express server.

  `DB_HOST`                       Yes `localhost`               MySQL server
                                                                hostname.

  `DB_PORT`                        No `3306`                    MySQL server
                                                                port.

  `DB_USERNAME`                   Yes `root`                    MySQL username.

  `DB_PASSWORD`                   Yes Your local MySQL password MySQL password.
                                                                The Joi schema
                                                                requires a
                                                                non-empty value.

  `DB_DATABASE`                   Yes `boilerplate_db`          Name of the
                                                                database used by
                                                                the application.

  `JWT_SECRET`                    Yes Long random secret        Secret used to sign and verify JWTs.

  `JWT_EXPIRES_IN`                 No `24h`                       JWT expiration duration.

  `FRONTEND_URL`                   No `http://localhost:4200`   Allowed frontend
                                                                origin for CORS.
  ------------------------------------------------------------------------------

Example local configuration:

``` env
NODE_ENV=development
PORT=3000

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=boilerplate_db

FRONTEND_URL=http://localhost:4200
```

Replace the example password with your own local database password. Keep
`.env` private.

## 7. API Documentation

### Base URL

``` text
http://localhost:3000
```

### Response format

Successful responses generally use a JSON structure containing `success`
and `data`. Paginated responses also include `meta`.

Example:

``` json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Example User",
    "email": "user@example.com"
  }
}
```

Errors use a structure similar to:

``` json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "User with ID 25 not found"
  }
}
```

### Health Check

  -----------------------------------------------------------------------
  Method                  Endpoint                Description
  ----------------------- ----------------------- -----------------------
  `GET`                   `/health`               Checks application
                                                  uptime and database
                                                  connectivity.

  -----------------------------------------------------------------------

A successful response returns status `200` and reports the database as
`connected`. If the database check fails, the endpoint returns
`503 Service Unavailable`.

### Authentication Endpoints

| Method | Endpoint | Description | Success status |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Validates credentials and returns a JWT with user information. | `200 OK` |
| `GET` | `/api/auth/me` | Returns the authenticated user. Requires `Authorization: Bearer <token>`. | `200 OK` |

Login request body:

```json
{
  "email": "admin@example.com",
  "password": "Admin123!"
}
```

### User Endpoints

All user endpoints are under `/api/users`.

  -----------------------------------------------------------------------
  Method          Endpoint           Description           Success status
  --------------- ------------------ --------------- --------------------
  `GET`           `/api/users`       Retrieves a                 `200 OK`
                                     paginated list  
                                     of users.       

  `GET`           `/api/users/:id`   Retrieves one               `200 OK`
                                     user by ID.     

  `POST`          `/api/users`       Creates a user.        `201 Created`

  `PUT`           `/api/users/:id`   Updates the                 `200 OK`
                                     supplied user   
                                     fields.         

  `DELETE`        `/api/users/:id`   Deletes a user.     `204 No Content`
  -----------------------------------------------------------------------

#### GET /api/users

Optional query parameters:

  Parameter         Default Allowed values / Description
  ----------- ------------- -----------------------------------------------
  `page`                `1` Integer greater than or equal to 1.
  `limit`              `10` Integer from 1 to 100.
  `sort`        `createdAt` `createdAt`, `updatedAt`, `name`, or `email`.
  `order`            `DESC` `ASC` or `DESC`.

Example:

``` text
GET /api/users?page=1&limit=10&sort=name&order=ASC
```

The response includes `data` and pagination metadata: `total`, `page`,
`limit`, `totalPages`, `hasNextPage`, and `hasPrevPage`.

#### GET /api/users/:id

Example:

``` text
GET /api/users/1
```

Returns the matching user, or a `404 Not Found` error if the user does
not exist.

#### POST /api/users

Example request body:

``` json
{
  "name": "Jamie Santos",
  "email": "jamie@example.com",
  "password": "Jamie1234",
  "age": 21
}
```

Validation rules:

-   `name` is required and must contain 2--100 characters.
-   `email` is required and must be a valid email address.
-   `password` is required, must contain 8--50 characters, and must
    include at least one letter and one number.
-   `age` is optional and, when supplied, must be an integer from 13 to
    120. 

The password is hashed using bcrypt before it is stored. The API does
not return the password in the normal user response. An existing email
produces a conflict response.

#### PUT /api/users/:id

Example:

``` text
PUT /api/users/1
```

Example request body:

``` json
{
  "name": "Jamie Santos Updated",
  "email": "jamie.updated@example.com",
  "age": 22,
  "isActive": true
}
```

At least one update field must be supplied. Supported fields are `name`,
`email`, `age`, and `isActive`. The route is named `PUT`, but the
validation schema permits partial updates.

#### DELETE /api/users/:id

Example:

``` text
DELETE /api/users/1
```

Deletes the specified user and returns `204 No Content` when successful.

### Common Error Responses

  ------------------------------------------------------------------------
                 HTTP status Error code / condition  Meaning
  -------------------------- ----------------------- ---------------------
                       `400` `VALIDATION_ERROR`      Request data did not
                                                     pass validation.

                       `400` `INVALID_JSON`          Request body contains
                                                     invalid JSON.

                       `404` `NOT_FOUND`             The requested user
                                                     does not exist.

                       `404` `ROUTE_NOT_FOUND`       The requested API
                                                     route does not exist.

                       `409` `CONFLICT`              A user with the same
                                                     email already exists.

                       `429` `RATE_LIMIT_EXCEEDED`   The API rate limit
                                                     was exceeded.

                       `500` `INTERNAL_ERROR`        An unexpected server
                                                     error occurred.

                       `503` `SERVICE_UNAVAILABLE`   The health check
                                                     could not reach the
                                                     database.
  ------------------------------------------------------------------------

The API rate limiter allows up to 100 requests per 15-minute window.
Detailed stack traces are included in error responses only when
`NODE_ENV=development`.

> **Authentication:** `POST /api/auth/login` issues a JWT. Send it as `Authorization: Bearer <token>` when accessing `GET /api/auth/me`.

## 8. Database Migrations

The project uses TypeORM migrations and has `synchronize: false` in its
DataSource configuration. This means schema changes must be applied
through migrations.

### Generate a migration

After changing an entity, generate a migration with a name and output
path:

``` bash
npm run migration:generate -- src/migrations/DescribeYourChange -d src/config/data-source.ts
```

Example for an initial schema:

``` bash
npm run migration:generate -- src/migrations/InitialSchema -d src/config/data-source.ts
```

### Run migrations

``` bash
npm run migration:run
```

Alternatively:

``` bash
npm run typeorm -- migration:run -d src/config/data-source.ts
```

### Revert the most recent migration

``` bash
npm run migration:revert
```

Review generated migration files before running them, especially when
the database contains data. Back up important data before applying
schema changes.

## 9. Database Seeders

The project includes a user seeder that inserts two sample accounts if
their email addresses do not already exist.

Run the seeder after the database and `users` table have been created:

``` bash
npm run seed
```

The current sample records are:

  Name         Email
  ------------ ---------------------
  Admin User   `admin@example.com`
  Test User    `test@example.com`

The seeder source currently hashes these sample passwords with bcrypt:

-   Admin sample password: `Admin123!`
-   Test sample password: `Test123!`

These are development-only sample credentials. Change or remove them
before using the project in a shared or production environment. The
current project does not provide an authentication endpoint for logging
in with these accounts.

### ==================================Reflection Questions=================================

### 1. What was the most challenging part of building this boilerplate? How did you overcome it?

The most challenging part was connecting the application to MySQL and
making sure the database schema matched the TypeORM entities. I
encountered problems such as the missing `users` table, the TypeORM
migration command syntax, and a duplicate unique index on the email
column. I worked through these issues by checking the DataSource
configuration, reviewing the `User` entity and generated migration,
correcting the duplicate index definition, and running the migration
again. These problems helped me understand how the application, ORM, and
database work together.

### 2. How does this boilerplate differ from your Midterm project? What specific improvements did you make?

Compared with my Midterm project, which focused more on planning and
designing API resources and endpoints, this boilerplate provides a more
complete and reusable backend structure. I organized the application
into routes, controllers, services, entities, and middleware. I also
added or integrated request validation with Joi, centralized error
handling, TypeORM migrations, password hashing, pagination, security
middleware, and structured logging with Winston. These improvements make
the code easier to maintain, test, and extend when adding more features.

### 3. Why is centralized error handling better than try-catch in every controller?

Centralized error handling keeps error responses consistent and avoids
repeating the same response logic in every controller. Controllers can
focus on handling requests and application logic, while the
error-handling middleware processes errors in one place. This makes the
code cleaner and easier to maintain. It also provides one place to log
errors and control which details are returned to clients. Try-catch is
still useful when a controller needs to handle a particular error
locally or recover from it.

### 4. How does request validation with Joi improve security and code quality?

Joi checks incoming request data before the application uses it. It can
verify required fields, data types, string lengths, email formats, and
allowed values. This helps reject malformed or unexpected input early,
reduces avoidable errors, and keeps invalid data from reaching business
logic or the database. Validation is one layer of protection; it does
not replace authorization, safe database queries, password hashing, or
other security controls.

### 5. What's the difference between `synchronize: true` and migrations? Why are migrations essential for production?

With `synchronize: true`, TypeORM automatically tries to make the
database schema match the entities when the application starts. This can
be convenient during local development, but automatic schema changes can
be risky when a production database already contains important data.

Migrations describe specific database changes in versioned files. They
can be reviewed, applied in a controlled order, and tracked across
different environments. Migrations are essential for production because
they make schema updates predictable, repeatable, and easier to review,
while reducing the risk of unexpected changes to existing data. This
project uses `synchronize: false` and manages schema changes through
migrations.

### 6. How does structured logging (Winston) help in production debugging compared to `console.log`?

Winston provides configurable log levels and a consistent structure for
recording information such as timestamps, messages, and error details.
Logs can be directed to files or other configured transports, making
them easier to organize and review. This helps developers identify when
an error happened and understand the request or operation involved.
`console.log` is useful for quick local debugging, but it does not
provide the same built-in logging levels, formatting, and transport
configuration.

### 7. If you had to add a new feature (e.g., Product CRUD), how would you use this boilerplate? What would you need to add?

I would follow the same structure already used for users. First, I would
create a `Product` entity with fields such as `id`, `name`,
`description`, and `price`. Next, I would create Joi schemas to validate
product creation, updates, and route parameters. I would add a product
service for database operations, a product controller for handling HTTP
requests, and product routes for the CRUD endpoints. I would then
register the entity in the TypeORM DataSource, generate and run a
migration, and add tests for the new endpoints. Finally, I would
document the Product API endpoints in the README. If products needed
categories or images, I would add the related entities or storage
integration as separate parts of the feature.

### 8. What additional features would you add to make this boilerplate even more production-ready?

I would add a complete authentication and authorization system, such as
secure login with appropriately managed access tokens and role-based
permissions. I would also add more unit and integration tests, API
documentation with Swagger/OpenAPI, and automated testing and deployment
through a CI/CD pipeline. For production operations, I would improve log
storage and monitoring, add database backup and recovery procedures,
strengthen environment and secrets management, and configure deployment
behind HTTPS. I would also review rate limits, input validation, and
database indexes based on the application's expected usage.



## Angular frontend

The Angular application is in `auth-frontend/`. It uses the existing login, registration,
email-verification, forgot-password, reset-password, and protected-dashboard screens.
The frontend layout and component templates are retained.

For local development, run the API from the project root:

```bash
npm install
npm run dev
```

In a second terminal, run the frontend:

```bash
cd auth-frontend
npm install
npm start
```

The local frontend uses `http://localhost:3000/api`. The production frontend uses the
same-origin `/api` path. The root production build compiles the API and Angular frontend,
and Express serves the Angular build for `/auth/*` and other client-side routes.

## Render deployment

Use the project root as the service root directory. The root `npm install` runs the
production build through `postinstall`; use `npm start` as the start command. Configure
the Render environment variables from `.env.example`, including `FRONTEND_URL` set to
your own deployed application URL (not the reference portal URL). Keep database, JWT,
and email credentials in Render Environment Variables.


## Task Management Feature

The authenticated dashboard includes task management with create, list, search, status filtering, priority, due dates, edit, delete, and status updates. Tasks are scoped to the signed-in account through the JWT middleware.

After deploying the updated code, run the new database migration once:

```bash
npm run migration:run:prod
```

The migration creates the `tasks` table and links each task to its owner. Existing authentication, email verification, and password-reset flows are retained.

## AI Task Summary

The Tasks page includes a **Summarize with AI** button. It summarizes the tasks matching the current status filter and search text, and returns an overview, priority focus, and suggested next steps.

To enable it, configure these backend environment variables in your local `.env` file and in Render's Environment settings:

```env
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
```

Keep the API key private. Do not commit it to a public repository or place it in Angular frontend environment files. The key is read only by the backend. Task titles and descriptions are sent to OpenAI only when the signed-in user clicks **Summarize with AI**. If no key is configured, task CRUD continues to work and the summary endpoint returns a clear configuration message.

## Admin User Management

The Angular application includes an administrator-only **Users** page at `/admin/users`. Administrators can view and search accounts, create users, edit account details, activate/deactivate accounts, and delete accounts. The page uses the existing dashboard styling.

### Enable administrator access

1. Run the new user-role migration:
   ```bash
   npm run migration:run
   ```
2. The migration adds a `role` column (default `user`) and promotes the existing `admin@example.com` development seed account to `admin`, if that account exists.
3. If you use the project seeder, run `npm run seed` after migrations. The development seed admin credentials are defined in `src/seeds/userSeeder.ts`; change them before using the application outside local development.
4. Sign in with an account whose database `role` is `admin`. The dashboard will show the Users navigation item.

All `/api/users` endpoints now require a valid authenticated administrator. The backend checks the current database role on each request; hiding the UI or changing browser-side state does not grant access. Public registration always creates a `user` account, and the user update schema does not permit self-assignment of the admin role.
