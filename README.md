# API Mobile JKN 🏥

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7.x-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-SIMRS_Khanza-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

A production-grade, high-performance **TypeScript rewrite** of the legacy **SIMRS Khanza Mobile JKN bridging API service**. Built with **Express 5**, **Prisma ORM (v7)**, and in-memory queue concurrency to replace legacy bottlenecks, prevent ticket race conditions, and ensure resilient, real-time interoperability between hospital database systems and BPJS Kesehatan.

---

## 📌 Project Overview

In Indonesian healthcare facilities running **SIMRS Khanza**, outpatient registration through BPJS Kesehatan's Mobile JKN app frequently experiences high morning traffic surges. Legacy bridging implementations can encounter concurrency bottlenecks, doctor quota over-allocation, and latency issues when validating eligibility (e.g., referral letters / *Surat Kontrol*).

This project is a modern, decoupled API service re-engineered from the ground up:
- **Outpatient Queue Management (*Antrean Poliklinik*)**: Real-time status lookup, ticket booking, remaining queue estimation, geofenced check-in, and cancellations.
- **Surgery Scheduling (*Jadwal Operasi*)**: Daily hospital-wide surgery schedules and individualized patient tracking.
- **Pharmacy Prescription Queue (*Antrean Farmasi*)**: Automated drug dispensing queueing for compound (*racikan*) and non-compound (*non-racikan*) prescriptions.
- **Resilient Asynchronous Synchronization**: In-memory task queuing (`fastq`) with exponential retries and database audit trails for BPJS push endpoints.

> [!IMPORTANT]
> ### ⚠️ Critical Development Notices
> 1. **BPJS Response Code Refactoring**:
>    All API response codes must be refactored to strictly comply with BPJS Kesehatan (Mobile JKN Bridging) specifications. All responses (both success and error outcomes) must adhere to the BPJS metadata standard (`code` and `message`), ensuring appropriate metadata codes (e.g., `code: 200` for successful requests, `code: 201` for specific non-fatal conditions or missing records, and standard BPJS error codes) alongside matching HTTP status codes.
> 2. **Dedicated Database Table for Pharmacy Queue (`t_antrian_farmasi`)**:
>    The Pharmacy Queue feature requires creating a dedicated table (`t_antrian_farmasi`) in the SIMRS Khanza database mapped to the Prisma `AntreanFarmasi` model. This table is not part of default SIMRS Khanza installations and must be manually created before pharmacy endpoints are used.

---

## 🏗️ System Architecture & Interaction Flow

```mermaid
flowchart TD
    subgraph Client ["BPJS Kesehatan / Mobile JKN"]
        MJKN["📱 Mobile JKN App / BPJS Server"]
    end

    subgraph Gateway ["API Mobile JKN Service (Express + TypeScript)"]
        RL["🛡️ Rate Limiter (express-rate-limit)"]
        AUTH["🔐 JWT & Auth Middleware"]
        VAL["📋 Zod Runtime Validation"]
        CTRL["🎮 Controllers (Antrean, Operasi, Farmasi)"]
        SVC["⚙️ Service Layer"]
        Q["⚡ fastq Concurrency Worker (Serialized Booking)"]
        BG["🔄 Background Task Queue (Retry & Fallback)"]
    end

    subgraph Storage ["Hospital Data Layer"]
        PRISMA["💎 Prisma ORM Client"]
        SIMRS[("🗄️ SIMRS Khanza MySQL DB<br/>reg_periksa, referensi_mobilejkn_bpjs")]
    end

    subgraph External ["BPJS Antrean RS Cloud"]
        BPJS_API["☁️ BPJS Antrean RS Service<br/>(HMAC-SHA256 Signature)"]
    end

    MJKN -->|HTTPS Request| RL
    RL --> AUTH
    AUTH --> VAL
    VAL --> CTRL
    CTRL --> SVC
    SVC --> Q
    Q --> PRISMA
    PRISMA <--> SIMRS
    SVC -.->|Async Push Task| BG
    BG -->|HMAC Signed HTTP| BPJS_API
    BG -.->|Update statuskirim| PRISMA
```

---

## ⚡ Engineering Highlights & Architectural Decisions

### 1. Concurrency Control & Anti-Double-Booking
During peak morning registration hours, concurrent requests for the same doctor quota can trigger race conditions. This project serializes quota evaluation and ticket creation using an in-memory queue powered by [`fastq`](https://github.com/mcollina/fastq). Critical sections execute sequentially with database transactions (`$transaction`), guaranteeing:
- Zero over-booking beyond defined daily doctor quota.
- Monotonically increasing queue numbers without gaps.
- Sub-millisecond queuing latency without database-level deadlocks.

### 2. Strict Type Safety with Prisma ORM
Rather than writing unstructured raw SQL strings against complex SIMRS tables, database interactions are structured using **Prisma ORM (v7)**. Schema mappings (`@map`) reflect legacy SIMRS Khanza table nomenclature (e.g., `reg_periksa`, `poliklinik`, `dokter`, `pasien`, `referensi_mobilejkn_bpjs`) while exposing clean, strongly-typed TypeScript models throughout repository layers.

### 3. Asynchronous BPJS Dispatch with Resilient Retries
When a patient books an appointment, the API immediately responds with the generated ticket to meet strict SLA requirements (< 1s). The subsequent synchronization to BPJS cloud endpoints is offloaded to a resilient background worker:
- **Exponential Retry Mechanism**: Automatically retries failed external requests up to 3 times on network hiccups.
- **Audit Persistence**: Every synchronization attempt logs its state (`statuskirim`, `task_id`) directly to the database for full traceability.

### 4. BPJS Interoperability Security
Implements BPJS-compliant cryptographic standards:
- **HMAC-SHA256 Signature**: Computed from `consId & timestamp` using the shared hospital `secretKey`.
- **Custom Request Headers**: Validates `x-token`, `x-username`, `x-cons-id`, and `x-timestamp` on incoming and outgoing traffic.
- **Symmetric Payload Obfuscation**: AES encryption utilities for sensitive transit tokens.

---

## 🛠️ Tech Stack

| Component | Technology | Description & Rationale |
| :--- | :--- | :--- |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) | End-to-end type safety, strict null checking, and robust maintainability |
| **Runtime** | [Node.js v18+](https://nodejs.org/) | Non-blocking asynchronous I/O engine |
| **Framework** | [Express 5](https://expressjs.com/) | Modern HTTP server routing with built-in native Promise error handling |
| **Database ORM** | [Prisma 7](https://www.prisma.io/) | Schema modeling and type-safe query generation for relational storage |
| **Database** | MySQL / MariaDB | Core Hospital Information System (SIMRS Khanza) database |
| **Concurrency Queue** | `fastq` | High-performance in-memory task worker for serialization and async sync |
| **Validation** | [Zod](https://zod.dev/) | Strict runtime validation schemas for request bodies, query params, and headers |
| **Security & Auth** | `jsonwebtoken`, `crypto` | Stateless JWT token sessions and HMAC-SHA256 BPJS signature calculation |
| **Rate Limiter** | `express-rate-limit` | IP-based request throttling protecting gateway endpoints from abuse |
| **Logging** | [Winston](https://github.com/winstonjs/winston) | Structured JSON logging with daily rotating log files |

---

## 📁 Repository Structure

```text
api-mobile-jkn/
├── prisma/
│   └── schema.prisma           # Prisma schema mapped to legacy SIMRS Khanza tables
├── src/
│   ├── main.ts                 # Application entrypoint & HTTP server listener
│   ├── application/
│   │   ├── database.ts         # PrismaClient singleton configuration
│   │   ├── limiter.ts          # Express rate limiter configuration
│   │   ├── logging.ts          # Structured Winston logger (Console & File rotation)
│   │   └── web.ts              # Express app initialization & middleware pipeline
│   ├── controller/
│   │   ├── antrean.controller.ts     # Handlers for Outpatient Queue endpoints
│   │   ├── farmasi.controller.ts     # Handlers for Pharmacy Queue endpoints
│   │   ├── monitoring.controller.ts  # Handlers for queue telemetry & health check
│   │   ├── operasi.controller.ts     # Handlers for Surgery Schedule endpoints
│   │   └── user.controller.ts        # Handlers for Gateway login & authentication
│   ├── error/
│   │   └── response.error.ts         # Custom HTTP error class (ResponseError)
│   ├── middleware/
│   │   ├── auth.middleware.ts        # JWT verification middleware
│   │   ├── error.middleware.ts       # Global error handling (Zod, Prisma, HTTP 4xx/5xx)
│   │   └── login.middleware.ts       # Header credential validation for login
│   ├── model/
│   │   ├── antrean.model.ts          # DTOs & interfaces for Queue requests/responses
│   │   ├── farmasi.model.ts          # DTOs for Pharmacy Queue
│   │   ├── header.model.ts           # Header metadata models
│   │   ├── operasi.model.ts          # DTOs for Surgery Schedules
│   │   ├── user.model.ts             # DTOs for Auth sessions
│   │   └── web.model.ts              # Standardized API response wrapper
│   ├── repository/
│   │   ├── dokter.repository.ts      # Doctor schedules & quota queries
│   │   ├── operasi.repository.ts     # Surgery bookings & schedules queries
│   │   ├── poliklinik.repository.ts  # Outpatient clinic mappings
│   │   ├── registrasi.repository.ts  # Patient registrations & queue operations
│   │   ├── resep.repository.ts       # Prescription & medicine dispensing queries
│   │   ├── suratkontrol.repository.ts# Referral letter (Surat Kontrol) verification
│   │   └── user.repository.ts        # Hospital insurer credential queries
│   ├── route/
│   │   └── api.ts                    # REST API route definitions
│   ├── service/
│   │   ├── antrean.service.ts        # Core business logic for outpatient queues
│   │   ├── background-task.service.ts# Asynchronous background dispatcher & retries
│   │   ├── farmasi.service.ts        # Pharmacy queue business logic
│   │   ├── operasi.service.ts        # Surgery schedule query & filter logic
│   │   └── user.service.ts           # Authentication & token creation service
│   ├── utils/
│   │   ├── bpjs.util.ts              # HMAC-SHA256 signature generator & fetch wrapper
│   │   ├── encrypt.util.ts           # Symmetric AES payload encryption utilities
│   │   ├── jwt.util.ts               # JWT signing and verification helpers
│   │   └── normalize-data.util.ts    # Date, time, and code formatters
│   └── validation/
│       ├── antrean.validation.ts     # Zod schemas for queue validation
│       ├── farmasi.validation.ts     # Zod schemas for pharmacy validation
│       ├── operasi.validation.ts     # Zod schemas for surgery validation
│       └── validation.ts             # Generic Zod validation helper
├── package.json                      # Project dependencies & scripts
├── tsconfig.json                     # TypeScript compiler configuration
├── prisma.config.ts                  # Prisma configuration
├── LICENSE                           # MIT License
└── .env.example                      # Environment variables template
```

---

## 📡 API Specification & Endpoints

All responses conform to the standard BPJS JSON response format:

```json
{
  "response": { ... },
  "metadata": {
    "message": "OK",
    "code": 200
  }
}
```

> [!WARNING]
> **BPJS Response Code Standardization Required**:
> All endpoints and error-handling layers must undergo a **response code refactoring** to fully adhere to the BPJS Mobile JKN bridging catalogue. Ensure that `metadata.code` and HTTP status codes strictly follow BPJS guidelines (e.g., `code: 200` on successful transactions, `code: 201` for specific non-fatal status or records not found, and standard BPJS error responses).

### 1. Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/mjkn/auth/login` | Headers (`x-username`, `x-password`) | Authenticate client and generate JWT token session. |

### 2. Outpatient Queue (*Antrean*)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/mjkn/antrean/status` | `x-token`, `x-username` | Get real-time queue count, current active number, and estimated call time. |
| `POST` | `/api/mjkn/antrean` | `x-token`, `x-username` | Book/take an outpatient queue ticket (concurrency-protected via `fastq`). |
| `POST` | `/api/mjkn/antrean/sisa` | `x-token`, `x-username` | Inquire remaining patients ahead in queue by booking code. |
| `POST` | `/api/mjkn/antrean/batal` | `x-token`, `x-username` | Cancel an active queue appointment and release quota. |
| `POST` | `/api/mjkn/antrean/check-in` | `x-token`, `x-username` | Verify patient arrival at hospital premises via booking code. |

### 3. Surgery Schedules (*Jadwal Operasi*)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/mjkn/operasi/jadwal/pertanggal` | `x-token`, `x-username` | Retrieve hospital surgery schedule list within a date range (`tanggalawal`, `tanggalakhir`). |
| `POST` | `/api/mjkn/operasi/jadwal/perpasien` | `x-token`, `x-username` | Retrieve upcoming surgery schedule for a specific patient by BPJS card number (`nopeserta`). |

### 4. Pharmacy Queue (*Antrean Farmasi*)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/mjkn/farmasi/antrean` | `x-token`, `x-username` | Generate pharmacy queue number based on prescription type (*Racikan* / *Non Racikan*). |
| `POST` | `/api/mjkn/farmasi/antrean/status` | `x-token`, `x-username` | Check prescription preparation and dispensing status. |

### 5. Telemetry & Monitoring
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/mjkn/monitoring/queue` | `x-token`, `x-username` | Inspect in-memory task queue length, active workers, and dispatch statistics. |

---

## ⚙️ Getting Started & Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **MySQL / MariaDB**: (Optional for development, required for running live integration queries)

### 1. Clone the Repository
```bash
git clone https://github.com/khoirirrosikin/api-mobile-jkn.git
cd api-mobile-jkn
```

### 2. Install Dependencies
```bash
npm install --no-audit
```

### 3. Configure Environment Variables
Copy the template and fill in your database and BPJS developer credentials:
```bash
cp .env.example .env
```

Key environment configuration:
```env
# Database Configuration (MySQL / SIMRS Khanza)
DATABASE_URL="mysql://simrs_user:your_password@localhost:3306/sik?dateStrings=true"
DATABASE_USER=simrs_user
DATABASE_PASSWORD=your_password
DATABASE_NAME=sik
DATABASE_HOST=localhost
DATABASE_PORT=3306

# Gateway Auth Credentials
MJKN_USER_KEY=your_mjkn_user_key
MJKN_PASSWORD_KEY=your_mjkn_password_key

# Security & Encryption Keys
JWT_SECRET=your_jwt_secret_key_minimum_32_characters
ENCRYPTION_KEY=your_encryption_key_32_characters

# BPJS Antrean RS Service
BPJS_BASE_URL=https://apijkn-dev.bpjs-kesehatan.go.id/antreanrs_dev
BPJS_CONS_ID=your_cons_id
BPJS_USER_KEY=your_user_key
BPJS_SECRET_KEY=your_secret_key
```

### 4. Setup Pharmacy Queue Database Table (`t_antrian_farmasi`)
The `t_antrian_farmasi` table **is not part of the default SIMRS Khanza schema**. Before running pharmacy queue features, you **must create this dedicated table** in your SIMRS database (e.g., `sik`) according to the Prisma `AntreanFarmasi` model.

Execute the following SQL DDL query in your MySQL/MariaDB database:
```sql
CREATE TABLE IF NOT EXISTS `t_antrian_farmasi` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `no_antrian` VARCHAR(100) DEFAULT NULL,
  `no_rekamedis` VARCHAR(15) NOT NULL,
  `nm_pasien` VARCHAR(100) NOT NULL,
  `status_antrian` VARCHAR(100) NOT NULL,
  `tgl_antrian` DATE NOT NULL,
  `keterangan` TEXT DEFAULT NULL,
  `kategori` VARCHAR(100) NOT NULL,
  `created_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `waktu_proses` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `waktu_selesai` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_antrean_farmasi_tgl` (`tgl_antrian`),
  INDEX `idx_antrean_farmasi_rm` (`no_rekamedis`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 5. Generate Prisma Client
Generates type-safe TypeScript definitions strictly offline without needing a running database:
```bash
npx prisma generate
```

### 6. Build and Run
```bash
# Type check without emitting files
npm run build

# Start production server
npm run start
```

The gateway will start listening on port `3300` (or `PORT` defined in `.env`).

---

## 🔒 Security & Data Privacy

- **Credential Safety**: No production database passwords, institution names, or active BPJS production keys are committed to version control. All secrets are managed via parameterized `.env` files.
- **Zero Sensitive Data in VCS**: Internal testing fixtures and local scripts are excluded via `.gitignore` to guarantee absolute data confidentiality and compliance with privacy best practices.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) — free for educational, personal, and commercial adaptations.
