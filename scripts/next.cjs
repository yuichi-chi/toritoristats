const { spawn } = require("child_process");
const path = require("path");

process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, "--experimental-sqlite"].filter(Boolean).join(" ");

const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], {
  cwd: process.cwd(),
  env: process.env,
  stdio: "inherit",
});

child.on("exit", (code) => process.exit(code ?? 0));
