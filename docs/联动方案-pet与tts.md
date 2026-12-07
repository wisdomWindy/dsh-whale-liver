# 联动方案：dsh-pet 形象 · 弹幕监控回复 · qwen3-tts

> 本轮只出对照与方案，不改代码。目标形态：`dsh-whale-liver` 负责直播链路（场次 / 弹幕 / 回复 / 播报 / 记忆候选），形象由 `dsh-pet` 承担并与直播联动，语音回复接入现成的 qwen3-tts 脚本/命令。

## 0. 落地状态（0.6.1）

### 已落地（代码已进包，自检单测通过）

- **TTS 可插拔后端**：`ttsBackend = edge | command`。edge 走原 `say.py`；command 后端接 qwen3-tts，再复用 `say.py --play-only` 播放与嘴型。
- **qwen3-tts 常驻服务**（0.6.0 新增，避免每条弹幕冷启动重复加载模型）：
  - `runtime/qwen3_tts_server.py`：进程启动加载一次模型，本机回环 HTTP，`GET /health`、`POST /tts`（入参 `text/speaker/language/instruct`，回 `wav_b64/sr/ms`）。
  - `runtime/qwen3_tts_cli.py`：一次性 CLI 兜底（每次冷启动加载，仅在常驻服务不可用时回退）。
  - 配置项：`ttsServerUrl`（默认 `http://127.0.0.1:8799`）、`ttsServerPy`（拉起服务用的 venv `python.exe`）、`ttsModel`（模型目录/仓库 id）、`ttsLanguage`、`ttsInstruct`、`ttsCommand`/`ttsArgs`/`ttsStdin`/`ttsOutFormat`。
  - `voice.js` 流程：先探活常驻服务 → 不通且填了 `ttsServerPy` 就自动拉起并等待就绪 → 调 `/tts` 落盘 wav → 进播放；服务不可用再回退 CLI；插件卸载时杀掉常驻进程。
- **dsh-pet 桥接**：`petBridgeEnabled` + `petId`（默认主宠物 `main`）+ `petBridgeUrl`（留空 = 同源跟随宿主）。`open / close / danmaku / say` 事件转发到 dsh-pet 现成端点 `POST /dsh-pet-7340/broadcast?pet=<id>`，失败只记录不打断直播。
- **弹幕加固**：`filterSelf`、`dedupeSeconds`、`replyGapSec`；被挡弹幕仍记流水，只是不叫醒模型。
- **体检与面板**：常驻服务、模型、命令 TTS、pet 桥接均进自检清单；向导含「联动与监听」「语音」卡片。

### 本机实测环境（2026-11-29，RTX 5060 Ti 16GB）

- 隔离 venv：`D:\program\doubao\dsh-plugin\.venv-qwen3tts`（Python 3.13）；`torch 2.10.0+cu128`、`torchaudio 2.10.0+cu128`、`transformers 4.57.3`、`accelerate 1.12.0`、`librosa/soundfile/onnxruntime/einops`。
- qwen-tts 源码 editable 自 `D:\program\doubao\dsh-plugin\_ref-qwen3-tts`（speech_vq 的 sox 已改惰性导入，Windows 无需系统 sox）。
- 模型：`D:\program\doubao\dsh-plugin\models\Qwen3-TTS-12Hz-1.7B-CustomVoice`（HF 镜像 hf-mirror 下载，自含 speech_tokenizer；音色 Vivian 中文女声；1.7B 支持 instruct 风格指令）。旧 0.6B 目录 `Qwen3-TTS-12Hz-0.6B-CustomVoice` 仍在磁盘备用。
- 实测（1.7B，常驻服务）：首句合成约 **13.6s**，稳态单句（16 字左右）约 **6.5–7.3s**，输出 24kHz wav；显存占用约 **6.0GB / 16GB**，端到端 `say()` 返回 `ok:true`。

### 已知限制 / 待优化

- 1.7B 在当前 sdpa/manual 注意力路径下稳态约 6–7s/短句；未装 flash-attn（Windows 编译困难）。后续可评估 CUDA 内核优化或云端 `qwen3-tts-flash`（需 DashScope key）。
- 常驻服务首次拉起需加载模型（数十秒），之后复用；进程退出后下次开播重新拉起。

### 仍待确认

1. **dsh-pet 启用状态**：本方案复用 dsh-pet 现成 `/broadcast` 端点，无需改 dsh-pet 源码。实测本机 dsh-pet 0.4.9 包已装但**当前未激活**（`/dsh-pet-7340/*` 全 404、无 Helper 进程）；需在 DSH 插件管理器启用 dsh-pet（或将其加入 `dsh.profile.bundles`）后重启，桥接才可达。不可达时桥接只记日志、不打断直播。
2. 联动深度：仅并存，还是形象随弹幕类型/情绪做动作（当前 `say` 带动作联动，`open/close/danmaku` 只弹气泡）。
3. 现有 VTS 桥去留：完全交给 dsh-pet，还是保留 VTube Studio 桥作为另一套皮套。

## 1. 现状对照

| 能力 | whale-liver 现状 | 缺口 |
| --- | --- | --- |
| 形象 | VTube Studio 桥（`avatar.js` / `vts.js`，控嘴型、表情）；无桌面挂件形象 | 未联动 `dsh-pet` 桌面宠物 |
| 弹幕监控 | `bili.js` 只读轮询；`listen` 等弹幕、`watch` 每 2 秒唤醒模型 | 基本齐，可加节流/过滤加固 |
| 弹幕阅读与回复 | `listen` 收弹幕 → 模型组织回复 → `whale_say` 播报；`note` 记笔记 | 链路已有；TTS 后端未接 qwen3-tts |
| 语音后端 | 默认 edge-tts（`runtime/say.py`）；火山 `volc.json` 可选 | 缺命令行 TTS 后端分支 |

`dsh-pet` 是独立平级 bundle：自带桌面挂件、碎碎念/梦话循环、余额查询。对外除 `/pet` 命令外，宿主 webServer 上挂了现成 HTTP 前缀 `/dsh-pet-7340`，其中 `POST /broadcast` 就是官方为「宿主侧其他插件把自己的话说出来」设计的投喂端点（入参 `text/image|url/duration/anim/speak`，`?pet=` 必填，默认主宠物 `main`）。

## 2. 形象联动方案

### 方案 A：并存（保底，零改动）
- 两个插件各自启用。`dsh-pet` 自己跑形象与碎碎念；`whale-liver` 只做直播链路。
- 优点：不改代码、最稳。缺点：直播时形象不会随弹幕或回复做动作/气泡。

### 方案 B：HTTP 桥接（已落地）
- `whale-liver` 在「开播 / 下播 / 收到弹幕 / 播报回复」时，向 dsh-pet 现成端点 `POST /dsh-pet-7340/broadcast?pet=<id>` 发 JSON：`{ text, anim, speak, duration }`。
- 无需改 dsh-pet 源码、不 fork、升级不丢改动；两包解耦，可单独开关。
- 地址：`petBridgeUrl` 留空走同源（前端加载时回传 `window.location.origin`，端口跟随宿主不写死）；填完整 origin 可覆盖。
- 事件映射：`open/close/danmaku` 只弹气泡、不联动动作、不出声；`say` 弹气泡 + 联动动作，`speak:false`（本插件 TTS 已念，避免重复朗读）。
- 排除的通道：Cordis provide 服务只注册了 voice/speech/memory/balance 槽，没有可直接「说一句」的调用口；Cordis 事件总线需两侧改源码订阅，耦合深；斜杠命令面向模型/用户，不适合后端自动触发。

### 方案 C：cordis 事件总线（深度联动）
- 通过 ctx 注入共享事件：`whale-liver` emit，`dsh-pet` 订阅。
- 适用：表情随情绪、动作随弹幕类型等深度联动。需改 `dsh-pet` 源码订阅。

**建议**：先 A 保底；需要形象随直播反应时上 B；C 作为后续深度定制。

## 3. TTS：命令行后端接入

### 现状
`voice.js` 目前单一后端：`spawn runtime/say.py`（edge-tts 合成 + MCI 播放），`stop()` 杀进程并复位嘴型。

### 设计
配置新增 TTS 后端选择与命令行参数：

| 配置项 | 含义 |
| --- | --- |
| `ttsBackend` | `edge`（默认兜底）/ `command`（qwen3-tts 常驻服务或 CLI） |
| `ttsServerUrl` | 常驻服务地址，默认 `http://127.0.0.1:8799` |
| `ttsServerPy` | 拉起常驻服务用的 venv `python.exe` |
| `ttsModel` | 模型本地目录或仓库 id |
| `ttsCommand` / `ttsArgs` | CLI 兜底命令与参数模板，占位 `{text}` `{voice}` `{out}` `{model}` `{language}` `{instruct}` |
| `ttsStdin` | 文本是否走 stdin（布尔） |
| `ttsOutFormat` | 输出音频格式（wav / mp3） |

调用流程：
1. `say()` 按 `ttsBackend` 分支；`command` 后端先探活常驻服务，不通则自动拉起，再调 `/tts` 合成落盘；常驻不可用回退 CLI。
2. 音频产物复用现有播放链路（`say.py --play-only` + 嘴型）；`stop()` 杀当前播放进程，`dispose()` 杀常驻服务。
3. edge-tts 保留为默认兜底；command 为可选后端，失败可回退。

> 0.6.1 已在本机跑通（本地 1.7B）：环境、模型路径与实测耗时见第 0 节。

## 4. 弹幕监控 / 回复链路可加固点（按需）

- 自动回复节流，防同一刷屏弹幕连续回复。
- 弹幕去重、本人发言过滤（已有 `self` 标记，可在回复前剔除）。
- 回复语气受 `persona` 人设约束；礼物 / 醒目留言单独提示。
- `watch` 唤醒频率与等待时长可在面板调（现有 `listenWaitSec`）。

## 5. 待确认清单

1. **dsh-pet 改动权限**：允许改源码/补端点，还是只能走外部接口。
2. **联动深度**：只要并存，还是要形象随直播事件做动作/气泡。
3. **现有 VTS 桥去留**：完全交给 dsh-pet，还是 whale-liver 保留 VTube Studio 桥作为另一套皮套。
4. **TTS 路线**：本地 1.7B CustomVoice（当前）/ 本地 0.6B（备用，偏慢）/ 云端 `qwen3-tts-flash`（需 DashScope key）。

## 6. 建议落地阶段

- **阶段 0**：确认本方案，补齐第 5 节待确认信息。
- **阶段 1**：TTS 命令行后端接入（独立可测，不影响现有 edge-tts）。
- **阶段 2**：形象联动先并存，需要时再加 HTTP 桥接。
- **阶段 3**：回复链路加固（节流、过滤、人设约束）。
