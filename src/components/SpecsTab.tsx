/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { FileCode, Database, Server, Cpu, Terminal, ShieldAlert } from "lucide-react";

export default function SpecsTab() {
  const [activeSubTab, setActiveSubTab] = useState<"architecture" | "schema" | "api" | "mobile-prompt" | "docker" | "cicd">("architecture");
  const [copied, setCopied] = useState(false);

  const mobileAppPrompt = `You are building a production-ready, high-performance companion Android POS application for the Hoima City POS Revenue Management System (HCPRMS).

Design and implement a single-screen responsive mobile application using Flutter or native Kotlin/Compose, adhering to these specifications:

1. LOCAL PERSISTENCE ENGINE (SQLite):
   - Store offline transactions with fields: id (UUID), receipt_number, hotel_name, hotel_tin, amount (UGX), payment_method (Cash, Mobile Money, Card), customer_phone, status (Pending, Completed), and timestamp.
   - Cache active Revenue Officer session & POS machine configuration.

2. CENTRAL GATEWAY SYNCHRONIZATION:
   - Implement an automated background sync loop that attempts to POST unsynced cache records to the Server Endpoint "/api/transactions".
   - Handle connectivity state changes elegantly. Queue unsynced records locally and back off when offline.

3. OFFLINE TRANSACTIONS CREATION (REVENUE COLLECT):
   - Fast Search interface to filter local taxpayers (hotels) by TIN/Name.
   - Multi-option payment mode panel (Cash, Mobile Money, Card).
   - Generate virtual thermal receipts complete with standard Hoima City Council credentials, transaction receipt code, and a scanned validation QR code.

4. ENDPOINT INTEGRATION SETTINGS:
   - Easy API Config screen to input the Gateway URL (e.g., "${window.location.origin}") and Bearer Access Token.
   - Simple validation flow to perform a ping gateway handshake check.`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(mobileAppPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Production Specifications & Deliverables</h2>
          <p className="text-slate-500 text-sm">Enterprise system blueprints, architecture diagrams, and deployment files</p>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
          <button
            onClick={() => setActiveSubTab("architecture")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeSubTab === "architecture" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Cpu className="w-3.5 h-3.5 inline mr-1" /> Architecture
          </button>
          <button
            onClick={() => setActiveSubTab("schema")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeSubTab === "schema" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Database className="w-3.5 h-3.5 inline mr-1" /> DB Schema
          </button>
          <button
            onClick={() => setActiveSubTab("api")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeSubTab === "api" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Terminal className="w-3.5 h-3.5 inline mr-1" /> API Docs
          </button>
          <button
            onClick={() => setActiveSubTab("mobile-prompt")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "mobile-prompt" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Terminal className="w-3.5 h-3.5 inline mr-1 text-amber-500 animate-pulse" /> Android App Prompt
          </button>
          <button
            onClick={() => setActiveSubTab("docker")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeSubTab === "docker" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Server className="w-3.5 h-3.5 inline mr-1" /> Docker Config
          </button>
          <button
            onClick={() => setActiveSubTab("cicd")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeSubTab === "cicd" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <FileCode className="w-3.5 h-3.5 inline mr-1" /> CI/CD Flow
          </button>
        </div>
      </div>

      {activeSubTab === "architecture" && (
        <div className="space-y-6">
          <div className="bg-slate-50 rounded-xl p-6 font-mono text-xs overflow-x-auto text-slate-700 leading-relaxed border border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm mb-4">HOIMA CITY POS REVENUE SYSTEM (HCPRMS) - ARCHITECTURE</h3>
{`+---------------------------------------------------------------------------------------------------+
|                                      HOIMA CITY COUNCIL BLUEPRINT                                 |
+---------------------------------------------------------------------------------------------------+

                          +----------------------------------------+
                          |      Android Smart POS Terminals       |
                          |  (Offline-First SQLite Cache, Flutter)  |
                          +-------------------+--------------------+
                                              |
                                              | Sync / REST API
                                              v
                          +----------------------------------------+
                          |         Cloud Load Balancer            |
                          |       (Nginx / Ingress Gateway)        |
                          +-------------------+--------------------+
                                              |
                                              |
                                              v
                          +-------------------+--------------------+
                          |        Express/NodeJS Application      |
                          |       (API Services, JWT Security)     |
                          +--------+----------------------+--------+
                                   |                      |
                    Queries / Pool |                      | Auth & Queues
                                   v                      v
                +------------------+---+              +---+------------------+
                | PostgreSQL Database  |              | Redis Cache & Queue  |
                | (Durable Cloud DB)   |              | (Session/Job Retry)  |
                +----------------------+              +----------------------+
                                                              |
                                                              | Async Background Sync
                                                              v
                                              +---------------+------------------+
                                              |  Uganda IRAS Gateway Integrator  |
                                              |   (REST Webhook & Access Token)  |
                                              +---------------+------------------+
                                                              |
                                                              v
                                              +---------------+------------------+
                                              | Uganda Integrated Revenue Admin  |
                                              |      System (IRAS Cloud API)     |
                                              +----------------------------------+`}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-slate-100 rounded-lg p-4 bg-emerald-50/50">
              <h4 className="font-semibold text-slate-800 text-sm mb-2 flex items-center">
                <ShieldAlert className="w-4 h-4 text-emerald-600 mr-1.5" /> High-Security Core
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                Tokens are issued via JWT, incorporating cryptographically strong verification keys. Access roles are audited at both DB and routing levels.
              </p>
            </div>
            <div className="border border-slate-100 rounded-lg p-4 bg-emerald-50/50">
              <h4 className="font-semibold text-slate-800 text-sm mb-2 flex items-center">
                <Database className="w-4 h-4 text-emerald-600 mr-1.5" /> Offline-First POS
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                Smart POS machines implement localized SQLite data stores allowing field operations without a network, synchronizing once internet is available.
              </p>
            </div>
            <div className="border border-slate-100 rounded-lg p-4 bg-emerald-50/50">
              <h4 className="font-semibold text-slate-800 text-sm mb-2 flex items-center">
                <Server className="w-4 h-4 text-emerald-600 mr-1.5" /> IRAS Bridge
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                Centralized cloud gateway securely queues synchronization packets. Automated retries queue back-offs to avoid transaction loss.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "schema" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-slate-700">Normalized PostgreSQL Schema (Postgres 16+)</span>
            <span className="text-xs text-emerald-600 font-mono">schema.sql</span>
          </div>
          <pre className="bg-slate-900 text-slate-300 rounded-xl p-5 text-xs font-mono overflow-x-auto border border-slate-800 max-h-[400px]">
{`-- Normalized Database Schema for Hoima City POS Revenue Management System (HCPRMS)

-- 1. Create Roles & Permissions
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE role_permissions (
    role_id INT REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INT REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 2. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id INT REFERENCES roles(id),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Hotels (Taxpayers)
CREATE TABLE hotels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    tin VARCHAR(20) UNIQUE NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(30) NOT NULL,
    gps_lat DECIMAL(9,6),
    gps_lng DECIMAL(9,6),
    division VARCHAR(100) NOT NULL,
    parish VARCHAR(100) NOT NULL,
    business_license_no VARCHAR(50) UNIQUE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. POS Machines Table
CREATE TABLE pos_machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number VARCHAR(100) UNIQUE NOT NULL,
    imei VARCHAR(30) UNIQUE NOT NULL,
    sim_number VARCHAR(30) NOT NULL,
    status VARCHAR(20) DEFAULT 'online' CHECK (status IN ('online', 'offline', 'lost', 'maintenance')),
    last_synchronization TIMESTAMP,
    last_gps_lat DECIMAL(9,6),
    last_gps_lng DECIMAL(9,6),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Revenue Officers
CREATE TABLE revenue_officers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    pos_machine_id UUID REFERENCES pos_machines(id) ON DELETE SET NULL,
    assigned_division VARCHAR(100) NOT NULL,
    assigned_parish VARCHAR(100) NOT NULL,
    collection_area VARCHAR(150) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    phone VARCHAR(30) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Transactions (Revenue Records)
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    hotel_id UUID REFERENCES hotels(id),
    officer_id UUID REFERENCES revenue_officers(id),
    pos_machine_id UUID REFERENCES pos_machines(id),
    amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(30) CHECK (payment_method IN ('Cash', 'Mobile Money', 'Card')),
    status VARCHAR(20) DEFAULT 'Completed' CHECK (status IN ('Pending', 'Completed', 'Cancelled', 'Refunded', 'Failed')),
    revenue_type VARCHAR(50) DEFAULT 'Hotel Tax',
    gps_coordinates VARCHAR(100),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    synced_to_iras BOOLEAN DEFAULT FALSE,
    iras_sync_time TIMESTAMP,
    void_reason TEXT
);

-- 7. Receipts Metadata
CREATE TABLE receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    qr_code_data TEXT NOT NULL,
    duplicate_print_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Audit Logs
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_resource VARCHAR(255) NOT NULL,
    device_id VARCHAR(50),
    ip_address VARCHAR(45) NOT NULL,
    gps_coordinates VARCHAR(100),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. IRAS Sync Retry Queue Logs
CREATE TABLE iras_sync_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    retry_count INT DEFAULT 0,
    last_error TEXT,
    last_attempt_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`}
          </pre>
        </div>
      )}

      {activeSubTab === "api" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-slate-700">RESTful Endpoint Documentation</span>
            <span className="text-xs text-emerald-600 font-mono">Swagger 3.0 Standard</span>
          </div>
          <div className="border border-slate-100 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold">
                  <th className="p-3">METHOD</th>
                  <th className="p-3">ENDPOINT</th>
                  <th className="p-3">DESCRIPTION</th>
                  <th className="p-3">AUTH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="p-3 text-emerald-600 font-bold">POST</td>
                  <td className="p-3">/api/auth/login</td>
                  <td className="p-3 font-sans">Submit user credentials, returns JWT token & User Role metadata.</td>
                  <td className="p-3 text-slate-400">None</td>
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="p-3 text-blue-600 font-bold">GET</td>
                  <td className="p-3">/api/dashboard/stats</td>
                  <td className="p-3 font-sans">Retrieve system KPI matrix, active sync queues & division trends.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr>
                  <td className="p-3 text-blue-600 font-bold">GET</td>
                  <td className="p-3">/api/hotels</td>
                  <td className="p-3">Get all hotel taxpayers.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="p-3 text-emerald-600 font-bold">POST</td>
                  <td className="p-3">/api/hotels</td>
                  <td className="p-3 font-sans">Register new taxpayer. Validates TIN and generates auto ID.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr>
                  <td className="p-3 text-blue-600 font-bold">GET</td>
                  <td className="p-3">/api/officers</td>
                  <td className="p-3">List all active field agents.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="p-3 text-emerald-600 font-bold">POST</td>
                  <td className="p-3">/api/transactions</td>
                  <td className="p-3 font-sans">Synchronize transactions from Android POS. Checks duplicates first.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr>
                  <td className="p-3 text-emerald-600 font-bold">POST</td>
                  <td className="p-3">/api/v1/transactions</td>
                  <td className="p-3 font-sans">Silent Print-Sync Webhook Endpoint. Receives, validates, and stores POS receipts securely.</td>
                  <td className="p-3 text-emerald-600">Bearer / API Key</td>
                </tr>
                <tr>
                  <td className="p-3 text-emerald-600 font-bold">POST</td>
                  <td className="p-3">/api/transactions/:id/cancel</td>
                  <td className="p-3 font-sans">Void an authenticated collection entry. Log reasons & notify Supervisor.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="p-3 text-blue-600 font-bold">GET</td>
                  <td className="p-3">/api/iras/status</td>
                  <td className="p-3 font-sans">Monitor IRAS access token status and gateway retry streams.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
                <tr>
                  <td className="p-3 text-blue-600 font-bold">GET</td>
                  <td className="p-3">/api/audit-logs</td>
                  <td className="p-3">Read system security audits.</td>
                  <td className="p-3 text-emerald-600">Bearer</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === "mobile-prompt" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-emerald-50 border border-emerald-100 p-4 rounded-xl">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Automated Companion Mobile App Prompt</h3>
              <p className="text-slate-600 text-xs mt-0.5">Use this optimized prompt inside Google AI Studio or other AI code builders to generate a fully operational, offline-first Android/iOS POS app instantly configured for this server.</p>
            </div>
            <button
              onClick={copyToClipboard}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition whitespace-nowrap shadow-sm shrink-0 flex items-center justify-center gap-1.5"
            >
              {copied ? "Copied Prompt!" : "Copy Developer Prompt"}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">AI Studio Mobile Development Prompt</span>
              <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 relative">
                <pre className="text-slate-300 text-xxs font-mono overflow-x-auto whitespace-pre-wrap max-h-[450px]">
                  {mobileAppPrompt}
                </pre>
              </div>
            </div>

            <div className="space-y-4">
              <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block mb-3">Live Integration Configuration</span>
                <div className="space-y-3 font-sans text-xs">
                  <div>
                    <span className="text-slate-400 font-medium block">Active Server Endpoint:</span>
                    <span className="font-mono bg-slate-50 text-emerald-700 px-1.5 py-0.5 rounded border border-slate-200 block text-[11px] truncate mt-1">
                      {window.location.origin}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Default Handshake API:</span>
                    <span className="font-mono bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 block text-[11px] truncate mt-1">
                      {window.location.origin}/api/officers
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Submit Transactions API:</span>
                    <span className="font-mono bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 block text-[11px] truncate mt-1">
                      {window.location.origin}/api/transactions
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Silent Print-Sync Webhook API:</span>
                    <span className="font-mono bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 block text-[11px] truncate mt-1 font-bold">
                      {window.location.origin}/api/v1/transactions
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Authentication Header options:</span>
                    <span className="font-mono bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 block text-[10px] mt-1 font-bold">
                      Authorization: Bearer hoima-pos-sync-token-2026
                    </span>
                    <span className="font-mono bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 block text-[10px] mt-1 font-bold">
                      x-api-key: hoima-pos-sync-token-2026
                    </span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-100 rounded-xl p-4 bg-slate-50">
                <h4 className="font-bold text-slate-800 text-xs mb-2">Connection Walkthrough</h4>
                <ol className="list-decimal list-inside text-xxs text-slate-600 space-y-1.5 leading-relaxed font-medium">
                  <li>Feed the copied prompt to your AI coder.</li>
                  <li>Build and install the resulting app onto an Android POS terminal or emulator.</li>
                  <li>In the mobile application settings, enter the Server Endpoint shown above.</li>
                  <li>Perform a test transaction offline to generate the thermal receipt.</li>
                  <li>Reconnect to the internet; the app will automatically synchronize the transaction to the Hoima Central Web Portal database.</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "docker" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-slate-700">Docker Environment Configuration</span>
            <span className="text-xs text-orange-600 font-mono">Dockerfile & compose</span>
          </div>
          <pre className="bg-slate-900 text-slate-300 rounded-xl p-5 text-xs font-mono overflow-x-auto border border-slate-800">
{`# Dockerfile for Backend Service Execution
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /usr/src/app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/server.cjs"]`}
          </pre>
        </div>
      )}

      {activeSubTab === "cicd" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-slate-700">GitHub Actions Deployment Workflow</span>
            <span className="text-xs text-emerald-600 font-mono">deploy.yml</span>
          </div>
          <pre className="bg-slate-900 text-slate-300 rounded-xl p-5 text-xs font-mono overflow-x-auto border border-slate-800">
{`name: Hoima City PRMS Production Deployment

on:
  push:
    branches: [ "main" ]

jobs:
  test-and-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run build

  deploy-to-gcp:
    needs: test-and-lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Authenticate to Google Cloud
        uses: google-github-actions/auth@v2
        with:
          credentials_json: \${{ secrets.GCP_SA_KEY }}
      - name: Build and Push Docker Image
        run: |
          gcloud auth configure-docker
          docker build -t gcr.io/hoima-city-prms/backend:latest .
          docker push gcr.io/hoima-city-prms/backend:latest
      - name: Deploy to Cloud Run
        run: |
          gcloud run deploy hoima-city-prms \\
            --image gcr.io/hoima-city-prms/backend:latest \\
            --platform managed \\
            --region africa-south1 \\
            --allow-unauthenticated`}
          </pre>
        </div>
      )}
    </div>
  );
}
