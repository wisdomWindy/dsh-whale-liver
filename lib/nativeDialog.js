/**
 * 原生系统路径选择器。
 *
 * 在后端拉起一个桌面原生对话框：文件模式弹 OpenFileDialog（默认筛 *.exe），
 * 目录模式弹 FolderBrowserDialog。选中项的绝对路径写回；用户取消时返回 null。
 *
 * 实现：Windows 上 spawn 一个 PowerShell（STA）子进程跑 WinForms 对话框，
 * 命令以 -EncodedCommand（UTF-16LE base64）传入，避免 shell 引号转义。
 * 其它平台后端拿不到宿主 Electron 对话框，直接报 UNSUPPORTED_PLATFORM，
 * 由前端回退到手动填写。
 */
import { spawn } from 'node:child_process';

const PICK_TIMEOUT_MS = 120_000;

/** PowerShell 单引号字符串：内部单引号翻倍转义。 */
function psString(value) {
  return `'${String(value ?? '').replace(/'/g, "''")}'`;
}

function buildScript(mode, title) {
  const safeTitle = psString(title);
  if (mode === 'dir') {
    return [
      'Add-Type -AssemblyName System.Windows.Forms',
      '$dlg = New-Object System.Windows.Forms.FolderBrowserDialog',
      `$dlg.Description = ${safeTitle}`,
      'if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dlg.SelectedPath }',
    ].join('\n');
  }
  return [
    'Add-Type -AssemblyName System.Windows.Forms',
    '$dlg = New-Object System.Windows.Forms.OpenFileDialog',
    "$dlg.Filter = '程序 (*.exe)|*.exe|所有文件 (*.*)|*.*'",
    `$dlg.Title = ${safeTitle}`,
    'if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dlg.FileName }',
  ].join('\n');
}

/** -EncodedCommand 需要 UTF-16LE 的 base64。 */
function encodePowerShell(script) {
  return Buffer.from(script, 'utf16le').toString('base64');
}

/**
 * 弹出原生选择器。
 * @param {{ mode?: 'file'|'dir', title?: string }} options
 * @returns {Promise<{ path: string | null }>} 取消时 path 为 null。
 */
export function pickPath({ mode = 'file', title = '选择路径' } = {}) {
  if (process.platform !== 'win32') {
    return Promise.reject(Object.assign(
      new Error('当前系统不支持原生选择器，请手动填写路径'),
      { code: 'UNSUPPORTED_PLATFORM' },
    ));
  }

  const script = buildScript(mode, title);

  return new Promise((resolve, reject) => {
    let stdout = '';
    let child;
    try {
      child = spawn(
        'powershell.exe',
        ['-NoProfile', '-STA', '-EncodedCommand', encodePowerShell(script)],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
      );
    } catch (error) {
      reject(Object.assign(
        new Error(`选择器启动失败：${error?.message ?? String(error)}`),
        { code: 'SPAWN_FAILED' },
      ));
      return;
    }

    const timer = setTimeout(() => {
      try { child.kill(); } catch { /* 已退出 */ }
      reject(Object.assign(new Error('选择器等待超时'), { code: 'TIMEOUT' }));
    }, PICK_TIMEOUT_MS);

    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.on('data', () => { /* 对话框提示不回传 */ });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(Object.assign(
        new Error(`选择器运行失败：${error?.message ?? String(error)}`),
        { code: 'SPAWN_FAILED' },
      ));
    });
    child.on('exit', () => {
      clearTimeout(timer);
      const picked = stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? null;
      resolve({ path: picked });
    });
  });
}
