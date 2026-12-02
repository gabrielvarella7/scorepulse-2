import path from "path";
import { tmpdir } from "os";

/** Writable uploads dir — /tmp on hosted (cwd may be read-only). */
export function getUploadsDir(): string {
  const fromEnv = process.env.UPLOADS_DIR?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") {
    return path.join(tmpdir(), "scorepulse-uploads");
  }
  return path.join(process.cwd(), "uploads");
}
