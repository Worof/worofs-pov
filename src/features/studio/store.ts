import type { Entry } from "@/cms/fields";
import type { Clip, Shot } from "@/domain/media";
import type { AutomationStore } from "./automation/automation-store";
import type { NewsletterStore } from "./newsletter/newsletter-store";

export interface Row extends Entry {
  id: string;
}

export type Access = "owner" | "stranger" | "signed-out" | "new-password";

/** All the studio needs from a backend. Screens know this, not Supabase. */
export interface StudioStore {
  access(): Promise<Access>;
  onAccessChange(callback: () => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  sendReset(email: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  list(): Promise<Row[]>;
  /** Fills an empty database with the content the site already has. */
  fill(entries: readonly Entry[]): Promise<Row[]>;
  save(entry: Entry & { id?: string }): Promise<Row>;
  move(rows: readonly { id: string; position: number }[]): Promise<void>;
  remove(id: string): Promise<void>;
  upload(file: Blob, name: string): Promise<string>;
  readonly newsletter: NewsletterStore;
  readonly automation: AutomationStore;
  /** Asks the public site to show the change now. False means it will follow within a few minutes. */
  publish(): Promise<boolean>;
}

/** A problem that can be shown as it is. */
export class StudioError extends Error {}

export type Uploader = (file: File) => Promise<Omit<Shot, "alt">>;
export type VideoUploader = (file: File) => Promise<Clip>;
