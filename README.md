# J M J Welding Works — Mobile App Monorepo

Multi-role Android-first mobile application (**Customer**, **Owner**, **Worker**) for **J M J Welding Works**, Old Industrial Estate, Santhepete, Sira, Tumkur District, Karnataka, India (Owner: **Aurther Olivera**).

## Zero-Cost Tech Stack
- **Mobile Frontend (`mobile/`)**: React Native + Expo (JavaScript) + EAS Free APK builds
- **Backend (`backend/`)**: Java 21 + Spring Boot 3.4 + Spring Security + JWT + Flyway
- **Database (`database/`)**: PostgreSQL (Local or free-tier **Neon** / **Supabase**)
- **Media Storage**: Cloudinary Free Tier (configured in Step 2)
- **Notifications**: Firebase Cloud Messaging + Expo Push (configured in Step 4)

## Monorepo Layout
```text
JMJWeldingWorks/
├── backend/       # Spring Boot 3.4 REST API (Java 21, Maven, Docker)
├── database/      # Reference copies of PostgreSQL Flyway migrations
├── mobile/        # Expo React Native app (scaffolded in Step 3)
├── docs/          # Architecture & API contracts
└── README.md
```

## 5-Minute ₹0 Backend Setup

### 1. Create a Free PostgreSQL Database
- Go to **Neon** (https://neon.tech) or **Supabase** (https://supabase.com) and create a free project (no credit card needed).
- Copy your PostgreSQL host, database name, username, and password.

### 2. Configure Local Dev Credentials
Copy the example file:
```bash
cp backend/src/main/resources/application-dev.yml.example backend/src/main/resources/application-dev.yml
```
Update `application-dev.yml` with your Neon/Supabase (or local PostgreSQL) JDBC URL, username, password, and a random 64-character `JWT_SECRET`.
*(Never commit `application-dev.yml`—it is already in `.gitignore`.)*

### 3. Run the Spring Boot Server
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```
Flyway will automatically create all **23 MVP tables** (`V1__mvp_schema.sql`) and seed **J M J Welding Works**, the 3 roles, 9 product categories, and MS/SS material specs (`V2__seed_data.sql`).

### 4. Verify Endpoints
- **Public Workshop Info**:
  ```bash
  curl http://localhost:8080/api/workshop/info
  ```
- **Register a Customer**:
  ```bash
  curl -X POST http://localhost:8080/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{"fullName":"Test Customer","mobileNumber":"9876543210","password":"Password@123","preferredLanguage":"kn"}'
  ```
- **Login**:
  ```bash
  curl -X POST http://localhost:8080/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"mobileNumber":"9876543210","password":"Password@123"}'
  ```
- **Fetch Current Profile** (replace `<ACCESS_TOKEN>`):
  ```bash
  curl http://localhost:8080/api/auth/me \
    -H "Authorization: Bearer <ACCESS_TOKEN>"
  ```

## Implemented Steps
- **Step 1**: Auth (JWT + refresh), Workshop Info, Roles (`CUSTOMER`, `OWNER`, `WORKER`), Flyway schema (`V1`–`V3`).
- **Step 2**: Product Catalogue (`/api/categories`, `/api/products`), Material Guide (`/api/materials`), Design Gallery (`/api/designs`) & Cloudinary upload/signature endpoints (`/api/media`).
- **Step 3**: Profiles & Saved Addresses (`/api/profile`, `/api/addresses`), Worker Accounts (`/api/workers`), Custom Fabrication Enquiries (`/api/enquiries`), Quotations & Immutable Revisions (`/api/quotations`, supporting `PER_KG`, `PER_SQFT`, `LUMP_SUM`), Orders & Payments (`/api/orders`), Worker Tasks & Customer-Approved Progress Updates (`/api/tasks`, `/api/updates`), Notifications (`/api/notifications`), and Owner Dashboard (`/api/dashboard/summary`).
- **Step 4**: Expo React Native mobile app (`mobile/`) with Industrial Charcoal/Bronze UI (`#111315`, `#1B1F22`, `#B58A58`, `#D6B779`) and live English/Kannada (`en`/`kn`) toggle.

## Step 2 Endpoints
- **Categories**: `GET /api/categories`, `GET /api/categories/{idOrSlug}`, Owner: `POST/PUT/DELETE /api/categories`
- **Materials**: `GET /api/materials`, `GET /api/materials/{idOrCode}`, Owner: `POST/PUT/DELETE /api/materials`
- **Products**: `GET /api/products` (`categoryId`, `categorySlug`, `materialCode`, `featured`, `search`, `page`, `size`), `GET /api/products/{idOrSlug}`, Owner: `POST/PUT/DELETE /api/products`, `POST /api/products/{id}/images`, `POST /api/products/{id}/images/upload`, `DELETE /api/products/{id}/images/{imageId}`, `PATCH /api/products/{id}/images/{imageId}/primary`
- **Designs & Completed Projects**: `GET /api/designs` (`categoryId`, `categorySlug`, `materialCode`, `designStyle`, `completedOnly`, `featured`, `search`, `page`, `size`), `GET /api/designs/{id}`, Owner: `POST/PUT/DELETE /api/designs`, `POST /api/designs/{id}/images`, `POST /api/designs/{id}/images/upload`, `DELETE /api/designs/{id}/images/{imageId}`
- **Media (Cloudinary)**: Authenticated `POST /api/media/upload`, `GET /api/media/signature`, Owner: `DELETE /api/media?publicId=...`

## Step 3 Endpoints
- **Profile, Addresses & Workers**: `PUT /api/profile`, `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}`, Owner: `GET/POST /api/workers`, `PUT /api/workers/{id}`
- **Enquiries**: `GET/POST /api/enquiries`, `GET/PUT /api/enquiries/{id}`, `POST /api/enquiries/{id}/attachments`, `POST /api/enquiries/{id}/attachments/upload`, `DELETE /api/enquiries/{id}/attachments/{attachmentId}`, Owner: `PATCH /api/enquiries/{id}/status`
- **Quotations**: `GET /api/quotations`, `GET /api/quotations/enquiry/{enquiryId}`, `GET /api/quotations/{id}`, `GET /api/quotations/{id}/revisions`, Owner: `POST/PUT /api/quotations`, `POST /api/quotations/{id}/send`, Customer: `POST /api/quotations/{id}/accept`, `POST /api/quotations/{id}/request-modification`, `POST /api/quotations/{id}/reject`
- **Orders, Tasks & Updates**: `GET /api/orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/history`, `GET /api/orders/{id}/updates`, Owner: `PATCH /api/orders/{id}/status`, `POST /api/orders/{id}/payments`, `POST /api/tasks`, `PATCH /api/updates/{id}/visibility`, `GET /api/dashboard/summary`, Owner/Worker: `GET /api/tasks`, `PATCH /api/tasks/{id}/status`, `POST /api/updates`, `POST /api/updates/upload`
- **Notifications**: `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all`

## Automatic GitHub Sync (`https://github.com/Alwyn18/JMJ-Welding-Works`)
- **Background File Watcher**: `scripts/git-auto-sync.ps1` monitors the workspace, debounces edits (10s), commits changes, and pushes automatically to `origin/main` (auto-starts at Windows sign-in via `JMJ-GitHub-AutoSync.vbs` in Startup).
- **Manual Controls**: Double-click `scripts/start-auto-sync.bat` to start or `scripts/stop-auto-sync.bat` to stop; `.git/hooks/post-commit` also auto-pushes manual commits.
