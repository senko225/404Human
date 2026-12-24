# 404Human

**English** · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

[![Latest release](https://img.shields.io/github/v/release/senko225/404Human?include_prereleases&label=release)](../../releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Platform: Windows](https://img.shields.io/badge/platform-Windows%2064--bit-lightgrey.svg)](#requirements-and-safety) [![Tests](https://github.com/senko225/404Human/actions/workflows/test.yml/badge.svg?branch=main)](../../actions/workflows/test.yml)

**One question, several minds.** Ask Codex, Claude Code and Antigravity the same thing at the same time, then see where they agree, where they differ, and what only one of them noticed.

Talking to a single model tends to keep you on one track. 404Human helps you find the angle you missed. It suits brainstorming, checking a decision before you make it, and comparing how models think.

**[Download for Windows](../../releases)** · [Get started](#get-started) · [Tell us how it went](../../issues/new/choose)

![Three models answering the same question side by side](docs/compare-en.png)

Below the answers, the Lead sums up what they share, where they differ, what only one of them noticed and what they may all have missed:

![The conclusion of that round](docs/conclusion-en.png)

*Both pictures show the same real round with the three CLIs, not a mock-up.*

## What it does

- **Separate answers first.** In Compare, members answer at the same time and do not see each other's reply in that round, so one answer does not steer the rest.
- **A summary you can check.** "⋯" next to a point shows the members' own words. A quote is marked as checked only if it really appears in that answer.
- **A way to dig deeper.** Ask the same members about one point, or have them answer as a sceptic, a newcomer and a pragmatist.
- **Your own accounts.** It uses the command line tools (CLIs) you have already installed and signed in to, models added through an API, or both in one round. 404Human itself has no account.
- **Kept on your computer.** Conversations are stored in the program's own folder. Your questions are sent to the model services you choose; see [PRIVACY.md](PRIVACY.md).
- **Three languages.** English, Traditional Chinese and Simplified Chinese.

You could open three chat windows instead. 404Human saves the copying, keeps the first answers independent and helps you trace a conclusion back to them. For a quick fact, one model is enough.

This is a beta for Windows, free and open source.

## Questions worth asking several minds

404Human is at its best when there is no single right answer. Try things like:

- "I'm choosing between a job offer with higher pay and one with better work-life balance. What should I weigh, and what might I be missing?"
- "Review this plan and tell me where it is most likely to fail."
- "Explain this topic three ways, then point out where the explanations disagree."

The interesting part is rarely the average answer. It is the point only one model raised, and the assumption all of them shared.

## Get started

### 1. Set up at least two models

404Human contains no models. The simplest way is to install and sign in to at least two of these CLIs first. If you have an API key, or run Ollama on your computer, that can stand in for a CLI: see [Adding a model through an API](#adding-a-model-through-an-api).

| CLI | Install | Sign in |
|---|---|---|
| Codex | [Official guide](https://learn.chatgpt.com/docs/codex/cli) | Run `codex` in a terminal and choose to sign in with ChatGPT |
| Claude Code | [Official guide](https://code.claude.com/docs/en/setup) | Run `claude` in a terminal and follow the browser |
| Antigravity | [Official guide](https://antigravity.google/docs/cli/install/) | Run `agy login` in a terminal |

Access and usage limits depend on your account and plan with each service.

### 2. Download and open

1. Download `404Human-…-beta.zip` from [Releases](../../releases), not "Source code".
2. Extract the whole folder somewhere you can write to, such as Documents. Do not run it from inside the zip.
3. Double-click `Start.cmd`. Node.js is included.
4. The first screen checks the three CLIs and shows which still need installing or signing in. Restart 404Human to find a CLI you have just installed.

No CLI ready yet? Choose "Offline demo" at the bottom right of the message box to look around.

### 3. Ask your first question

1. Leave "Compare" selected, type a question with no single right answer, such as "Should I start a personal blog or a newsletter to share what I learn about photography?", and press Enter.
2. The members answer at the same time, side by side. Read them yourself first, then see the Lead's summary of where they agree and differ below.
3. If you doubt a point, choose "⋯" next to it to see the members' own words or to ask about it.
4. Choose "Save" on anything useful. You will find it under "Saved ideas" on the left.

Answers are usually more useful when you include your situation and limits, such as budget, time and what you have already tried.

### Requirements and safety

You need 64-bit Windows. Microsoft Edge is recommended. So far this has been tested on one Windows 11 computer only; Windows 10 and other computers are unconfirmed, and reports are welcome.

The program is not digitally signed, so Windows may show "Windows protected your PC". Make sure the file comes from a source you trust before running it. Each release lists a SHA-256 value you can check.

## Language

Use the menu at the top right to choose English, Traditional Chinese or Simplified Chinese. It changes the interface and the language members reply in. The first start follows Windows. Earlier messages stay as they were written.

## Modes

| Mode | Good for | Usual number of calls |
|---|---|---|
| Compare (default) | Finding agreement, differences and gaps | Members plus 1 |
| Quick answer | Simple questions | 1 to 3 |
| Research, Creative | The Lead divides the work and members build on each other | Up to 6 |
| Discussion | General conversation | Up to 6 |
| Auto | Picks a mode from your question | Varies |

"Check the web" works in Compare and Research and is off by default. If a reply in Compare is hidden because its format was wrong, that member is asked once more, which uses 1 extra call.

## Adding a model through an API

API members and CLI members can answer in the same round, and an API member can also be the Lead.

1. Choose "CLI and API" on the left, then "Add API connection".
2. Pick a service. OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter and Ollama are filled in for you. For anything else choose "Other" and enter its address; it must accept the OpenAI-compatible or the Anthropic format.
3. Paste your key and choose "Check connection and load models". Pick a model, or type its ID.
4. Save. The new member joins the current conversation if there is room. To use it in another conversation, choose "Members" on the left, then "Add member", and pick this connection.

**Choosing what may be called.** At the top of "CLI and API" you can allow both, CLIs only or APIs only. It applies to every conversation. A source that is off is never called; its members stay on the list. If the Lead comes from that source, another one stands in until you turn it back on.

Good to know:
- The API service charges for what you use, separately from any ChatGPT or Claude subscription. Set a spending limit with the service if it offers one.
- API members do not search the web, even in a "Check the web" round.
- They receive images only if you mark the model as able to see them.
- The key is encrypted with your Windows account. It is not part of a backup, so enter it again on another computer or after changing the address.

## After a comparison

- **See the words behind a point**: choose "⋯" next to any point. The summary quotes its sources, and the program shows a quote as checked only if it really appears in that member's answer. Without a quote it falls back to text matching, which may miss or be inexact. A checked quote proves the member said it, not that it proves the point.
- **Ask about this**: the same members each take a position on that one point and say what would change their mind. It fills the message box first and uses quota only when you send.
- **Viewpoints**: members answer as a sceptic, a newcomer and a pragmatist, rotated each round. Useful when you suspect they all think alike.
- **Saved ideas**: choose "Save" on any reply, or select part of it first. Add your own thoughts, search across conversations, and export as Markdown.

## Accounts and quota

For CLI members, 404Human only starts the official CLIs that you installed and signed in to. It uses your own account and quota, and never reads, stores or forwards your sign-in details. Usage counts under each service's own plan. API members are separate: they use the key you enter, and the API service bills you by use.

Each service has its own terms about other programs calling its CLI, and they may change. Please check them before use.

404Human is an independent project. It is not affiliated with or endorsed by OpenAI, Anthropic or Google. Codex, Claude Code and Antigravity are trademarks of their owners and are named only to describe compatibility and which tools helped build it.

## Known limits

- Models can be wrong, and can be wrong together. Agreement is not proof.
- Windows only.
- One round at a time.
- API connections are new and have been tested against a simulated service only, not yet against each real one.
- Antigravity thinks for a while before text appears. A lower effort level in the model settings can help.
- Voice input comes from the browser, which may send audio to a recognition service.
- The file picker window is in English in every language.

## Stop, back up and remove

- Stop the local service from "?" at the top right. Closing the window alone leaves it running.
- After stopping it, open `Manage.cmd` to back up, restore or import data from an older version.
- To remove it, stop the service and delete the folder. Conversations are in its `data` folder and cannot be recovered once deleted.

See [PRIVACY.md](PRIVACY.md) for privacy and [THIRD-PARTY.md](THIRD-PARTY.md) for third-party components.

## Reporting a problem

Open an [issue](../../issues/new/choose) in English or Chinese. Say which Windows version and CLI versions you use and what you saw. Hidden replies are kept in `data\hidden` and may contain drafts or private notes, so read them before sharing anything.

Reports that it works are just as useful. These are the gaps right now:
- Windows 10, and any computer other than the one it was built on
- A real answer through each API service, including Ollama
- English wording that sounds odd to a native speaker

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to report a problem or send a change.

## Building from source

The source has no npm dependencies. With Node.js 24 or newer:

```powershell
npm start
```

It opens by itself. If it does not, go to `http://127.0.0.1:40428`. To run the tests:

```powershell
npm test
```

`scripts/package.mjs` builds the launcher and the portable zip on Windows. The interface text is written in Traditional Chinese in the code; `app/public/en.js` holds the English and `app/public/hans.js` converts to Simplified.

## How it was made

The maintainer decides what 404Human should do and builds it with help from models by OpenAI, Anthropic and Google, used through Codex, Claude Code and Antigravity.

## Licence

MIT. See [LICENSE](LICENSE).
