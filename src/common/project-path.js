import { homedir, platform } from 'os';
import { mkdirSync } from 'fs';
import path from 'path';

// Turn the project path of a `create` command into an absolute path on THIS machine.
// `~` means this workhorse's home directory. The result must be absolute, because it
// is stored and later compared with the cwd that Claude Code writes in its transcript.
// Returns null when no path was given. Throws on a path that is not usable here.
export function resolveProjectPath(input, { os = platform(), home = homedir() } = {}) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  const p = os === 'win32' ? path.win32 : path.posix;
  const inHome = /^~(?=$|[\\/])/.test(raw);
  const full = inHome ? p.join(home, raw.slice(1)) : raw;
  // On Windows, isAbsolute('/root/x') is true. Such a path is usually `~` that a shell
  // on the controller expanded, so require a drive letter or a UNC share.
  const ok = os === 'win32' ? /^([a-z]:[\\/]|\\\\[^\\/]+[\\/][^\\/]+)/i.test(full) : p.isAbsolute(full);
  if (!ok) throw new Error(`Project path must be absolute on this machine or start with ~: ${raw}`);
  return p.normalize(full);
}

// Resolve the path and create the directory (with its parents) if it is missing.
export function ensureProjectDir(input) {
  const dir = resolveProjectPath(input);
  if (!dir) return null;
  try {
    const made = mkdirSync(dir, { recursive: true });
    if (made) console.log(`[project-path] created ${dir}`);
  } catch (err) {
    throw new Error(`Cannot create project directory ${dir}: ${err.message}`);
  }
  return dir;
}
