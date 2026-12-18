# RentLink

A rental platform for landlords and tenants. Landlords list properties, choose tenants and follow rent. Tenants find a home, apply for it, and report maintenance problems.

![RentLink home page](docs/screenshots/home.jpg)

## Contents

- [Demo accounts](#demo-accounts)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [File structure](#file-structure)
- [API](#api)
- [Current limits](#current-limits)

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Landlord | `ranajitbangal01@gmail.com` | `r1234` |
| Tenant | `tenent@gmail.com` | `t1234` |

Choose the matching role on the login form. The backend runs on a free service, so the first load can take 1 to 2 minutes.

## Features

**Without an account**
- Browse available properties

**Tenants**
- Apply for a property and follow the application
- Accept or reject invitations from landlords
- See rent records and mark rent as paid
- Report maintenance problems with photos, and message the landlord

**Landlords**
- List properties with photos, address and rent
- Accept or reject applications
- Invite a tenant by email, or remove a tenant
- See paid and pending rent by month
- Update maintenance requests and reply to tenants

**Everyone with an account**
- Edit name, mobile number and profile picture

## Screenshots

The names and properties below are sample data.

### Browse properties

![Available properties, open without login](docs/screenshots/browse.jpg)

### Landlord

| Dashboard | My properties |
|---|---|
| ![Landlord dashboard](docs/screenshots/landlord-dashboard.jpg) | ![Property with its tenants and invitation form](docs/screenshots/landlord-properties.jpg) |

| Maintenance requests | Rent records |
|---|---|
| ![Maintenance requests from tenants](docs/screenshots/landlord-maintenance.jpg) | ![Monthly rent records](docs/screenshots/landlord-rent.jpg) |

### Tenant

| Invitations and applications | Maintenance requests |
|---|---|
| ![Invitations and pending applications](docs/screenshots/tenant-applications.jpg) | ![Maintenance requests with messages](docs/screenshots/tenant-maintenance.jpg) |

| Rent payments |
|---|
| ![Pending and paid rent](docs/screenshots/tenant-rent.jpg) |

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite, Lucide icons |
| Backend | Node.js, Express 5, MongoDB with Mongoose |
| Login | JWT, Argon2 password hashing |
| Photos | Multer, Cloudinary |
| Monthly rent job | node-cron |
| Tests | Jest, Supertest, in-memory MongoDB |

## Run it locally

You need Node.js 20.19 or newer, a MongoDB database and a Cloudinary account.

### 1. Backend

Create `Backend/src/.env`:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/RentLink
JWT_SECRET=your_long_random_secret
JWT_REFRESH_SECRET=another_long_random_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Do not commit this file. Then start the server:

```bash
cd Backend/src
npm install
npm run dev
```

### 2. Frontend

Set the backend address in `Frontend/RentLink/src/utils/baseApi.js`:

```js
const baseApi = 'http://localhost:3000';
```

In a second terminal:

```bash
cd Frontend/RentLink
npm install
npm run dev
```

Open the address that Vite prints, usually `http://localhost:5173`.

### Tests and checks

```bash
cd Backend/src && npm test            # backend tests
cd Frontend/RentLink && npm run lint  # frontend lint
```

Run each line from the project root.

## File structure

```text
RentLink/
├── Backend/
│   └── src/
│       ├── app.js               # Server entry point
│       ├── configs/             # Database, Cloudinary and upload storage
│       ├── controllers/
│       │   ├── landlord/        # Properties, rent, maintenance
│       │   ├── tenant/          # Applications, rent, maintenance
│       │   └── public/          # Login, profile, property list
│       ├── middlewares/         # Login and role checks, file uploads
│       ├── models/              # User, Property, RentPayment, MaintenanceRequest
│       ├── routes/              # API routes
│       ├── tests/               # Jest tests
│       ├── uploads/             # Temporary files before Cloudinary
│       └── utils/rentCron.js    # Creates monthly rent records
├── Frontend/
│   └── RentLink/
│       ├── index.html
│       └── src/
│           ├── components/      # Navbar, login and register forms
│           ├── context/         # Login state and protected routes
│           ├── pages/
│           │   ├── Landlord/    # Landlord pages
│           │   ├── Tenant/      # Tenant pages
│           │   └── publicPages/ # Home, login, dashboard, property list
│           ├── routes/          # Page routes
│           └── utils/           # Backend address, sidebar options
├── docs/
│   └── screenshots/             # Images used in this README
└── README.md
```

## API

Routes marked Tenant, Landlord or Logged in need this header:

```http
Authorization: Bearer <accessToken>
```

### Auth: `/api/auth`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/register` | Public | Create an account |
| POST | `/login` | Public | Log in |
| POST | `/logout` | Public | Log out |
| GET | `/refresh-token` | Refresh cookie | Get a new access token |
| PATCH | `/profile` | Logged in | Update name, mobile number and photo |

### Properties: `/api/property`

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/` | Public | List properties |
| GET | `/:id` | Public | Get one property |
| POST | `/landlord/add` | Landlord | Add a property with up to 5 files |
| GET | `/landlord/my-properties` | Landlord | List own properties |
| POST | `/landlord/assign-reject-tenant` | Landlord | `action`: `assign`, `reject`, `invite` or `remove` |
| GET | `/tenant/rented-properties` | Tenant | List rented properties |
| GET | `/tenant/apply-rent/:id` | Tenant | Apply for a property |
| POST | `/tenant/respond-invitation` | Tenant | Accept or reject an invitation |
| GET | `/tenant/pending-or-rejected-applications` | Tenant | List applications and invitations |

### Maintenance: `/api/maintenance`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/tenant/create` | Tenant | Create a request with up to 3 files |
| GET | `/tenant/:propertyId` | Tenant | List own requests for a property |
| GET | `/landlord` | Landlord | List requests from tenants |
| GET | `/landlord/:id` | Landlord | Get one request |
| PATCH | `/landlord/update/:id` | Landlord | Update status and add a message |
| POST | `/message/:id` | Logged in | Send a message on a request |

### Rent: `/api/rent`

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/tenant` | Tenant | List own rent records |
| PATCH | `/tenant/pay/:rentId` | Tenant | Mark rent as paid |
| GET | `/landlord/rent-records?month=12&year=2026` | Landlord | List rent records for a month |

## Current limits

- Paying rent only changes its status. No real payment is made.
- Rent records are created at 9:00 on the 1st of each month, and only if the server is running at that time.
- New messages appear after a page refresh.
