# 404Human

[English](README.md) · [繁體中文](README.zh-Hant.md) · **简体中文**

[![Latest release](https://img.shields.io/github/v/release/senko225/404Human?include_prereleases&label=release)](../../releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Platform: Windows](https://img.shields.io/badge/platform-Windows%2064--bit-lightgrey.svg)](#系统需求与安全提示) [![Tests](https://github.com/senko225/404Human/actions/workflows/test.yml/badge.svg?branch=main)](../../actions/workflows/test.yml)

**AI 竞争，AI 合作，人类决策。**

404Human 是 Windows 上的开源 AI 团队工作空间。把 Codex、Claude Code、Antigravity 和 API 模型放进同一个项目，让它们各自提案、互相质疑，或分工审查。谁参与、采用哪个方案，都由你决定。

可以沿用已登录的 CLI 账号、API 密钥，或通过 Ollama 加入本地模型。想先看看效果？打开“**离线示范**”就能体验，无需配置模型，也不消耗额度。

**[下载 Windows 版](../../releases)** · [开始使用](#开始使用) · [反馈与交流](https://github.com/senko225/404Human/issues/new/choose) · [使用问答](https://github.com/senko225/404Human/discussions/categories/q-a)

![三个模型并排回答同一个问题](docs/compare-zh-Hans.png)

答案下方由主管整理共同看法、主要分歧、只有一人想到的事，以及大家可能都漏掉的地方：

![同一轮的结论](docs/conclusion-zh-Hans.png)

*两张图来自同一轮真实对话，由三个 CLI 实际回答，不是示意图。*

## 同一个决定，三种协作方式

假设周末要发布测试版，只剩两天，你会先做新功能，还是改善安装流程？同一个问题，可以分三种方式交给团队。

| 目标 | 模式 | 试着这样问 |
| --- | --- | --- |
| 让方案竞争 | **对照** | “各选一项两天内能完成的改动。发布后要怎么判断它有用？” |
| 挑战假设 | **自由讨论** | “目前最受支持的方案，哪个假设最脆弱？请提出方案的成员说明怎么验证。” |
| 发挥各自专长 | **研究** | “请分工估算开发时间、找出风险，再由另一位成员设计用户测试。” |

在“对照”中，成员各自作答，看不到其他成员本轮的回复。主管整理分歧后，点击结论旁的“⋯”就能查看原文，或追问什么条件会让成员改变看法。“自由讨论”允许成员回应之前的意见并互相点名。在“研究”和“创意”中，主管可以把问题拆开，交给不同成员分析。

**交叉审查一段修改。** 在项目文件中选取文字，让一位成员提出修改，再由一至两位成员审查。通过后，你可以查看差异，决定是否应用。任务看板可以跟踪进度、记录验收依据。值得保留的想法可以收藏，后续讨论也能参考角色记忆。

**把额度用在重要的分歧上。** 三位成员对照通常要调用四次，包含主管整理。简单问题可以先选“快速回答”。各种[模式](#模式)的调用次数可供估算，实际用量和费用取决于服务方案与对话长度。

404Human 免费使用，无需另开账号。对话保存在本地的程序文件夹，问题会发送给你选择的模型服务。详见[隐私说明](PRIVACY.zh-Hans.md)。

## 开始使用

### 1. 准备至少两个模型

404Human 本身不含模型。最简单的方式是使用以下至少两个 CLI。下方第 2 步的程序可以帮你安装并开启登录，所以也可以直接从那里开始。如果你有 API 密钥，或在电脑上使用 Ollama，也可以用它代替 CLI，见[用 API 加入模型](#用-api-加入模型)。

| CLI | 自行安装 | 自行登录 |
|---|---|---|
| Codex | [官方说明](https://learn.chatgpt.com/docs/codex/cli) | 在终端执行 `codex`，选择以 ChatGPT 登录 |
| Claude Code | [官方说明](https://code.claude.com/docs/en/setup) | 在终端执行 `claude`，依浏览器提示登录 |
| Antigravity | [官方说明](https://antigravity.google/docs/cli/install/) | 在终端执行 `agy login` |

能否使用及用量上限，依你在各服务的账号与方案而定。

### 2. 下载并开启

**安装版**：从 [Releases](../../releases) 下载 `404Human-Setup-…-beta.exe` 并开启。只为目前的 Windows 账户安装，不需要管理员权限，会加入开始菜单，也可以选择建立桌面快捷方式。

**免安装版**：改为下载 `404Human-…-beta.zip`，不是“Source code”。解压整个文件夹到你有写入权限的位置，例如“文档”，再双击 `Start.cmd`。

两种都已包含 Node.js。

首次开启会检查三个 CLI。还不能使用的旁边有“安装”或“登录”：按下后会开启窗口，关闭后自动重新检查。安装是通过 Windows 内置的 winget 下载官方软件包，登录则在该 CLI 自己的窗口和你的浏览器完成。之后也可以从左侧的“CLI 与 API”找到相同按钮。

还没准备好 CLI，也可以按输入框右下角的“离线示范”先看看画面。

### 3. 问第一个问题

1. 保持选取“对照”，输入一个没有标准答案的问题，例如“我想学做菜，先买一套好锅还是先报名课程？”，按 Enter。
2. 成员会同时作答，答案并排显示。先自己读一遍，再看下方主管整理的共同看法与分歧。
3. 对某一点有疑问时，按它旁边的“⋯”看成员原话，或追问这一点。
4. 看到有用的想法就按“收藏”，之后可从左侧“想法收藏”找回。

问题附上你的情况和限制，例如预算、时间、已经试过什么，答案通常会更有用。

### 系统需求与安全提示

需要 64 位 Windows，建议使用 Microsoft Edge。目前只在一台 Windows 11 电脑测试过，Windows 10 与其他电脑尚未确认，欢迎反馈结果。

这个程序没有数字签名，Windows 可能显示“Windows 已保护您的电脑”。请确认文件来自你信任的来源，再决定是否执行。每次发行都附有 SHA-256 值供核对。

## 语言

用右上角的菜单选择繁體中文、简体中文或 English，界面和成员回复的语言会一起改变。首次开启时依 Windows 的语言决定。先前的消息维持原文。

## 模式

| 模式 | 适合 | 通常调用次数 |
|---|---|---|
| 对照（默认） | 找出共识、分歧和遗漏 | 成员数加 1 |
| 快速回答 | 简单问题 | 1 至 3 |
| 研究、创意 | 由主管分工，成员互相补充 | 最多 6 |
| 自由讨论 | 一般对话 | 最多 6 |
| 自动 | 依问题挑选 | 视情况而定 |

“联网查证”可用于对照与研究，默认关闭。对照中若有回答因格式不合被隐藏，会自动重问该成员一次，多用 1 次调用。

## 用 API 加入模型

API 成员和 CLI 成员可以在同一轮一起回答，API 成员也能当主管。

1. 按左侧的“CLI 与 API”，再按“新增 API 连接”。
2. 选择服务。OpenAI、Anthropic、Gemini、DeepSeek、OpenRouter 和 Ollama 会自动填好网址。其他服务选“其他”并输入网址，必须支持 OpenAI 兼容格式或 Anthropic 格式。
3. 粘贴密钥，按“检查连接并读取模型”，再选择模型或直接输入模型 ID。
4. 保存。目前对话还有名额时，新成员会直接加入；在其他对话使用时，从左侧“协作成员”按“新增成员”并选择这个连接。

**选择可以调用什么**：在“CLI 与 API”上方可以选择两者都用、只用 CLI 或只用 API，适用于所有对话。关闭的来源不会被调用，成员仍保留在名单。主管若来自关闭的来源，会先由其他模型代替，重新开启后恢复。

使用前请留意：
- 费用由 API 服务依用量计算，和 ChatGPT 或 Claude 订阅分开。服务若能设置花费上限，建议先设置。
- API 成员不会搜索网页，开启“联网查证”时也一样。
- 只有标明可看图片的模型会收到图片。
- 密钥以你的 Windows 账户加密，不包含在备份中。换电脑或更换网址后要重新输入。

## 对照之后

- **看原文**。点击结论旁的“⋯”查看成员的回答。“已核对”代表文字匹配成功，匹配时可能忽略标点，请回到原文确认数字、正负号及上下文，再判断结论是否成立。找不到直接引用时，程序可能列出相近段落。
- **追问这点**：同一批成员只针对这点各自表态，并说明什么会让他们改变看法。会先填入输入框，按发送才会使用额度。
- **不同视角**：让成员分别以反对者、新手、务实的人作答，每轮轮换。适合担心大家想法太像的时候。
- **想法收藏**：在任何回复按“收藏”，可先选取其中一段。能加上自己的想法、跨对话搜索，并导出成 Markdown 笔记。

## 账号与额度

对于 CLI 成员，404Human 只启动你自己安装并登录的官方 CLI，使用你自己的账号与额度，不读取、不保存也不转送登录凭证。用量依各服务的方案计算。API 成员则使用你输入的密钥，由 API 服务依用量收费。

各服务对其他程序调用 CLI 有自己的条款，可能随时变动，使用前请自行确认。

404Human 是独立项目，与 OpenAI、Anthropic、Google 没有隶属或合作关系。Codex、Claude Code、Antigravity 是各自拥有者的商标，这里只用来说明兼容的工具，以及协助开发的工具。

## 已知限制

- 模型可能出错，也可能一起出错。多个模型意见相同不代表正确。
- 只支持 Windows。
- 同一时间只能进行一轮讨论。
- API 连接是新功能，目前只用模拟服务测试过，尚未逐一以真实服务确认。
- Antigravity 会先思考较久才开始显示文字，可在模型设置改用低投入。
- 语音输入由浏览器提供，音频可能传给识别服务。
- 选择文件的窗口标题在各种语言下都是英文。

## 停止、备份与移除

- 关闭最后一个窗口后，服务会在几秒后自动停止，进行中的讨论会先完成。想让它留在背景，可在右上角“?”取消勾选。也可以在同一处手动停止。
- 停止服务后开启 `Manage.cmd`，或开始菜单的“404Human 数据管理”，可备份、还原或导入数据。要从免安装版换到安装版，请先在旧的备份，再到新的还原。
- 移除安装版：使用 Windows 设置的“已安装的应用程序”，过程中会问要不要保留对话。移除免安装版：先停止服务，再删除整个文件夹。
- 对话保存在程序文件夹的 `data`，删除后无法恢复。要升级安装版，直接执行新的安装程序即可，数据会保留。

隐私说明见 [PRIVACY.zh-Hans.md](PRIVACY.zh-Hans.md)，第三方组件见 [THIRD-PARTY.md](THIRD-PARTY.md)。

## 反馈问题

**[反馈错误](https://github.com/senko225/404Human/issues/new?template=report.yml) · [模型兼容性](https://github.com/senko225/404Human/issues/new?template=compatibility.yml) · [功能建议](https://github.com/senko225/404Human/issues/new?template=feature.yml) · [反馈测试成功](https://github.com/senko225/404Human/issues/new?template=test.yml)**

[使用问答](https://github.com/senko225/404Human/discussions/categories/q-a) · [GitHub Discussions](https://github.com/senko225/404Human/discussions)

这些页面是公开的。请移除文字和截图中的 API 密钥、账号信息及私人对话。

可以用中文或英文[开一则 issue](../../issues/new/choose)，说明 Windows 与 CLI 的版本，以及看到的情况。被隐藏的回复保存在 `data\hidden`，可能包含草稿或私人备注，分享前请先看过内容。

能正常使用的反馈一样有帮助。目前最缺这些结果：
- Windows 10，以及开发用电脑以外的任何电脑
- 通过各个 API 服务取得的真实回答，包括 Ollama
- 英文界面有没有不自然的说法

反馈方式和修改程序的说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 从源代码执行

源代码不需要安装任何 npm 软件包。使用 Node.js 24 以上版本：

```powershell
npm start
```

画面会自动开启，没有出现时请前往 `http://127.0.0.1:40428`。执行测试：

```powershell
npm test
```

在 Windows 执行 `scripts/package.mjs` 可建立启动器、便携版压缩包与安装程序。界面文字在程序中以繁体中文撰写，英文在 `app/public/en.js`，简体由 `app/public/hans.js` 转换。

## 发展方向（Roadmap）

未来想探索多轮辩论与答辩、根据模型能力和预算分配任务，以及让不同工具在授权范围内交接成果并自动测试。这些仍在规划中，目前的测试版尚未提供。

## 开发方式

404Human 的方向由维护者决定，开发过程得到 OpenAI、Anthropic 和 Google 三家模型的协助，使用的工具是 Codex、Claude Code 和 Antigravity。

## 授权

MIT，全文见 [LICENSE](LICENSE)。
