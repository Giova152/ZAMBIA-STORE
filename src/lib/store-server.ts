import fs from "fs";
import path from "path";
import { createSeedStoreData, DEFAULT_STORE_SETTINGS } from "@/lib/seed-data";
import { AuditLog, RuntimeStoreData } from "@/types/store";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "runtime-store.json");

function ensureStoreFile(): RuntimeStoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedStoreData();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as RuntimeStoreData;
    if (!parsed.settings) {
      parsed.settings = { ...DEFAULT_STORE_SETTINGS };
    }
    return parsed;
  } catch {
    return createSeedStoreData();
  }
}

export function readStore(): RuntimeStoreData {
  return ensureStoreFile();
}

export function writeStore(data: RuntimeStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[ZAMBIA STORE] Failed to persist demo store:", err);
  }
}

export function appendAuditLog(
  data: RuntimeStoreData,
  log: Omit<AuditLog, "id" | "createdAt">
): void {
  data.auditLogs.unshift({
    ...log,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
  if (data.auditLogs.length > 200) {
    data.auditLogs = data.auditLogs.slice(0, 200);
  }
}

export function generateOrderReference(existingCount: number): string {
  const year = new Date().getFullYear();
  const num = 1043 + existingCount;
  return `ZMB-${year}-${num}`;
}

export function generateTicketNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const num = String(20 + existingCount).padStart(3, "0");
  return `SAV-${year}-${num}`;
}
