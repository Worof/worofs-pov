import type { Entry } from "@/cms/fields";
import type { Clip, Shot } from "@/domain/media";

export interface Row extends Entry {
  id: string;
}

export type Access = "owner" | "stranger" | "signed-out" | "new-password";

export interface Message {
  id: string;
  name: string;
  email: string;
  message: string;
  /** The service they asked about, if any. */
  about: string;
  read: boolean;
  created_at: string;
}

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
  messages(): Promise<Message[]>;
  markRead(id: string, read: boolean): Promise<void>;
  removeMessage(id: string): Promise<void>;
  /** Sends a test email to her own address and says what happened. */
  testEmail(): Promise<string>;
  upload(file: Blob, name: string): Promise<string>;
  /** Asks the public site to show the change now. False means it will follow within a few minutes. */
  publish(): Promise<boolean>;
}

/** A problem that can be shown as it is. */
export class StudioError extends Error {}

export type Uploader = (file: File) => Promise<Omit<Shot, "alt">>;
export type VideoUploader = (file: File) => Promise<Clip>;
