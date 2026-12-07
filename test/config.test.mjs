/**
 * 配置层冒烟测试：新字段（TTS 后端 / pet 桥接 / 弹幕加固）的归一、落盘与回显。
 *   node test/config.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createConfigStore, CONFIG_DEFAULTS } from '../lib/config.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'whale-live-cfg-'));
const store = createConfigStore({ dataDir: root });

// 1. 出厂默认包含新字段
assert.equal(CONFIG_DEFAULTS.ttsBackend, 'edge');
assert.equal(CONFIG_DEFAULTS.petBridgeEnabled, false);
assert.equal(CONFIG_DEFAULTS.petId, 'main');
assert.equal(CONFIG_DEFAULTS.petBridgeUrl, '');
assert.equal(CONFIG_DEFAULTS.filterSelf, true);
assert.equal(CONFIG_DEFAULTS.dedupeSeconds, 8);
assert.equal(CONFIG_DEFAULTS.replyGapSec, 6);
assert.equal(CONFIG_DEFAULTS.ttsLanguage, 'Chinese');
assert.equal(CONFIG_DEFAULTS.ttsServerUrl, 'http://127.0.0.1:8799');

// 2. 保存一组新字段，回显与落盘都要带上
const result = store.save({
  ttsBackend: 'command',
  ttsCommand: 'D:/tts/qwen3_tts.py',
  ttsArgs: '--text {text} --out {out}',
  ttsStdin: true,
  ttsOutFormat: 'wav',
  ttsModel: 'Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice',
  ttsLanguage: 'Chinese',
  ttsInstruct: '温柔女声',
  ttsServerUrl: 'http://127.0.0.1:8799',
  ttsServerPy: 'D:\\venv\\Scripts\\python.exe',
  petBridgeEnabled: true,
  petBridgeUrl: 'http://127.0.0.1:9000',
  petId: 'vivian',
  filterSelf: false,
  dedupeSeconds: 12,
  replyGapSec: 9,
  hackerField: 'should-not-persist',
});
assert.equal(result.saved, true, `保存不应报错：${result.errors.join('；')}`);
const pub = result.settings;
assert.equal(pub.ttsBackend, 'command');
assert.equal(pub.ttsCommand, 'D:/tts/qwen3_tts.py');
assert.equal(pub.ttsStdin, true);
assert.equal(pub.ttsOutFormat, 'wav');
assert.equal(pub.ttsModel, 'Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice');
assert.equal(pub.ttsLanguage, 'Chinese');
assert.equal(pub.ttsInstruct, '温柔女声');
assert.equal(pub.ttsServerUrl, 'http://127.0.0.1:8799');
assert.equal(pub.ttsServerPy, 'D:\\venv\\Scripts\\python.exe');
assert.equal(pub.petBridgeEnabled, true);
assert.equal(pub.petBridgeUrl, 'http://127.0.0.1:9000');
assert.equal(pub.petId, 'vivian');
assert.equal(pub.filterSelf, false);
assert.equal(pub.dedupeSeconds, 12);
assert.equal(pub.replyGapSec, 9);
assert.equal(pub.hackerField, undefined, '非白名单字段不回显');

// 3. 落盘文件里也不能有非白名单字段
const onDisk = JSON.parse(fs.readFileSync(store.filePath, 'utf8'));
assert.equal(onDisk.hackerField, undefined);
assert.equal(onDisk.ttsCommand, 'D:/tts/qwen3_tts.py');

// 4. 非法数字回退默认
const bad = store.save({ dedupeSeconds: 'abc', replyGapSec: 'xyz' });
assert.equal(bad.saved, true);
assert.equal(bad.settings.dedupeSeconds, CONFIG_DEFAULTS.dedupeSeconds);
assert.equal(bad.settings.replyGapSec, CONFIG_DEFAULTS.replyGapSec);

// 5. 重新加载：覆盖值从 config.json 读回
const reopened = createConfigStore({ dataDir: root });
assert.equal(reopened.settings.ttsBackend, 'command');
assert.equal(reopened.settings.petBridgeEnabled, true);
assert.equal(reopened.settings.filterSelf, false);

fs.rmSync(root, { recursive: true, force: true });
console.log('config: 全过');
