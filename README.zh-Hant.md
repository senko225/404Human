# 404Human

[English](README.md) · **繁體中文** · [简体中文](README.zh-Hans.md)

[![Latest release](https://img.shields.io/github/v/release/senko225/404Human?include_prereleases&label=release)](../../releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Platform: Windows](https://img.shields.io/badge/platform-Windows%2064--bit-lightgrey.svg)](#系統需求與安全提示) [![Tests](https://github.com/senko225/404Human/actions/workflows/test.yml/badge.svg?branch=main)](../../actions/workflows/test.yml)

**AI 競爭，AI 合作，人類決策。**

404Human 是 Windows 上的開源 AI 團隊工作空間。把 Codex、Claude Code、Antigravity 和 API 模型放進同一個專案，讓它們各自提案、互相質疑，或分工審查。誰參與、採用哪個方案，都由你決定。

可沿用已登入的 CLI 帳號、API 金鑰，或透過 Ollama 加入本機模型。想先看看效果？打開「**離線示範**」就能體驗，不用設定模型，也不消耗額度。

**[下載 Windows 版](../../releases)** · [開始使用](#開始使用) · [回報與交流](https://github.com/senko225/404Human/issues/new/choose) · [使用問答](https://github.com/senko225/404Human/discussions/categories/q-a)

![三個模型並排回答同一個問題](docs/compare-zh-Hant.png)

答案下方由主管整理共同看法、主要分歧、只有一人想到的事，以及大家可能都漏掉的地方：

![同一輪的結論](docs/conclusion-zh-Hant.png)

*兩張圖來自同一輪真實對話，由三個 CLI 實際回答，不是示意圖。*

## 同一個決定，三種協作方式

假設週末要發布測試版，只剩兩天，你會先做新功能，還是改善安裝流程？同一個問題，可以分三種方式交給團隊。

| 目標 | 模式 | 試著這樣問 |
| --- | --- | --- |
| 讓方案競爭 | **對照** | 「各選一項兩天內能完成的改動。發布後要怎麼判斷它有用？」 |
| 挑戰假設 | **自由討論** | 「目前最受支持的方案，哪個假設最脆弱？請提出方案的成員說明怎麼驗證。」 |
| 發揮各自專長 | **研究** | 「請分工估算開發時間、找出風險，再由另一位成員設計使用者測試。」 |

在「對照」中，成員各自作答，看不到其他成員本輪的回覆。主管整理分歧後，按結論旁的「⋯」就能看原文，或追問什麼條件會讓成員改變看法。「自由討論」允許成員回應前面的意見並互相點名。在「研究」與「創意」中，主管可以把問題拆開，交給不同成員分析。

**交叉審查一段修改。** 在專案檔案中選取文字，讓一位成員提出修改，再由一至兩位成員審查。通過後，你可以查看差異，決定是否套用。任務看板可追蹤進度、記錄驗收依據。值得保留的想法可以收藏，後續討論也能參考角色記憶。

**把額度用在重要的分歧上。** 三位成員對照通常要呼叫四次，包含主管整理。簡單問題可以先選「快速回答」。各種[模式](#模式)的呼叫次數可供估算，實際用量和費用取決於服務方案與對話長度。

404Human 免費使用，無須另開帳號。對話保存在本機的程式資料夾，問題會送到你選擇的模型服務。詳見[隱私說明](PRIVACY.zh-Hant.md)。

## 開始使用

### 1. 準備至少兩個模型

404Human 本身不含模型。最簡單的方式是使用以下至少兩個 CLI。下方第 2 步的程式可以幫你安裝並開啟登入，所以也可以直接從那裡開始。如果你有 API 金鑰，或在電腦上使用 Ollama，也可以用它代替 CLI，見[用 API 加入模型](#用-api-加入模型)。

| CLI | 自行安裝 | 自行登入 |
|---|---|---|
| Codex | [官方說明](https://learn.chatgpt.com/docs/codex/cli) | 在終端機執行 `codex`，選擇以 ChatGPT 登入 |
| Claude Code | [官方說明](https://code.claude.com/docs/en/setup) | 在終端機執行 `claude`，依瀏覽器提示登入 |
| Antigravity | [官方說明](https://antigravity.google/docs/cli/install/) | 在終端機執行 `agy login` |

能否使用及用量上限，依你在各服務的帳號與方案而定。

### 2. 下載並開啟

**安裝版**：從 [Releases](../../releases) 下載 `404Human-Setup-…-beta.exe` 並開啟。只為目前的 Windows 帳戶安裝，不需要系統管理員權限，會加入開始功能表，也可以選擇建立桌面捷徑。

**免安裝版**：改為下載 `404Human-…-beta.zip`，不是「Source code」。解壓縮整個資料夾到你有寫入權限的位置，例如「文件」，再雙擊 `Start.cmd`。

兩種都已包含 Node.js。

首次開啟會檢查三個 CLI。還不能使用的旁邊有「安裝」或「登入」：按下後會開啟視窗，關閉後自動重新檢查。安裝是透過 Windows 內建的 winget 下載官方套件，登入則在該 CLI 自己的視窗和你的瀏覽器完成。之後也可以從左側的「CLI 與 API」找到相同按鈕。

還沒準備好 CLI，也可以按輸入框右下角的「離線示範」先看看畫面。

### 3. 問第一個問題

1. 保持選取「對照」，輸入一個沒有標準答案的問題，例如「我想學做菜，先買一套好鍋還是先報名課程？」，按 Enter。
2. 成員會同時作答，答案並排顯示。先自己讀一遍，再看下方主管整理的共同看法與分歧。
3. 對某一點有疑問時，按它旁邊的「⋯」看成員原話，或追問這一點。
4. 看到有用的想法就按「收藏」，之後可從左側「想法收藏」找回。

問題附上你的情況和限制，例如預算、時間、已經試過什麼，答案通常會更有用。

### 系統需求與安全提示

需要 64 位元 Windows，建議使用 Microsoft Edge。目前只在一台 Windows 11 電腦測試過，Windows 10 與其他電腦尚未確認，歡迎回報結果。

這個程式沒有數位簽章，Windows 可能顯示「Windows 已保護您的電腦」。請確認檔案來自你信任的來源，再決定是否執行。每次發行都附有 SHA-256 值供核對。

## 語言

用右上角的選單選擇繁體中文、简体中文或 English，介面和成員回覆的語言會一起改變。首次開啟時依 Windows 的語言決定。先前的訊息維持原文。

## 模式

| 模式 | 適合 | 通常呼叫次數 |
|---|---|---|
| 對照（預設） | 找出共識、分歧和遺漏 | 成員數加 1 |
| 快速回答 | 簡單問題 | 1 至 3 |
| 研究、創意 | 由主管分工，成員互相補充 | 最多 6 |
| 自由討論 | 一般對話 | 最多 6 |
| 自動 | 依問題挑選 | 視情況而定 |

「聯網查證」可用於對照與研究，預設關閉。對照中若有回答因格式不合被隱藏，會自動重問該成員一次，多用 1 次呼叫。

## 用 API 加入模型

API 成員和 CLI 成員可以在同一輪一起回答，API 成員也能當主管。

1. 按左側的「CLI 與 API」，再按「新增 API 連線」。
2. 選擇服務。OpenAI、Anthropic、Gemini、DeepSeek、OpenRouter 和 Ollama 會自動填好網址。其他服務選「其他」並輸入網址，必須支援 OpenAI 相容格式或 Anthropic 格式。
3. 貼上金鑰，按「檢查連線並讀取模型」，再選擇模型或直接輸入模型 ID。
4. 儲存。目前對話還有名額時，新成員會直接加入；在其他對話使用時，從左側「協作成員」按「新增成員」並選擇這個連線。

**選擇可以呼叫什麼**：在「CLI 與 API」上方可以選擇兩者都用、只用 CLI 或只用 API，適用於所有對話。關閉的來源不會被呼叫，成員仍保留在名單。主管若來自關閉的來源，會先由其他模型代替，重新開啟後恢復。

使用前請留意：
- 費用由 API 服務依用量計算，和 ChatGPT 或 Claude 訂閱分開。服務若能設定花費上限，建議先設定。
- API 成員不會搜尋網頁，開啟「聯網查證」時也一樣。
- 只有標明可看圖片的模型會收到圖片。
- 金鑰以你的 Windows 帳戶加密，不包含在備份中。換電腦或更換網址後要重新輸入。

## 對照之後

- **看原文**。按結論旁的「⋯」查看成員的回答。「已核對」代表文字比對成功，比對可能忽略標點，請回到原文確認數字、正負號及上下文，再判斷結論是否成立。找不到直接引用時，程式可能列出相近段落。
- **追問這點**：同一批成員只針對這點各自表態，並說明什麼會讓他們改變看法。會先填入輸入框，按送出才會使用額度。
- **不同視角**：讓成員分別以反對者、新手、務實的人作答，每輪輪換。適合擔心大家想法太像的時候。
- **想法收藏**：在任何回覆按「收藏」，可先選取其中一段。能加上自己的想法、跨對話搜尋，並匯出成 Markdown 筆記。

## 帳號與額度

對於 CLI 成員，404Human 只啟動你自己安裝並登入的官方 CLI，使用你自己的帳號與額度，不讀取、不保存也不轉送登入憑證。用量依各服務的方案計算。API 成員則使用你輸入的金鑰，由 API 服務依用量收費。

各服務對其他程式呼叫 CLI 有自己的條款，可能隨時變動，使用前請自行確認。

404Human 是獨立專案，與 OpenAI、Anthropic、Google 沒有隸屬或合作關係。Codex、Claude Code、Antigravity 是各自擁有者的商標，這裡只用來說明相容的工具，以及協助開發的工具。

## 已知限制

- 模型可能出錯，也可能一起出錯。多個模型意見相同不代表正確。
- 只支援 Windows。
- 同一時間只能進行一輪討論。
- API 連線是新功能，目前只用模擬服務測試過，尚未逐一以真實服務確認。
- Antigravity 會先思考較久才開始顯示文字，可在模型設定改用低投入。
- 語音輸入由瀏覽器提供，音訊可能傳給辨識服務。
- 選擇檔案的視窗標題在各種語言下都是英文。

## 停止、備份與移除

- 關閉最後一個視窗後，服務會在幾秒後自動停止，進行中的討論會先完成。想讓它留在背景，可在右上角「?」取消勾選。也可以在同一處手動停止。
- 停止服務後開啟 `Manage.cmd`，或開始功能表的「404Human 資料管理」，可備份、還原或匯入資料。要從免安裝版換到安裝版，請先在舊的備份，再到新的還原。
- 移除安裝版：使用 Windows 設定的「已安裝的應用程式」，過程中會問要不要保留對話。移除免安裝版：先停止服務，再刪除整個資料夾。
- 對話保存在程式資料夾的 `data`，刪除後無法復原。要升級安裝版，直接執行新的安裝程式即可，資料會保留。

隱私說明見 [PRIVACY.zh-Hant.md](PRIVACY.zh-Hant.md)，第三方元件見 [THIRD-PARTY.md](THIRD-PARTY.md)。

## 回報問題

**[回報錯誤](https://github.com/senko225/404Human/issues/new?template=report.yml) · [模型相容性](https://github.com/senko225/404Human/issues/new?template=compatibility.yml) · [功能建議](https://github.com/senko225/404Human/issues/new?template=feature.yml) · [回報測試成功](https://github.com/senko225/404Human/issues/new?template=test.yml)**

[使用問答](https://github.com/senko225/404Human/discussions/categories/q-a) · [GitHub Discussions](https://github.com/senko225/404Human/discussions)

這些頁面是公開的。請移除文字和截圖中的 API 金鑰、帳號資訊及私人對話。

可以用中文或英文[開一則 issue](../../issues/new/choose)，說明 Windows 與 CLI 的版本，以及看到的情況。被隱藏的回覆保存在 `data\hidden`，可能包含草稿或私人備註，分享前請先看過內容。

能正常使用的回報一樣有幫助。目前最缺這些結果：
- Windows 10，以及開發用電腦以外的任何電腦
- 透過各個 API 服務取得的真實回答，包括 Ollama
- 英文介面有沒有不自然的說法

回報方式和修改程式的說明見 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 從原始碼執行

原始碼不需要安裝任何 npm 套件。使用 Node.js 24 以上版本：

```powershell
npm start
```

畫面會自動開啟，沒有出現時請前往 `http://127.0.0.1:40428`。執行測試：

```powershell
npm test
```

在 Windows 執行 `scripts/package.mjs` 可建立啟動器、可攜式壓縮檔與安裝程式。介面文字在程式中以繁體中文撰寫，英文在 `app/public/en.js`，簡體由 `app/public/hans.js` 轉換。

## 發展方向（Roadmap）

未來想探索多輪辯論與答辯、依模型能力和預算分配任務，以及讓不同工具在授權範圍內交接成果並自動測試。這些仍在規劃中，目前的測試版尚未提供。

## 開發方式

404Human 的方向由維護者決定，開發過程得到 OpenAI、Anthropic 和 Google 三家模型的協助，使用的工具是 Codex、Claude Code 和 Antigravity。

## 授權

MIT，全文見 [LICENSE](LICENSE)。
