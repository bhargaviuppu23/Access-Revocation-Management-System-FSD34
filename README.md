# Access Revocation Management System (FSD-34)

An enterprise-grade full-stack **Access Revocation Management System** built from scratch with **Java 24 + Spring Boot 4**, **Spring Security**, **Spring Data MongoDB**, **JWT Authentication**, **MongoDB Atlas**, and a **React + Vite + Tailwind CSS** dashboard.

---

## Project Overview

Organizations need strict governance over user access privileges. This system allows administrators to monitor user accounts, grant access, revoke access, restore previously revoked access, and inspect a complete chronological audit log stored in **MongoDB Atlas**.

### Critical Business Rule Enforced

> **Revoked access must NEVER be restorable by the user.**
>
> Once an administrator revokes a user's access:
> 1. The user's `accessStatus` is immediately updated to `REVOKED` in MongoDB.
> 2. An immutable audit record is persisted in `access_history` capturing the administrator's identity, action, status transition, timestamp, and remarks.
> 3. Every backend request re-loads the user's state from MongoDB (never trusting stale JWT claims).
> 4. Revoked users can still sign in to view their current access status and revocation details, while restricted operations and all `/api/admin/**` endpoints return **HTTP 403 Forbidden**.
> 5. Only an authenticated **ADMIN** can restore revoked access.

---

## Features

- **Zero-Bypass Backend Security**: Stateless JWT authentication combined with per-request MongoDB user state lookup, BCrypt password hashing (`strength = 12`), and Spring Security `@PreAuthorize` + filter-chain enforcement.
- **Role Separation (`USER` vs `ADMIN`)**: Public registration strictly provisions `USER` accounts (`Role.USER` hardcoded server-side). Initial `ADMIN` provisioning runs securely via environment variables (`APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD`).
- **Admin Governance Console**: Real-time statistics (Total Users, Active Users, Revoked Users, Recent Access Changes), user search & multi-filter table, confirmation modals with audit remarks, and per-user & global audit history views.
- **User Access Portal**: Live status banner, revocation details (who revoked, when, and why), interactive protected-operation verification check, and personal access history timeline.
- **Cloud-Ready**: Maven Wrapper (`mvnw` / `mvnw.cmd`), `backend/Dockerfile` for Render, `frontend/vercel.json` for Vercel SPA routing, and environment-variable-driven configuration.

---

## Architecture

```text
┌──────────────────────────────┐        HTTPS / JSON + Bearer JWT       ┌────────────────────────────────────┐
│  React + Vite + Tailwind UI  │ ─────────────────────────────────────► │   Spring Boot 4 REST API (Java 24) │
│  (Vercel SPA)                │ ◄───────────────────────────────────── │   (Render Docker Service)          │
└──────────────────────────────┘                                        └─────────────────┬──────────────────┘
                                                                                          │ Spring Data MongoDB
                                                                                          ▼
                                                                        ┌────────────────────────────────────┐
                                                                        │         MongoDB Atlas              │
                                                                        │  Collections:                      │
                                                                        │   • users                          │
                                                                        │   • access_history                 │
                                                                        └────────────────────────────────────┘
```

---

## Technology Stack

### Backend
- **Java 24** (bytecode target `24`, compatible with Java 24+)
- **Spring Boot 4.0.11** (`spring-boot-starter-webmvc`, `spring-boot-starter-security`, `spring-boot-starter-data-mongodb`, `spring-boot-starter-validation`, `spring-boot-starter-actuator`)
- **JJWT (`0.12.6`)** with `jjwt-gson` (HMAC-SHA256 stateless JWTs)
- **BCryptPasswordEncoder** for password hashing
- **Maven Wrapper (`mvnw`, `mvnw.cmd`)** — no local Maven installation required

### Database
- **MongoDB Atlas** (`access_revocation_db`)

### Frontend
- **React 18** + **Vite 6**
- **Tailwind CSS 3**
- **Axios** (centralized interceptors for JWT & error normalization)
- **React Router 6**
- **Lucide React**

---

## User Roles & Permissions

| Capability | USER | ADMIN |
| --- | :---: | :---: |
| Register via `/api/auth/register` | ✅ (Always creates `USER`) | ❌ (Provisioned via env vars) |
| Sign in via `/api/auth/login` | ✅ | ✅ |
| View own profile & access status | ✅ (Even when `REVOKED`) | ✅ |
| View revocation remarks & history | ✅ (Own account only) | ✅ (All accounts) |
| Perform restricted operations when `REVOKED` | ❌ (`403 Forbidden`) | ❌ (`403 Forbidden`) |
| View all users & dashboard statistics | ❌ (`403 Forbidden`) | ✅ |
| Grant / Revoke / Restore user access | ❌ (`403 Forbidden`) | ✅ (Cannot self-modify) |
| View global & per-user `access_history` | ❌ (`403 Forbidden`) | ✅ |

---

## Database Collections (`access_revocation_db`)

### 1. `users`
| Field | Type | Description |
| --- | --- | --- |
| `_id` (`id`) | `String` | MongoDB ObjectId string |
| `name` | `String` | User full name |
| `email` | `String` | Unique normalized lowercase email (indexed) |
| `password` | `String` | BCrypt hashed password |
| `role` | `Enum` | `USER` or `ADMIN` |
| `accessStatus` | `Enum` | `GRANTED` or `REVOKED` |
| `createdAt` | `Instant` | Account creation timestamp |
| `updatedAt` | `Instant` | Last modification timestamp |

### 2. `access_history`
| Field | Type | Description |
| --- | --- | --- |
| `_id` (`id`) | `String` | MongoDB ObjectId string |
| `targetUserId` | `String` | Target user ID (indexed) |
| `targetUserName` | `String` | Snapshot of target user name |
| `targetUserEmail` | `String` | Snapshot of target user email |
| `action` | `Enum` | `GRANT`, `REVOKE`, or `RESTORE` |
| `previousStatus` | `Enum` | `GRANTED` or `REVOKED` |
| `newStatus` | `Enum` | `GRANTED` or `REVOKED` |
| `performedBy` | `String` | Administrator email |
| `performedById` | `String` | Administrator user ID |
| `performedByName` | `String` | Administrator name |
| `timestamp` | `Instant` | Event timestamp (indexed) |
| `remarks` | `String` | Administrative reason / audit note |

---

## API Documentation

### Health
- `GET /api/health` — Public health check that pings MongoDB (`{ status: "UP", database: "CONNECTED" }`).

### Authentication
- `POST /api/auth/register` — Public registration (always provisions `Role.USER`, `AccessStatus.GRANTED`).
- `POST /api/auth/login` — Authenticates user/admin and returns `{ token, tokenType, expiresInMs, user }`.

### User Endpoints (`ROLE_USER` or `ROLE_ADMIN`)
- `GET /api/users/me` — Returns current user profile fetched from MongoDB.
- `GET /api/users/me/access-status` — Returns live `accessStatus`, `canSelfRestore: false`, latest revocation metadata, and personal history.
- `PUT /api/users/me` — Updates display name (**blocked with `403` when `REVOKED`**).
- `GET /api/users/me/protected-check` — Verifies active `GRANTED` access (**blocked with `403` when `REVOKED`**).

### Admin Endpoints (`ROLE_ADMIN` + `GRANTED` required)
- `GET /api/admin/users?search=&status=&role=` — Lists and filters all registered users.
- `GET /api/admin/dashboard` — Returns user counts (`totalUsers`, `activeUsers`, `revokedUsers`) and `recentChanges`.
- `POST /api/admin/users/{id}/grant` — Grants access (`{ remarks }`).
- `POST /api/admin/users/{id}/revoke` — Revokes access (`{ remarks }`).
- `POST /api/admin/users/{id}/restore` — Restores `REVOKED` access (`{ remarks }`).
- `GET /api/admin/users/{id}/history` — Returns target user summary and full `access_history`.
- `GET /api/admin/history?action=` — Returns full system `access_history`.

---

## Environment Variable Configuration

### Backend (`backend/.env.example`)
| Variable | Description | Example |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB Atlas SRV connection string | `mongodb+srv://user:pass@cluster.mongodb.net/access_revocation_db?retryWrites=true&w=majority` |
| `MONGODB_DB_NAME` | Database name | `access_revocation_db` |
| `JWT_SECRET` | Secret signing key (min 32 characters) | *(generate strong random 32+ char string)* |
| `JWT_EXPIRATION_MS` | JWT validity duration in ms | `86400000` (24 hours) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173,https://your-app.vercel.app` |
| `APP_ADMIN_NAME` | Initial admin display name | `System Administrator` |
| `APP_ADMIN_EMAIL` | Initial admin email | `admin@accessrevocation.local` |
| `APP_ADMIN_PASSWORD` | Initial admin password | *(strong secret password)* |
| `PORT` | Server port | `8080` |

### Frontend (`frontend/.env.example`)
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend base URL | `http://localhost:8080` |

---

## Local Installation & Running

### 1. Backend (Uses Maven Wrapper — no manual Maven install needed)
```bash
cd backend
# Set environment variables (MONGODB_URI, JWT_SECRET, APP_ADMIN_EMAIL, APP_ADMIN_PASSWORD)
# Windows PowerShell:
$env:MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-url>/access_revocation_db?retryWrites=true&w=majority"
$env:JWT_SECRET="replace-with-a-strong-32-character-minimum-secret-key"
$env:APP_ADMIN_EMAIL="admin@accessrevocation.local"
$env:APP_ADMIN_PASSWORD="ChangeMeStrongAdminPass123!"

.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Deployment Instructions

### MongoDB Atlas Setup
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, allow `0.0.0.0/0` (required for cloud deployments like Render whose outbound IPs are dynamic).
4. Click **Connect → Drivers** and copy the SRV connection string, replacing `<password>` and setting the database name to `access_revocation_db`.

### Backend Deployment on Render
1. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repository.
2. Set **Root Directory** to `backend`.
3. Choose **Docker** runtime (uses `backend/Dockerfile` with Eclipse Temurin Java 24 + `./mvnw`).
4. Add environment variables in Render Dashboard: `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS` (your Vercel URL), `APP_ADMIN_NAME`, `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD`.
5. Deploy and verify `https://<your-render-service>.onrender.com/api/health`.

### Frontend Deployment on Vercel
1. Import the GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend` and **Framework Preset** to `Vite`.
3. Add environment variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`.
4. Deploy (`frontend/vercel.json` handles SPA client-side routing automatically).

---

## Git Branching Strategy

This repository maintains three primary branches:
- `main` — Production-ready, tested releases used for deployment.
- `features` — Integration & verification branch where completed work from `developer` is tested before merging into `main`.
- `developer` — Active development branch for backend modules, frontend pages, and fixes.

---

## Live Links & Repository

- **GitHub Repository**: https://github.com/bhargaviuppu23/Access-Revocation-Management-System-FSD34
- **Live Backend URL (Render)**: https://access-revocation-management-system-fsd34.onrender.com
- **Backend Health Check**: https://access-revocation-management-system-fsd34.onrender.com/api/health
- **Live Frontend URL (Vercel)**: https://access-revocation-management-system-eosin.vercel.app
