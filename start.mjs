import { spawn } from "node:child_process";
const render = process.env.RENDER === "true";
if (render && !process.env.DATABASE_URL) {
  console.error(
    "Set DATABASE_URL in Render before starting Penny Cloud. Local files on Render may be lost.",
  );
  process.exit(1);
}
const child = spawn(
  process.execPath,
  render
    ? ["server.mjs"]
    : ["node_modules/expo/bin/cli", "start", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
for (const event of ["SIGTERM", "SIGINT"])
  process.on(event, () => child.kill(event));
child.on("exit", (code) => (process.exitCode = code ?? 1));
