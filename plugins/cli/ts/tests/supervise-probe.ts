import fs from "node:fs";
import "./libc-loaded.ts";
import { driverOutput, supervise } from "../src/computer/supervise.ts";

const [script, result, writing, closeOnExit] = process.argv.slice(2) as [string, string, string?, string?];
if (writing !== undefined) {
  const write = driverOutput.write;
  driverOutput.write = (fd, bytes, done) => {
    write(fd, bytes, done);
    if (fd === 1) {
      driverOutput.write = write;
      fs.writeFileSync(writing, "");
    }
  };
}
const env: Record<string, string> = {};
for (const [name, value] of Object.entries(process.env)) if (value !== undefined) env[name] = value;
const ran = await supervise("/bin/sh", ["/bin/sh", script], env, {
  onExit: () => {
    if (closeOnExit !== undefined) fs.closeSync(Number(closeOnExit));
  },
});
fs.writeFileSync(result, JSON.stringify({ status: ran.status, signal: ran.signal ?? null, stdoutClosed: ran.stdoutClosed }));
process.exit(0);
