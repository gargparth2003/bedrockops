import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-z"], { encoding:"utf8" }).split("\0").filter(Boolean);
const excluded = new Set(["scripts/security-source.mjs", "tests/security/public-boundary.test.ts"]);
const patterns = [
  { name:"AWS access key", value:/AKIA[0-9A-Z]{16}/ },
  { name:"private key", value:/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name:"GitHub token", value:/gh[pousr]_[A-Za-z0-9]{36,}/ },
  { name:"Vercel token", value:/(?:VERCEL_TOKEN\s*=\s*)[^\s$<{]{12,}/i }
];
const findings = [];
for (const file of files) {
  if (excluded.has(file) || /\.(png|jpg|jpeg|gif|zip|lock)$/i.test(file)) continue;
  let source; try { source = readFileSync(file, "utf8"); } catch { continue; }
  for (const pattern of patterns) if (pattern.value.test(source)) findings.push(`${pattern.name}: ${file}`);
}
if (findings.length) { console.error(findings.join("\n")); process.exit(1); }
console.log(`Secret-pattern scan passed across ${files.length} tracked files.`);
