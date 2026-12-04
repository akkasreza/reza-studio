import { openDB, type DBSchema } from "idb";
import type { StudioProject } from "./types";
interface RezaDB extends DBSchema { projects: { key: string; value: StudioProject; indexes: { "by-updated": number } }; }
const DB_NAME = "reza-writing-studio";
export async function getDB() {
  return openDB<RezaDB>(DB_NAME, 1, { upgrade(db) {
    const store = db.createObjectStore("projects", { keyPath: "id" });
    store.createIndex("by-updated", "updatedAt");
  }});
}
export async function listProjects() { return (await getDB()).getAll("projects"); }
export async function saveProject(project: StudioProject) { return (await getDB()).put("projects", {...project, updatedAt: Date.now()}); }
export async function removeProject(id: string) { return (await getDB()).delete("projects", id); }
