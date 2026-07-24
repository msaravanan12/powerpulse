# PowerPulse – Smart Electricity Billing Management System

PowerPulse is a modern, digitized electricity billing web platform built for both consumers and Electricity Board (EB) employees. It replaces manual audits, transcription slips, and delayed bills with an automated, camera-based character recognition (OCR) metering app for auditors, and a premium interactive dashboard for consumers.

---

## ⚡ Core Features

### 1. EB Employee/Auditor Workspace
* **Mobile-Responsive Scanner:** Auditor camera input snaps pictures of physical electricity meters.
* **Tesseract.js OCR Extraction:** The browser-based OCR automatically extracts digital consumption values (0-9).
* **Mock Meter Generator:** Integrates a built-in virtual canvas meter generator, enabling quick sandbox testing of the OCR capabilities without needing a webcam or physical meter photo.
* **Manual Verification Fields:** Auditors review the OCR confidence score and correct any reading errors before posting.
* **Instant Billing Invoice:** Automatically computes usage units and prints an on-screen thermal-like billing receipt.

### 2. Consumer Hub
* **Invoice Summary Cards:** Review current month usage units, total bill amount due, payment status, and due dates.
* **Slab Tariff Calculator:** Clear breakdown displaying exactly how usage units fell into tariff slabs.
* **Simulated Payments:** Quick action button to trigger instant payment transitions (`Unpaid` ➔ `Paid`).
* **12-Month Billing Ledger & Logs:** Visual tracking tables listing historical monthly bills and previous meter reading submissions.
* **Complaints Desk:** Submit connection/billing issues and track support ticket states (`Open` ➔ `Resolved`).

### 3. EB Admin Dashboard
* **Registry Database:** Search and browse registered consumer accounts, their connection details, and physical addresses.
* **Stats Panel:** Real-time summary cards mapping active consumers, total complaints, open tickets, and resolved tasks.
* **Resolution Console:** Review customer complaints and close support tickets with a single click.

---

## 🛠️ Technology Stack
* **Frontend:** React.js, Vite, Vanilla CSS (Premium Electric UI with Custom Scrollbars & Glassmorphism), Lucide React (Icons), Tesseract.js (Client-side OCR).
* **Backend:** Node.js, Express.js, JWT (Authentication & Roles), Mongoose.
* **Database:** MongoDB (with an automatic fallback to an in-memory `mongodb-memory-server` if local MongoDB is not running).

---

## 🚀 How to Run the App

First, recommend to set the project folder as your active workspace.

### Step 1: Run Backend Server
Navigate to the `backend` folder and run:
```bash
cd backend
npm install
npm start
```
*Note: The backend will auto-seed test accounts if the database is empty, and fallback to an in-memory MongoDB database if local Mongo isn't running.*

### Step 2: Run Frontend Server
Navigate to the `frontend` folder and run:
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** in your browser.

---

## 🧪 Developer Sandbox Demo Accounts

For convenient evaluation, the database auto-seeds the following roles upon startup. Log in from the same portal with these credentials:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **EB Employee** | `employee@powerpulse.com` | `employee123` | Can scan meters, run OCR, and generate bills. |
| **Consumer** | `consumer@powerpulse.com` | `consumer123` | Account connected to Meter `MTR-789012`. Can pay bills, view histories, and file complaints. |
| **EB Admin** | `admin@powerpulse.com` | `admin123` | Can view all registered consumers and resolve active complaints. |
| **Consumer 2** | `bruce@waynecorp.com` | `bruce123` | Account connected to Meter `MTR-112233`. |

---

## 📐 Tariff Slab Logic
Billing calculations strictly implement cumulative slab rates:
* **0 - 100 units:** ₹5.00 per unit
* **101 - 200 units:** ₹7.00 per unit
* **201+ units:** ₹10.00 per unit

*Example calculation for 250 units consumption:*
$$\text{Cost} = (100 \times 5) + (100 \times 7) + (50 \times 10) = 500 + 700 + 500 = \text{₹1700.00}$$
*(Average tariff rate: ₹6.80/unit)*
