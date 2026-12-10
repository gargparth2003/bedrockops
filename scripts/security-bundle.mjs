import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = [".next/static", ".next/server", ".next/standalone"];
const forbidden = [["@aws","-sdk"].join(""), ["AWS_","SECRET_ACCESS_KEY"].join(""), ["bedrock-runtime.","amazonaws.com"].join("")];
const findings = [];
function walk(path) { for (const name of readdirSync(path)) { const item = join(path, name); if (statSync(item).isDirectory()) walk(item); else if (/\.(js|json|html|txt)$/i.test(name)) { const text = readFileSync(item, "utf8"); for (const value of forbidden) if (text.includes(value)) findings.push(`${value}: ${item}`); } } }
for (const root of roots) walk(root);
if (findings.length) { console.error(findings.join("\n")); process.exit(1); }
console.log("Public production artifact contains no AWS SDK, credential variable, or Bedrock runtime host.");
