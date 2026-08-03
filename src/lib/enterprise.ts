import { Request, Response, NextFunction, Router } from "express";
import fs from "fs";
import path from "path";
import os from "os";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// ==========================================
// 1. ENTERPRISE ENVIRONMENT MANAGEMENT
// ==========================================
export type AppEnv = "development" | "testing" | "staging" | "production";

export interface EnvValidationResult {
  variable: string;
  status: "OK" | "WARNING" | "CRITICAL";
  value: string;
  description: string;
}

const REQUIRED_VARS = ["JWT_SECRET"];
const OPTIONAL_VARS = [
  "NODE_ENV",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_ANON_KEY",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASSWORD",
  "META_WHATSAPP_TOKEN",
  "META_PHONE_ID",
  "GEMINI_API_KEY"
];

export function getAppEnvironment(): AppEnv {
  const env = (process.env.NODE_ENV || process.env.APP_ENV || "development").toLowerCase();
  if (env.startsWith("prod")) return "production";
  if (env.startsWith("stag")) return "staging";
  if (env.startsWith("test")) return "testing";
  return "development";
}

export function maskSecret(name: string, value: string | undefined): string {
  if (!value) return "NOT_SET";
  if (name.includes("SECRET") || name.includes("KEY") || name.includes("PASSWORD") || name.includes("TOKEN")) {
    if (value.length <= 8) return "********";
    return `${value.slice(0, 4)}...${value.slice(-4)} (MASKED)`;
  }
  return value;
}

export function validateEnvironment(): EnvValidationResult[] {
  const results: EnvValidationResult[] = [];

  // Required Vars Check
  REQUIRED_VARS.forEach((v) => {
    const val = process.env[v];
    if (!val) {
      results.push({
        variable: v,
        status: "CRITICAL",
        value: "MISSING",
        description: "Required for core security handshakes. System will fall back to default, which is non-secure for production!"
      });
    } else {
      results.push({
        variable: v,
        status: "OK",
        value: maskSecret(v, val),
        description: "Configured and loaded successfully."
      });
    }
  });

  // Optional Vars Check
  OPTIONAL_VARS.forEach((v) => {
    const val = process.env[v];
    if (!val) {
      results.push({
        variable: v,
        status: "WARNING",
        value: "NOT_SET",
        description: `Optional cloud feature variable. Disables associated feature module when undefined.`
      });
    } else {
      results.push({
        variable: v,
        status: "OK",
        value: maskSecret(v, val),
        description: "Configured and ready."
      });
    }
  });

  return results;
}

// ==========================================
// 2. CENTRALIZED LOGGING SERVICE
// ==========================================
export interface TelemetryLog {
  id: string;
  timestamp: string;
  category: "SYSTEM" | "HTTP" | "AUTH" | "FINANCE" | "INVENTORY" | "CRM" | "PROCUREMENT" | "PROJECT" | "SECURITY" | "AUTOMATION" | "ERROR";
  level: "INFO" | "WARN" | "ERROR";
  message: string;
  details?: string;
  ip?: string;
  user?: string;
  latency?: number;
}

const LOG_FILE = path.join(process.cwd(), "uploads", "centralized_logs.json");

// In-memory ring buffer fallback
let memoryLogBuffer: TelemetryLog[] = [];
const MAX_BUFFER_SIZE = 1000;

export function addTelemetryLog(
  category: TelemetryLog["category"],
  level: TelemetryLog["level"],
  message: string,
  details?: string,
  ip?: string,
  user?: string,
  latency?: number
) {
  const log: TelemetryLog = {
    id: `telemetry-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    category,
    level,
    message,
    details,
    ip: ip || "127.0.0.1",
    user: user || "System",
    latency
  };

  // Add to memory ring buffer
  memoryLogBuffer.unshift(log);
  if (memoryLogBuffer.length > MAX_BUFFER_SIZE) {
    memoryLogBuffer.pop();
  }

  // Persistent File Sync
  try {
    const dir = path.dirname(LOG_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    let currentLogs: TelemetryLog[] = [];
    if (fs.existsSync(LOG_FILE)) {
      const content = fs.readFileSync(LOG_FILE, "utf-8");
      currentLogs = JSON.parse(content);
    }
    currentLogs.unshift(log);
    // Slice file logs to keep last 2000 items to prevent file bloat
    if (currentLogs.length > 2000) {
      currentLogs = currentLogs.slice(0, 2000);
    }
    fs.writeFileSync(LOG_FILE, JSON.stringify(currentLogs, null, 2), "utf-8");
  } catch (err) {
    console.error("Centralized log write failure:", err);
  }
}

export function getTelemetryLogs(): TelemetryLog[] {
  try {
    if (fs.existsSync(LOG_FILE)) {
      const content = fs.readFileSync(LOG_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (e) {
    console.error("Failed to read telemetry logs:", e);
  }
  return memoryLogBuffer;
}

export function clearTelemetryLogs() {
  memoryLogBuffer = [];
  try {
    if (fs.existsSync(LOG_FILE)) {
      fs.writeFileSync(LOG_FILE, "[]", "utf-8");
    }
  } catch (e) {
    console.error("Failed to truncate logs:", e);
  }
}

// Request logging middleware
export function requestTelemetryMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const ip = (req.headers["x-forwarded-for"] as string) || req.ip || "127.0.0.1";
  
  // Track latency and write telemetry log on finish
  res.on("finish", () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const url = req.originalUrl;
    
    // Categorize by route patterns
    let category: TelemetryLog["category"] = "HTTP";
    if (url.includes("/api/auth") || url.includes("/login")) {
      category = "AUTH";
    } else if (url.includes("/api/finance") || url.includes("/ledger")) {
      category = "FINANCE";
    } else if (url.includes("/api/inventory") || url.includes("/stock")) {
      category = "INVENTORY";
    } else if (url.includes("/api/leads") || url.includes("/crm")) {
      category = "CRM";
    } else if (url.includes("/api/procurement")) {
      category = "PROCUREMENT";
    } else if (url.includes("/api/projects")) {
      category = "PROJECT";
    } else if (url.includes("/api/communication") || url.includes("/workflow")) {
      category = "AUTOMATION";
    }

    const level: TelemetryLog["level"] = statusCode >= 400 ? (statusCode >= 500 ? "ERROR" : "WARN") : "INFO";
    const user = (req as any).user?.username || "Guest";

    // Track slow endpoints
    const slowThreshold = 800; // ms
    let msg = `${req.method} ${url} -> Status ${statusCode}`;
    if (duration >= slowThreshold) {
      msg += ` [SLOW ENDPOINT DETECTED]`;
    }

    // Add HTTP telemetry entry
    addTelemetryLog(
      statusCode >= 400 ? "ERROR" : category,
      level,
      msg,
      `Agent: ${req.headers["user-agent"] || "unknown"}`,
      ip,
      user,
      duration
    );
  });

  next();
}

// ==========================================
// 3. SECURITY HARDENING MIDDLEWARE
// ==========================================
export function securityHardeningMiddleware(req: Request, res: Response, next: NextFunction) {
  // CORS policies
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, CSRF-Token");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  // Security headers (Helmet-grade CSP & Clickjacking protections)
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  res.setHeader("Content-Security-Policy", "default-src 'self' 'unsafe-inline' 'unsafe-eval' https: http: data:; img-src 'self' https: http: data: blob: referrer; connect-src 'self' https: http: ws: wss:; font-src 'self' https: http: data:; frame-ancestors 'self' https://ai.studio https://*.google.com https://*.run.app;");
  
  // HSTS (Strict-Transport-Security) for production cloud load balancers
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  next();
}

// ==========================================
// 4. BACKUP & RECOVERY ENGINE
// ==========================================
export interface BackupRecord {
  id: string;
  filename: string;
  timestamp: string;
  size: number; // in bytes
  type: "MANUAL" | "AUTO";
  hash: string;
  status: "VERIFIED" | "CORRUPTED";
}

const BACKUP_DIR = path.join(process.cwd(), "uploads", "backups");
const CORE_DB_FILE = path.join(process.cwd(), "data.json");

export function createDatabaseBackup(type: "MANUAL" | "AUTO" = "MANUAL"): BackupRecord {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  if (!fs.existsSync(CORE_DB_FILE)) {
    throw new Error("Core database file data.json is missing or inaccessible.");
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `backup-${timestamp}-${type.toLowerCase()}.json`;
  const destinationPath = path.join(BACKUP_DIR, filename);

  // Copy database file
  fs.copyFileSync(CORE_DB_FILE, destinationPath);

  // Read backup stats
  const stats = fs.statSync(destinationPath);
  const data = fs.readFileSync(destinationPath, "utf-8");

  // Generate unique integrity sha256 checksum hash
  const hash = crypto.createHash("sha256").update(data).digest("hex");

  // Integrity Validation Check
  let status: BackupRecord["status"] = "CORRUPTED";
  try {
    const parsed = JSON.parse(data);
    if (parsed && typeof parsed === "object") {
      status = "VERIFIED";
    }
  } catch (e) {
    status = "CORRUPTED";
  }

  const record: BackupRecord = {
    id: `backup-${Date.now()}`,
    filename,
    timestamp: new Date().toISOString(),
    size: stats.size,
    type,
    hash,
    status
  };

  // Add backup activity to telemetry logs
  addTelemetryLog(
    "SYSTEM",
    status === "VERIFIED" ? "INFO" : "ERROR",
    `Database backup completed: ${filename} (${status})`,
    `File size: ${stats.size} bytes`
  );

  return record;
}

export function listDatabaseBackups(): BackupRecord[] {
  if (!fs.existsSync(BACKUP_DIR)) {
    return [];
  }

  const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith("backup-") && f.endsWith(".json"));
  
  return files.map((filename) => {
    const filePath = path.join(BACKUP_DIR, filename);
    const stats = fs.statSync(filePath);
    let hash = "";
    let status: BackupRecord["status"] = "CORRUPTED";
    try {
      const data = fs.readFileSync(filePath, "utf-8");
      hash = crypto.createHash("sha256").update(data).digest("hex");
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === "object") {
        status = "VERIFIED";
      }
    } catch (e) {
      status = "CORRUPTED";
    }

    const matchType = filename.includes("-auto") ? "AUTO" : "MANUAL";

    return {
      id: `backup-${stats.mtimeMs}`,
      filename,
      timestamp: stats.mtime.toISOString(),
      size: stats.size,
      type: matchType as any,
      hash,
      status
    };
  }).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function restoreDatabaseBackup(filename: string): { success: boolean; message: string } {
  const filePath = path.join(BACKUP_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return { success: false, message: `Backup file '${filename}' does not exist.` };
  }

  try {
    // Validate integrity of restore candidate first
    const content = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(content);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Target file is not a valid JSON database structure.");
    }

    // DISASTER ROLLBACK GUARD: Back up current data.json first before overwriting
    if (fs.existsSync(CORE_DB_FILE)) {
      const recoveryFilename = `rollback-pre-restore-${Date.now()}.json`;
      fs.copyFileSync(CORE_DB_FILE, path.join(BACKUP_DIR, recoveryFilename));
      addTelemetryLog(
        "SYSTEM",
        "INFO",
        "Disaster Recovery Rollback snapshot preserved",
        `Created rollback asset: ${recoveryFilename}`
      );
    }

    // Perform Overwrite Restore
    fs.writeFileSync(CORE_DB_FILE, JSON.stringify(parsed, null, 2), "utf-8");

    addTelemetryLog(
      "SYSTEM",
      "INFO",
      `Enterprise Database Restored Successfully`,
      `Restored state from backup archive: ${filename}`
    );

    return { success: true, message: `Database successfully restored to backup version: ${filename}` };
  } catch (err: any) {
    addTelemetryLog(
      "SYSTEM",
      "ERROR",
      `Database Restore Operation Aborted`,
      `Reason: ${err.message}`
    );
    return { success: false, message: `Restore aborted: ${err.message}` };
  }
}

export function deleteBackupFile(filename: string) {
  const filePath = path.join(BACKUP_DIR, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    addTelemetryLog("SYSTEM", "INFO", `Deleted backup snapshot archive file: ${filename}`);
  }
}

// ==========================================
// 5. PRODUCTION STATIC & API CACHING
// ==========================================
interface CacheItem {
  data: any;
  expiresAt: number;
}
const apiCacheStore = new Map<string, CacheItem>();

export function apiCacheMiddleware(seconds = 30) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== "GET" || getAppEnvironment() === "development") {
      return next();
    }

    const key = req.originalUrl;
    const cached = apiCacheStore.get(key);
    
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("X-Cache", "HIT");
      res.setHeader("Cache-Control", `public, max-age=${seconds}`);
      return res.json(cached.data);
    }

    // Overwrite send to capture response
    const originalJson = res.json.bind(res);
    res.json = (body: any) => {
      if (res.statusCode === 200) {
        apiCacheStore.set(key, {
          data: body,
          expiresAt: Date.now() + (seconds * 1000)
        });
      }
      res.setHeader("X-Cache", "MISS");
      return originalJson(body);
    };

    next();
  };
}

export function clearApiCache() {
  apiCacheStore.clear();
}

// ==========================================
// 6. REST API DOCUMENTER META DEFINITION
// ==========================================
export interface ApiEndpointDoc {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  path: string;
  description: string;
  category: "Auth" | "CRM" | "Finance" | "Inventory" | "Projects" | "HRMS" | "Automation" | "DevOps";
  authRequired: boolean;
  requestBodySample?: string;
  responseSample: string;
}

export const API_DOCS: ApiEndpointDoc[] = [
  {
    method: "POST",
    path: "/api/auth/login",
    description: "Authenticates employee operators or owners, issuing a JWT cookie and token package.",
    category: "Auth",
    authRequired: false,
    requestBodySample: '{\n  "username": "owner",\n  "password": "password123"\n}',
    responseSample: '{\n  "token": "eyJhbGciOi...",\n  "user": { "username": "owner", "role": "Owner" }\n}'
  },
  {
    method: "GET",
    path: "/api/leads",
    description: "Retrieves the complete CRM sizing inquiries list with filtering options.",
    category: "CRM",
    authRequired: true,
    responseSample: '[\n  {\n    "id": "lead-1",\n    "name": "Arshad Iqbal",\n    "monthlyBill": 45000,\n    "status": "New"\n  }\n]'
  },
  {
    method: "POST",
    path: "/api/leads",
    description: "Submits a new customer sizing inquiry lead record from portal or internal desk.",
    category: "CRM",
    authRequired: true,
    requestBodySample: '{\n  "name": "Kamil Khan",\n  "email": "kamil@test.pk",\n  "phone": "03001234567",\n  "monthlyBill": 32000,\n  "packageId": "5kw"\n}',
    responseSample: '{\n  "id": "lead-2",\n  "name": "Kamil Khan",\n  "status": "New",\n  "created_at": "2026-07-20..."\n}'
  },
  {
    method: "GET",
    path: "/api/finance/ledgers",
    description: "Fetches complete business accounting double-entry general ledgers.",
    category: "Finance",
    authRequired: true,
    responseSample: '[\n  {\n    "id": "txn-1",\n    "type": "credit",\n    "category": "Customer Payment",\n    "amount": 450000,\n    "reference": "INV-2026-001"\n  }\n]'
  },
  {
    method: "GET",
    path: "/api/inventory/products",
    description: "Retrieves complete catalog of solar panels, inverters, batteries, structures.",
    category: "Inventory",
    authRequired: true,
    responseSample: '[\n  {\n    "id": "prod-1",\n    "name": "Longi Hi-MO 6 580W",\n    "category": "Solar Panels",\n    "stock": 140,\n    "status": "In Stock"\n  }\n]'
  },
  {
    method: "GET",
    path: "/api/enterprise/health",
    description: "Full production-grade system health diagnostics report including SMTP, Storage, DB, WhatsApp state, CPU, Memory.",
    category: "DevOps",
    authRequired: false,
    responseSample: '{\n  "status": "healthy",\n  "uptime": 248.5,\n  "memory": {\n    "freePercentage": 42\n  },\n  "diagnostics": {\n    "database": "healthy",\n    "smtp": "healthy"\n  }\n}'
  }
];

// ==========================================
// 7. DEVOPS & INFRASTRUCTURE CONTROLLER ROUTER
// ==========================================
export function createEnterpriseDevOpsRouter(): Router {
  const router = Router();

  // Authentication validation helper for router
  const adminGuard = (req: Request, res: Response, next: NextFunction) => {
    // Standard auth decryption
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    
    if (!token) {
      return res.status(401).json({ error: "Access Denied. Enterprise Telemetry Token Missing." });
    }

    try {
      const JWT_SECRET = process.env.JWT_SECRET || "bsecure_enterprise_jwt_super_secret_signing_key_2026";
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      if (decoded && (decoded.role === "Owner" || decoded.role === "Admin" || decoded.role === "Manager")) {
        (req as any).user = decoded;
        return next();
      }
      return res.status(403).json({ error: "Privileged Admin role required for DevOps diagnostics." });
    } catch (e) {
      return res.status(403).json({ error: "Invalid cryptographic validation token." });
    }
  };

  // Environment validator diagnostic
  router.get("/diagnostics/env", adminGuard, (req, res) => {
    res.json({
      environment: getAppEnvironment(),
      platform: process.platform,
      nodeVersion: process.version,
      variables: validateEnvironment()
    });
  });

  // Latencies & active tracking
  router.get("/diagnostics/metrics", adminGuard, (req, res) => {
    const logs = getTelemetryLogs().filter(l => l.category === "HTTP");
    const totalRequests = logs.length;
    const avgLatency = totalRequests > 0 
      ? Math.round(logs.reduce((acc, log) => acc + (log.latency || 0), 0) / totalRequests)
      : 0;
    
    const slowEndpoints = logs
      .filter(l => (l.latency || 0) > 800)
      .slice(0, 10)
      .map(l => ({
        url: l.message.split(" -> ")[0],
        latency: l.latency,
        timestamp: l.timestamp
      }));

    res.json({
      activeUptime: process.uptime(),
      totalRequestsTracked: totalRequests,
      avgLatencyMs: avgLatency,
      slowEndpoints,
      systemMemory: {
        total: Math.round(os.totalmem() / (1024 * 1024)),
        free: Math.round(os.freemem() / (1024 * 1024)),
        usedByApp: Math.round(process.memoryUsage().heapUsed / (1024 * 1024))
      },
      cpuLoad: os.loadavg(),
      cpuCores: os.cpus().length,
      platform: os.platform(),
      arch: os.arch()
    });
  });

  // Telemetry Audit log browser
  router.get("/diagnostics/logs", adminGuard, (req, res) => {
    res.json(getTelemetryLogs());
  });

  router.delete("/diagnostics/logs/clear", adminGuard, (req, res) => {
    clearTelemetryLogs();
    res.json({ message: "Centralized telemetry audit trail truncated successfully." });
  });

  // Backup manager actions
  router.get("/backups", adminGuard, (req, res) => {
    res.json(listDatabaseBackups());
  });

  router.post("/backups/create", adminGuard, (req, res) => {
    try {
      const type = req.body.type === "AUTO" ? "AUTO" : "MANUAL";
      const record = createDatabaseBackup(type);
      res.json({ message: "Database snapshot backup completed successfully", record });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  router.post("/backups/restore", adminGuard, (req, res) => {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ error: "Filename parameter is required." });
    }
    const result = restoreDatabaseBackup(filename);
    if (result.success) {
      res.json({ message: result.message });
    } else {
      res.status(500).json({ error: result.message });
    }
  });

  router.delete("/backups/:filename", adminGuard, (req, res) => {
    const { filename } = req.params;
    try {
      deleteBackupFile(filename);
      res.json({ message: `Backup file ${filename} removed.` });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST API Documentation endpoint
  router.get("/docs", adminGuard, (req, res) => {
    res.json(API_DOCS);
  });

  return router;
}

export function registerPublicHealthEndpoints(app: any) {
  const CORE_DB_FILE = path.join(process.cwd(), "data.json");

  // Liveness probe (cheap)
  app.get("/api/live", (req: Request, res: Response) => {
    res.json({
      status: "live",
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  // Readiness probe (medium weight)
  app.get("/api/ready", (req: Request, res: Response) => {
    try {
      if (!fs.existsSync(CORE_DB_FILE)) {
        return res.status(503).json({ status: "not_ready", database: "missing" });
      }
      // Simple read check
      const raw = fs.readFileSync(CORE_DB_FILE, "utf-8");
      JSON.parse(raw);
      res.json({
        status: "ready",
        timestamp: new Date().toISOString()
      });
    } catch (e: any) {
      res.status(503).json({
        status: "not_ready",
        error: e.message
      });
    }
  });

  // Deep health check (comprehensive)
  app.get("/api/health", (req: Request, res: Response) => {
    const healthStatus: any = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      system: {
        platform: process.platform,
        arch: process.arch,
        memory: {
          totalMb: Math.round(os.totalmem() / (1024 * 1024)),
          freeMb: Math.round(os.freemem() / (1024 * 1024)),
          freePercentage: Math.round((os.freemem() / os.totalmem()) * 100),
          processHeapUsedMb: Math.round(process.memoryUsage().heapUsed / (1024 * 1024))
        },
        cpu: {
          cores: os.cpus().length,
          loadAvg: os.loadavg()
        }
      },
      diagnostics: {}
    };

    let isHealthy = true;

    // 1. Database Check
    try {
      if (!fs.existsSync(CORE_DB_FILE)) {
        throw new Error("data.json not found");
      }
      const raw = fs.readFileSync(CORE_DB_FILE, "utf-8");
      const db = JSON.parse(raw);
      healthStatus.diagnostics.database = {
        status: "healthy",
        recordsCount: {
          leads: db.leads?.length || 0,
          users: db.users?.length || 0,
          products: db.products?.length || 0,
          ledgers: db.finance_ledgers?.length || 0,
          projects: db.projects?.length || 0
        }
      };
    } catch (e: any) {
      isHealthy = false;
      healthStatus.diagnostics.database = { status: "unhealthy", error: e.message };
    }

    // 2. Storage Check
    try {
      const tempFile = path.join(process.cwd(), "uploads", `.healthcheck-${Date.now()}.tmp`);
      fs.writeFileSync(tempFile, "healthcheck", "utf-8");
      fs.unlinkSync(tempFile);
      healthStatus.diagnostics.storage = { status: "healthy", writable: true };
    } catch (e: any) {
      isHealthy = false;
      healthStatus.diagnostics.storage = { status: "unhealthy", error: e.message };
    }

    // 3. SMTP configuration check
    const smtpHost = process.env.SMTP_HOST;
    healthStatus.diagnostics.smtp = {
      status: smtpHost ? "configured" : "unconfigured",
      host: smtpHost || "Not Set"
    };

    // 4. WhatsApp configuration check
    const whatsappToken = process.env.META_WHATSAPP_TOKEN;
    healthStatus.diagnostics.whatsapp = {
      status: whatsappToken ? "configured" : "unconfigured"
    };

    // 5. Queue backlog check
    try {
      const raw = fs.readFileSync(CORE_DB_FILE, "utf-8");
      const db = JSON.parse(raw);
      const queueCount = db.queue?.filter((q: any) => q.status === "pending").length || 0;
      const failedQueueCount = db.queue?.filter((q: any) => q.status === "failed").length || 0;
      healthStatus.diagnostics.queue = {
        status: "healthy",
        pendingBacklog: queueCount,
        failedCount: failedQueueCount
      };
    } catch (e) {
      healthStatus.diagnostics.queue = { status: "unknown", error: "DB unreadable" };
    }

    // 6. Scheduler check
    try {
      const raw = fs.readFileSync(CORE_DB_FILE, "utf-8");
      const db = JSON.parse(raw);
      const activeSchedulers = db.scheduler?.filter((s: any) => s.active).length || 0;
      healthStatus.diagnostics.scheduler = {
        status: "healthy",
        activeJobsCount: activeSchedulers
      };
    } catch (e) {
      healthStatus.diagnostics.scheduler = { status: "unknown" };
    }

    if (!isHealthy) {
      healthStatus.status = "unhealthy";
      return res.status(503).json(healthStatus);
    }

    res.json(healthStatus);
  });
}
