const { spawn } = require("child_process");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

function hasNonAscii(value) {
  return /[^\u0000-\u007F]/.test(value);
}

function syncProject(from, to) {
  fs.mkdirSync(to, { recursive: true });
  const result = spawnSyncRobocopy(from, to);
  if (result >= 8) {
    throw new Error(`プロジェクトのコピーに失敗しました (robocopy ${result})`);
  }
}

function spawnSyncRobocopy(from, to) {
  try {
    execFileSync(
      "robocopy",
      [from, to, "/E", "/XD", "node_modules", ".next", "data", "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"],
      { stdio: "inherit" },
    );
    return 0;
  } catch (error) {
    return typeof error.status === "number" ? error.status : 16;
  }
}

const source = fs.realpathSync(process.cwd());
const runDir = hasNonAscii(source) ? path.join(process.env.USERPROFILE || "C:\\", "toritoristats-run") : source;

if (runDir !== source) {
  syncProject(source, runDir);
  const nextPkg = path.join(runDir, "node_modules", "next", "package.json");
  if (!fs.existsSync(nextPkg)) {
    execFileSync("npm", ["install"], { cwd: runDir, stdio: "inherit", shell: true });
  }
  console.log(`このフォルダ名では Next.js が起動できないため、${runDir} で開発サーバーを動かします。`);
}

process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, "--experimental-sqlite"].filter(Boolean).join(" ");
const nextBin = path.join(runDir, "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, "dev"], {
  cwd: runDir,
  env: process.env,
  stdio: "inherit",
});

child.on("exit", (code) => process.exit(code ?? 0));
