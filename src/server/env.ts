import { MESSAGES } from "../lib/messages";

export function getDatabaseUrl(): string {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error(MESSAGES.ENV_DATABASE_URL_MISSING);
  }
  return value;
}

export function getAuthSecret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error(MESSAGES.ENV_AUTH_SECRET_INVALID);
  }
  return value;
}
