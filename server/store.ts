import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ServerCitizenAccount,
  ServerComplaintRecord,
  ServerOfficeAdminAccount
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'dpwh-infrawatch-store.json');

interface PersistedStorePayload {
  complaints: ServerComplaintRecord[];
  citizens: ServerCitizenAccount[];
  claimedOfficeAdmin: ServerOfficeAdminAccount | null;
}

class AppStore {
  complaints: ServerComplaintRecord[] = [];
  citizensById = new Map<string, ServerCitizenAccount>();
  claimedOfficeAdmin: ServerOfficeAdminAccount | null = null;

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
      if (!fs.existsSync(STORE_FILE)) return;

      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedStorePayload>;

      if (Array.isArray(parsed.complaints)) {
        this.complaints = parsed.complaints;
      }
      if (Array.isArray(parsed.citizens)) {
        this.citizensById = new Map(parsed.citizens.map((c) => [c.id, c]));
      }
      if (parsed.claimedOfficeAdmin && typeof parsed.claimedOfficeAdmin === 'object') {
        this.claimedOfficeAdmin = parsed.claimedOfficeAdmin;
      }
    } catch {
      // Start cleanly if store file does not yet exist or cannot be parsed
      this.complaints = [];
      this.citizensById = new Map();
      this.claimedOfficeAdmin = null;
    }
  }

  save(): void {
    try {
      if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const payload: PersistedStorePayload = {
        complaints: this.complaints,
        citizens: Array.from(this.citizensById.values()),
        claimedOfficeAdmin: this.claimedOfficeAdmin
      };
      const tmpPath = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload), { encoding: 'utf-8', mode: 0o600 });
      fs.renameSync(tmpPath, STORE_FILE);
    } catch {
      // Keep in-memory state operational if filesystem is read-only
    }
  }

  isOfficeEnvPasscodeSet(): boolean {
    return Boolean(
      process.env.DPWH_OFFICE_PASSCODE && process.env.DPWH_OFFICE_PASSCODE.trim().length > 0
    );
  }

  findCitizenByIdentifier(identifier: string): ServerCitizenAccount | undefined {
    const trimmed = identifier.trim().toLowerCase();
    const digits = identifier.replace(/[^\d+]/g, '');

    for (const account of this.citizensById.values()) {
      if (account.emailNormalized === trimmed) return account;
      if (
        digits.length >= 10 &&
        (account.phoneDigits === digits || account.phoneDigits.endsWith(digits.slice(-10)))
      ) {
        return account;
      }
    }
    return undefined;
  }
}

export const store = new AppStore();
