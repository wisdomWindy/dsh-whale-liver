/**
 * Python 解释器探测与解析。
 *
 * 解析优先级：
 *   1. 配置里显式填写的 pythonPath（存在即用，source=config）；
 *   2. 系统 PATH / 常见安装目录探测到的 Python（source=system）；
 *   3. 插件内置虚拟环境 .venv（source=venv）；
 *   4. 都没有（source=none）。
 *
 * 注意：venv 必须绑定一个基础 Python，机器上完全没装 Python 时无法凭空
 * 生成内置解释器；此时体检如实提示需要先安装 Python。
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const WIN = process.platform === 'win32';

/** 跑一次 `<cmd> --version`，成功返回版本字符串，失败返回 null。 */
function tryVersion(cmd, timeoutMs = 4000) {
  return new Promise((resolve) => {
    execFile(cmd, ['--version'], { timeout: timeoutMs, windowsHide: true }, (error, stdout, stderr) => {
      if (error) return resolve(null);
      const text = String(stdout || '').trim() || String(stderr || '').trim();
      resolve(text || null);
    });
  });
}

/** 用 where/which 解析可执行文件的绝对路径；失败返回 null。 */
function resolveExecutable(cmd) {
  return new Promise((resolve) => {
    const probe = WIN ? 'where.exe' : 'which';
    execFile(probe, [cmd], { timeout: 4000, windowsHide: true }, (error, stdout) => {
      if (error) return resolve(null);
      const first = String(stdout || '').split(/\r?\n/).map((line) => line.trim()).find(Boolean);
      resolve(first || null);
    });
  });
}

/** 扫描常见安装目录下的 python.exe。 */
function scanCommonDirs() {
  const home = os.homedir();
  const roots = WIN
    ? [
        path.join(home, 'AppData', 'Local', 'Programs', 'Python'),
        'C:\\Python313', 'C:\\Python312', 'C:\\Python311', 'C:\\Python310',
        'C:\\Program Files\\Python313', 'C:\\Program Files\\Python312', 'C:\\Program Files\\Python311',
      ]
    : ['/usr/bin', '/usr/local/bin', path.join(home, '.local', 'bin')];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    let entries = [];
    try { entries = fs.readdirSync(root); } catch { continue; }
    for (const dir of entries) {
      const exe = WIN ? path.join(root, dir, 'python.exe') : path.join(root, dir);
      if (WIN && fs.existsSync(exe)) return exe;
      if (!WIN && dir === 'python') return exe;
    }
  }
  return null;
}

/** 定位插件内置 venv 的解释器；不存在返回 null。 */
export function bundledVenvPython(pluginDir) {
  const rel = WIN ? path.join('.venv', 'Scripts', 'python.exe') : path.join('.venv', 'bin', 'python');
  const exe = path.join(pluginDir, rel);
  return fs.existsSync(exe) ? exe : null;
}

/** 探测系统里可用的 Python；返回 { path, version } 或 null。 */
export async function detectSystemPython() {
  for (const cmd of ['python', 'python3', 'py']) {
    const version = await tryVersion(cmd);
    if (!version) continue;
    const abs = await resolveExecutable(cmd);
    if (abs) return { path: abs, version };
  }
  const scanned = scanCommonDirs();
  return scanned ? { path: scanned, version: '' } : null;
}

/**
 * 统一解析当前可用的 Python 解释器。
 * @param {object} config 配置（读 pythonPath）
 * @param {string} pluginDir 插件根目录（用于定位内置 .venv）
 * @returns {Promise<{path:string, source:'config'|'system'|'venv'|'none', version:string}>}
 */
export async function resolvePython(config = {}, pluginDir = '') {
  const configured = String(config.pythonPath || '').trim();
  if (configured && fs.existsSync(configured)) {
    return { path: configured, source: 'config', version: '' };
  }
  const system = await detectSystemPython();
  if (system) return { path: system.path, source: 'system', version: system.version };
  const venv = bundledVenvPython(pluginDir);
  if (venv) return { path: venv, source: 'venv', version: '' };
  return { path: '', source: 'none', version: '' };
}
