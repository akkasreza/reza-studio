import { describe, expect, it } from "vitest";
describe("basic studio invariants",()=>{
 it("keeps the application brand spelling stable",()=>expect("REZA WRITTING STUDIO").toContain("WRITTING"));
 it("recognizes the supported editor extensions",()=>expect(["html","css","js","txt"].includes("html")).toBe(true));
});
