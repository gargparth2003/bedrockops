import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const roots = ["app","components","lib","data"];
const files = roots.flatMap(root => fs.readdirSync(root, { recursive:true }).filter(item => /\.(ts|tsx|js|mjs)$/.test(String(item))).map(item => path.join(root, String(item))));
const source = files.map(file => fs.readFileSync(file, "utf8")).join("\n");

describe("public build boundary", () => {
  it("contains no AWS SDK import", () => expect(source).not.toMatch(/@aws-sdk/));
  it("contains no credential environment reads", () => expect(source).not.toMatch(/AWS_(ACCESS_KEY|SECRET_ACCESS_KEY|SESSION_TOKEN)/));
  it("contains no Bedrock runtime endpoint", () => expect(source).not.toMatch(/bedrock-runtime\.[a-z0-9-]+\.amazonaws\.com/));
  it("contains no live inference or administration route", () => expect(source).not.toMatch(/app\/(api\/)?(invoke|inference|admin|credentials)/));
  it("does not use unsafe HTML injection", () => expect(source).not.toContain("dangerouslySetInnerHTML"));
  it("does not expose arbitrary URL fetch, shell or generated-code execution", () => { expect(source).not.toMatch(/child_process|exec\(|spawn\(|eval\(|new Function|fetch\(\s*(?:user|url|input)/); });
  it("bounds every textarea", () => { const textareas = source.match(/<textarea[^>]*>/g) ?? []; expect(textareas.length).toBeGreaterThan(0); textareas.forEach(field => expect(field).toContain("maxLength")); });
  it("uses versioned and bounded browser persistence", () => { expect(source).toContain("bedrockops-v3-scenarios"); expect(source).toContain("slice(0, 100_000)"); });
});
