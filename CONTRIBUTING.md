# Contributing to 404Human

Thanks for your interest. 404Human is a small beta project, so the most
valuable contributions right now are clear bug reports and reports from
different Windows machines.

## Reporting a problem

Please use the issue template and include:

- Your Windows version (for example Windows 11 24H2, or Windows 10)
- Which CLIs you use (Codex, Claude Code, Antigravity) and their versions,
  or which API service you connected
- What you expected, and what actually happened
- Screenshots if they help — but check them first for anything private

Hidden replies are kept in `data\hidden` and may contain drafts or private
notes, so read them before sharing anything from that folder.

## Running from source

You need Node.js 24 or newer. There are no npm dependencies.

```text
npm start
```

It opens by itself. If it does not, go to `http://127.0.0.1:40428`.

Run the tests with:

```text
npm test
```

## Sending a pull request

- Keep changes small and focused; one topic per pull request.
- Run `npm test` before sending.
- The interface text is written in Traditional Chinese in the code;
  `app/public/en.js` holds the English and `app/public/hans.js` converts to
  Simplified automatically. If you change interface text, update the English
  too; `npm test` lists anything missing.
- If you change the README, please update all three language versions
  (`README.md`, `README.zh-Hant.md`, `README.zh-Hans.md`) or say in the pull
  request which ones still need updating.

## Licence

By contributing, you agree that your contribution is licensed under the MIT
Licence, the same as the project.

---

# 參與 404Human

謝謝你的興趣。404Human 目前是小型測試版專案，現階段最有價值的貢獻是清楚的問題回報，以及在不同 Windows 電腦上的測試結果。

## 回報問題

請使用 issue 範本，並附上：

- 你的 Windows 版本（例如 Windows 11 24H2 或 Windows 10）
- 你使用的 CLI（Codex、Claude Code、Antigravity）與其版本，或你連接的 API 服務
- 你預期發生什麼、實際發生什麼
- 有幫助的截圖——但分享前請先檢查有沒有私人內容

隱藏的回覆保存在 `data\hidden`，可能包含草稿或私人筆記，分享該資料夾的任何內容前請先閱讀。

## 從原始碼執行

需要 Node.js 24 或更新版本，沒有 npm 相依套件。

```text
npm start
```

程式會自動開啟；若沒有，請前往 `http://127.0.0.1:40428`。執行測試：

```text
npm test
```

## 送出 Pull Request

- 變更保持小而專注，一個 PR 一個主題。
- 送出前先跑 `npm test`。
- 介面文字在程式碼中以繁體中文撰寫；`app/public/en.js` 是英文，簡體由 `app/public/hans.js` 自動轉換。修改介面文字時請一併更新英文，`npm test` 會列出缺少的項目。
- 修改 README 時，請同步更新三個語言版本（`README.md`、`README.zh-Hant.md`、`README.zh-Hans.md`），或在 PR 中註明哪些還需要更新。

## 授權

送出貢獻即表示你同意你的貢獻以 MIT 授權釋出，與本專案相同。
