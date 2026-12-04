import JSZip from "jszip";
import type { StudioProject, StudioFile } from "@/lib/types";
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPTED = new Set(["html","htm","css","js","mjs","txt","json","zip"]);
export function validateBrowserFile(file: File) {
  if (file.size > MAX_FILE_BYTES) throw new Error("ফাইলের আকার ২০ MB-এর বেশি।");
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ACCEPTED.has(ext)) throw new Error(`অসমর্থিত ফাইল: .${ext}`);
  return ext;
}
export async function importSourceFile(file: File): Promise<StudioFile[]> {
  const ext = validateBrowserFile(file);
  if (ext === "zip") {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter(x => !x.dir);
    if (entries.length > 100) throw new Error("ZIP-এ ১০০টির বেশি ফাইল রয়েছে।");
    const out: StudioFile[] = [];
    let totalChars = 0;
    for (const entry of entries) {
      const name = entry.name.split("/").pop() || entry.name;
      const suffix = name.split(".").pop()?.toLowerCase();
      if (!["html","htm","css","js","mjs","txt"].includes(suffix || "")) continue;
      const content = await entry.async("string");
      totalChars += content.length;
      if (totalChars > 50 * 1024 * 1024) throw new Error("ZIP-এর আনকমপ্রেসড কনটেন্ট ৫০ MB-এর বেশি।");
      out.push({id:crypto.randomUUID(),name,type:suffix==="css"?"css":["js","mjs"].includes(suffix||"")?"js":suffix==="txt"?"txt":"html",content});
    }
    if (!out.length) throw new Error("ZIP-এ সমর্থিত HTML/CSS/JS/TXT ফাইল পাওয়া যায়নি।");
    return out;
  }
  if (ext === "json") throw new Error("JSON project bundle ড্যাশবোর্ডের Project Import ব্যবহার করে খুলুন।");
  const content=await file.text();
  return [{id:crypto.randomUUID(),name:file.name,type:ext==="css"?"css":["js","mjs"].includes(ext)?"js":ext==="txt"?"txt":"html",content}];
}
export async function exportProjectZip(project:StudioProject) {
  const zip=new JSZip(); for(const file of project.files) zip.file(file.name,file.content);
  zip.file("reza-project.json",JSON.stringify(project,null,2));
  return zip.generateAsync({type:"blob",compression:"DEFLATE"});
}
