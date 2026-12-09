/**
 * Server-only Firestore access for API route handlers.
 *
 * The routes used to call the browser SDK (`@/lib/firebase`) from the server.
 * There it runs with no signed-in user, so it only worked while the deployed
 * Firestore rules allowed anyone to read and write every document. This module
 * offers the same small modular API (`doc`, `getDoc`, `setDoc`, ...) backed by
 * the Admin SDK, which is authorised by the service account and is not bound by
 * security rules. Every route already scopes reads and writes to the verified
 * `uid`, so the rules can now be locked down to owner-only access.
 *
 * Timestamps are returned in the browser SDK's JSON shape
 * (`{ type, seconds, nanoseconds }`, plus a non-enumerable `toDate()`), so API
 * responses look exactly as they did before.
 */
import { getAdminApp } from "@/lib/auth/server";
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type CollectionReference,
  type DocumentReference,
  type Firestore,
  type Query,
  type WhereFilterOp,
} from "firebase-admin/firestore";

function initDb(): Firestore | null {
  try {
    return getFirestore(getAdminApp());
  } catch (error) {
    console.error("Firebase Admin Firestore is not configured:", error);
    return null;
  }
}

export const db: Firestore | null = initDb();

/**
 * True for a client-supplied id that is safe to embed in a document id.
 * A "/" would turn `userProgress/{uid}_{id}` into a path into another
 * (sub)collection, so ids are limited to a conservative character set.
 */
export function isSafeIdSegment(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 200 &&
    /^[A-Za-z0-9_.:\-]+$/.test(value) &&
    value !== "." &&
    value !== ".."
  );
}

type WhereConstraint = { field: string; op: WhereFilterOp; value: unknown };

function toClientTimestamp(ts: Timestamp) {
  const value = {
    type: "firestore/timestamp/1.0",
    seconds: ts.seconds,
    nanoseconds: ts.nanoseconds,
  };
  Object.defineProperty(value, "toDate", {
    value: () => ts.toDate(),
    enumerable: false,
  });
  return value;
}

function normalize(value: unknown): unknown {
  if (value instanceof Timestamp) return toClientTimestamp(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object" && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, normalize(v)]),
    );
  }
  return value;
}

export function collection(
  database: Firestore,
  name: string,
): CollectionReference {
  return database.collection(name);
}

export function doc(
  databaseOrCollection: Firestore | CollectionReference,
  name?: string,
  id?: string,
): DocumentReference {
  if (name === undefined) {
    // doc(collectionRef) -> new document with an auto-generated id
    return (databaseOrCollection as CollectionReference).doc();
  }
  const database = databaseOrCollection as Firestore;
  return id === undefined ? database.doc(name) : database.collection(name).doc(id);
}

export function where(
  field: string,
  op: WhereFilterOp,
  value: unknown,
): WhereConstraint {
  return { field, op, value };
}

export function query(base: Query, ...constraints: WhereConstraint[]): Query {
  return constraints.reduce<Query>(
    (q, c) => q.where(c.field, c.op, c.value),
    base,
  );
}

export async function getDoc(ref: DocumentReference) {
  const snap = await ref.get();
  return {
    id: snap.id,
    exists: () => snap.exists,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: () => normalize(snap.data()) as any,
  };
}

export async function getDocs(q: Query) {
  const snap = await q.get();
  const docs = snap.docs.map((d) => ({
    id: d.id,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: () => normalize(d.data()) as any,
  }));
  return { docs, empty: snap.empty, size: snap.size };
}

export async function setDoc(
  ref: DocumentReference,
  data: Record<string, unknown>,
  options?: { merge?: boolean },
) {
  await (options ? ref.set(data, options) : ref.set(data));
}

/**
 * Creates a document only if it doesn't exist yet. Resolves to false when it
 * already exists, so two simultaneous "first" writes can't both win.
 */
export async function createDoc(
  ref: DocumentReference,
  data: Record<string, unknown>,
): Promise<boolean> {
  try {
    await ref.create(data);
    return true;
  } catch (error) {
    // 6 = ALREADY_EXISTS
    if ((error as { code?: unknown })?.code === 6) return false;
    throw error;
  }
}

export async function updateDoc(
  ref: DocumentReference,
  data: Record<string, unknown>,
) {
  await ref.update(data);
}

export async function addDoc(
  ref: CollectionReference,
  data: Record<string, unknown>,
) {
  return ref.add(data);
}

export function increment(n: number) {
  return FieldValue.increment(n);
}

export function arrayUnion(...elements: unknown[]) {
  return FieldValue.arrayUnion(...elements);
}

export function arrayRemove(...elements: unknown[]) {
  return FieldValue.arrayRemove(...elements);
}
