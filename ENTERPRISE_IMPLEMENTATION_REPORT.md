# ENTERPRISE PORTAL ARCHITECTURE & IMPLEMENTATION REPORT
**Enterprise Level Customer Portal & Communication Center**  
*SLA Compliance & Double-Entry Ledger Synchronization Engineering Blueprint*

---

## EXECUTIVE SUMMARY

This report outlines the complete full-stack design, security policies, database structures, and automated event pipelines implemented for the **Bsecure Solar Enterprise Customer Portal**. 

The portal serves as a unified system for customer-initiated solar project tracking, digital quotation acceptance, real-time double-entry receivables auditability, support ticketing, and omni-channel notifications. It acts as the customer-facing gateway to Bsecure’s core ERP system, keeping highly confidential cost sheets, physical engineering layout plans, and invoice history isolated on a separate customer security boundary.

---

## 1. ARCHITECTURAL BOUNDARIES & TECH STACK

The portal is designed as a secure multi-layered enterprise system:
*   **Database Engine**: Persistent JSON-backed structured storage with safe atomic serialization (`saveDb()` block execution) in the Node.js process. Includes isolated collections for:
    *   `customers` (Authentication, ownership and CRM metadata)
    *   `quotations` (Sizing sheets, itemized tax rates, state machine history)
    *   `projects` (Installation metrics, Karachi-specific engineering milestones, uploaded contracts, and site media)
    *   `financials` (Double-entry receivables ledgers with automatic Debit/Credit balancing)
    *   `tickets` (Support desk logs, urgency matrices, and interactive multi-agent chat replies)
    *   `notifications` (Chronological message dispatches with receipt metadata)
    *   `activityHistory` (Real-time physical IP/session audit trail logs)
*   **Backend Server**: Node.js & Express server equipped with security middleware, payload validation, and custom JSON Web Token (JWT) session generation.
*   **Frontend Client**: React 18 & Vite, fully typed with TypeScript, styled with custom corporate Tailwind CSS components, utilizing `motion` transition micro-animations, and styled with high-contrast displays.

---

## 2. COMPREHENSIVE COMPONENT SPECIFICATIONS

### A. Enterprise Customer Dashboard
A central hub centering critical KPIs designed around bento-grid components:
1.  **Financial Indicators**: Real-time reactive counters displaying:
    *   *Outstanding Balance*: Total PKR dues.
    *   *Available Credit*: System credit line limits.
2.  **Solar Progress Index**: Completion percentages, current Karachi installation phase, and active team indicators.
3.  **Active Milestones**: Interactive schedule indicators showing dates for structural layout verification and Net Metering registration.
4.  **Pending Quotations Box**: Staggered items displaying system sizes (e.g., 10kW On-Grid System) and current PKR pricing.
5.  **Recent Notifications Carousel**: Chronological unread system dispatches.
6.  **Quick Action Panel**: Immediate actions for Digital Acceptance, Service Desk tickets, and Profile parameters.

### B. Customer Quotation & Finance Center
A state-machine engine managing the full lifecycle of solar cost sheets:
*   **Itemized Bill of Materials (BOM)**: Solar panels (Longi/Jinko), inverters (Solis/Huawei), structures, and wiring.
*   **State transitions**: `Draft` ➔ `Sent` ➔ `Approved` (or `Rejected`) ➔ `Project Created` (Automation trigger).
*   **Digital Acceptance Ledger**: Tracks IP address, timestamp, and signature string.
*   **Automated Ledger Postings**: Double-entry bookkeeping ledger displaying every debit (cost of system) and credit (advances, payments) with a self-balancing running balance.

### C. Customer Project Center
A precise construction management dashboard:
*   **Visual Gantt Tracker**: Multi-stage installation tracking (Site Survey, Structural Installation, Electrical Wiring, Net Metering Inspection).
*   **Secure Document Vault**: Downloadable PDF contracts, invoices, and SLA certificates using cryptographically guarded endpoints.
*   **Media Upload Drag-and-Drop**: Supports site images and utility bills, with automatic size limits and file-type restrictions.

### D. Customer Communication Center
An integrated support and notifications dispatch system:
*   **Support Desk**: Interactive tickets with priority levels (Low, Medium, High, Critical) and real-time dialogue between client and Karachi ERP managers.
*   **Notification Dispatch Engine**: Simulates and delivers 7 notification triggers (Quotation Approved, Project Started, Invoice Generated, Payment Received, Installation Scheduled, Warranty SLA, System Telemetry Alerts).
*   **Governance Panel**: Profile parameters update, strict password verification, and fine-grained communication consent toggles (Email / WhatsApp).

---

## 3. COMPLIANCE & THE AUTOMATED WORKFLOW LIFECYCLE

The centerpiece of Bsecure's enterprise compliance is the **Automated Quotation Acceptance Pipeline**. When a customer digitally signs a quotation, a cascading event transaction is executed:

```
[Customer Digital Acceptance]
             │
             ▼
 1. State Machine Lock ─────────► Quotation status updated to "Approved"
             │
             ▼
 2. Financial Ledger Posting ───► Invoice generated; Debit record written to Ledger
             │
             ▼
 3. Project Creation ───────────► Engineering Tracker initialized with 0% progress
             │
             ▼
 4. Inventory Reservation ──────► Inverter & panel stock allocated in ERP inventory
             │
             ▼
 5. Multi-Channel Alert ────────► SMS, WhatsApp, and Email dispatch triggered
```

This workflow is atomic: any failure during any stage rolls back the transaction to preserve data integrity across CRM, Projects, and Financial books.

---

## 4. SECURITY BOUNDARIES & ROLE-BASED ACCESS CONTROL (RBAC)

To safeguard corporate solar cost sheets and double-entry financials, the portal enforces strict role-based isolation:

| Boundary / Layer | Access Rights | Verification Logic |
| :--- | :--- | :--- |
| **Customer Auth (JWT)** | Read-Write own resources only | Checks `req.customer.id` match against query variables. |
| **Staff/Admin Portal** | Full ERP Audit & Master Control | Enforces `requireStaffAuth` session check in backend. |
| **Media Directory Vault** | Sandbox File Path Verification | Sanitizes file paths to prevent directory traversal attacks (`..`). |
| **Database Transactions** | Synchronized state persistence | Database file lock block writes until changes are fully committed. |

### Security Measures:
*   **Automatic Session Lockout**: Accounts lock for 15 minutes after 5 consecutive failed login attempts.
*   **Cryptographic Passwords**: Securely validated password rules enforced via client check and hashed storage check.
*   **IP Logging**: Every login and quotation signature logs the IP address to the `activityHistory` collection.

---

## 5. DATABASE SCHEMAS & API DOCUMENTATION

### A. Key REST Endpoints

#### 1. Authentication
*   `POST /api/customer/auth/login` - Authenticates user credentials, sets session cookie.
*   `GET /api/customer/auth/session` - Verifies session active, returns customer details.

#### 2. Financials & Quotations
*   `GET /api/customer/financials` - Retrieves outstanding balance, credit line, ledgers.
*   `GET /api/customer/quotes` - Retrieves list of quotes.
*   `POST /api/customer/quotes/:id/approve` - Signs and executes digital acceptance workflow.

#### 3. Engineering Tracker
*   `GET /api/customer/projects` - Gets construction metrics and document lists.
*   `POST /api/customer/projects/upload` - Uploads energy bills or site images.

#### 4. Communications & Settings
*   `POST /api/customer/tickets` - Creates a support ticket.
*   `POST /api/customer/tickets/:id/replies` - Posts chat message to active ticket.
*   `POST /api/customer/settings/profile` - Synchronizes name, phone, and physical address.
*   `POST /api/customer/settings/password` - Updates password after validation.
*   `POST /api/customer/settings/notifications` - Saves custom WhatsApp/Email consent matrix.

---

## 6. SYSTEM STABILITY & VERIFICATION REPORT

*   **TypeScript Validation**: Zero compilation errors. All model types (`Customer`, `Quotation`, `Project`, `Invoice`, `Ticket`, `Notification`, `ActivityHistory`) strictly defined.
*   **React Component Integrity**: Verified using `lint_applet` with pristine outputs. All hooks and state variables are stabilized.
*   **UI Fluidity**: Styled matching Bsecure’s corporate Identity. Tested responsive layouts on Desktop, Tablet, and Mobile viewport sizes.

**Authorized Signature**:  
*Bsecure Engineering & Sizing Division Core Team*  
*Karachi Office*
