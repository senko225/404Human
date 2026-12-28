# 404Human

**English** · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

[![Latest release](https://img.shields.io/github/v/release/senko225/404Human?include_prereleases&label=release)](../../releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Platform: Windows](https://img.shields.io/badge/platform-Windows%2064--bit-lightgrey.svg)](#requirements-and-safety) [![Tests](https://github.com/senko225/404Human/actions/workflows/test.yml/badge.svg?branch=main)](../../actions/workflows/test.yml)

**AI competes. AI collaborates. Humans decide.**

404Human brings Codex, Claude Code, Antigravity and API models into one open-source workspace for Windows. Let models compete with independent proposals, challenge each other’s assumptions or divide up a review. You choose who takes part and which ideas to keep.

Use your existing CLI accounts, API keys or a local model through Ollama. Try the **Offline demo** without connecting a model or using quota.

**[Download for Windows](../../releases)** · [Get started](#get-started) · [Feedback and support](https://github.com/senko225/404Human/issues/new/choose) · [Ask a question](https://github.com/senko225/404Human/discussions/categories/q-a)

![Three models answering the same question side by side](docs/compare-en.png)

Below the answers, the Lead sums up what they share, where they differ, what only one of them noticed and what they may all have missed:

![The conclusion of that round](docs/conclusion-en.png)

*Both pictures show the same real round with the three CLIs, not a mock-up.*

## How the team works

Imagine you have one weekend to ship a beta. Should you build a new feature or fix the setup flow? Try the same decision in three modes.

| Goal | Mode | Try asking |
| --- | --- | --- |
| Compare competing plans | **Compare** | “Pick one change we can ship in two days. How would we know it worked?” |
| Challenge an assumption | **Discussion** | “Which assumption in the leading proposal is weakest? Ask its author how to test it.” |
| Split the work | **Research** | “Have one member estimate effort, another look for risks and a third propose a user test.” |

In **Compare**, members answer independently before the Lead sees their replies. Choose **⋯** beside a conclusion to inspect the original wording or ask what would change each member’s mind. In **Discussion**, members can respond to earlier replies and mention each other. In **Research** and **Creative**, the Lead can assign different parts of the question to different members.

**Review a specific edit.** Select a passage in a project file. One member proposes a replacement and one or two others review it. If it passes, inspect the changes and decide whether to apply them. Use the task board to track work and record what you verified. Save useful ideas and keep role notes for later conversations.

**Plan your usage.** A three-member comparison usually takes four calls, including the Lead’s summary. For a small question, try Quick answer. See [Modes](#modes) for call counts. Actual usage and fees depend on the provider and the length of each exchange.

404Human is free, with no separate account. Conversations stay in the app folder. Your chosen model services receive the prompts you send. See [Privacy](PRIVACY.md).

## Get started

### 1. Set up at least two models

404Human contains no models. The simplest way is to use at least two of these CLIs. Step 2 below can install them and open their sign-in for you, so you can also start there. If you have an API key, or run Ollama on your computer, that can stand in for a CLI: see [Adding a model through an API](#adding-a-model-through-an-api).

| CLI | Install it yourself | Sign in yourself |
|---|---|---|
| Codex | [Official guide](https://learn.chatgpt.com/docs/codex/cli) | Run `codex` in a terminal and choose to sign in with ChatGPT |
| Claude Code | [Official guide](https://code.claude.com/docs/en/setup) | Run `claude` in a terminal and follow the browser |
| Antigravity | [Official guide](https://antigravity.google/docs/cli/install/) | Run `agy login` in a terminal |

Access and usage limits depend on your account and plan with each service.

### 2. Download and open

**Installer**: download `404Human-Setup-…-beta.exe` from [Releases](../../releases) and open it. It installs for your Windows account only, needs no administrator rights, and adds a Start menu entry and, if you like, a desktop shortcut.

**Portable**: download `404Human-…-beta.zip` instead, not "Source code". Extract the whole folder somewhere you can write to, such as Documents, and double-click `Start.cmd`.

Node.js is included in both.

The first screen checks the three CLIs. Choose "Install" or "Sign in" next to one that is not ready: a window opens, and the check runs again when it closes. Installing uses the official package through winget, which comes with Windows. Signing in happens in the CLI's own window and your browser. You can find the same buttons later under "CLI and API" on the left.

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

## Work mode

Choose a folder under **Work mode**, say what you need, and let one Claude Code or Codex member do it: read files (PDFs included), change files, run commands, look things up. You see each step as it happens. Afterwards you can give the next step or let another member take over.

| Permission | What it allows |
|---|---|
| Read only | Reading files in the folder |
| Ask each time (default) | Asks you before changing files or running commands |
| Automatic in the folder | Changes files in the folder directly and asks before other risky steps |

- Changes are made in your folder itself. It is backed up first, every change is listed afterwards, and you can undo them. Changes outside the folder and other effects of commands cannot be undone.
- Codex runs commands in isolation, without network access or access to files outside the folder. Claude Code cannot isolate commands on Windows, so it asks you about every one. Refuse a command you do not understand.
- Web access is off by default. If a question is not answered for 30 minutes, the task stops.
- Folders with more than 5,000 files or 300 MB cannot be backed up and are read only. The backup leaves out `.git` and downloaded packages such as `node_modules`.

## Development tasks

Choose a Git project under **Development tasks** and say what you need. 404Human then:

1. makes a copy of the last commit, so your own files are not touched,
2. runs your test command once to see where things stand,
3. lets one CLI member make the change in the copy,
4. runs the tests again itself, without network access,
5. asks a member from another provider to review the difference, and sends it back for another attempt if needed.

You see the test output, the review and the full difference. Nothing reaches your project until you press **Apply to project**, and you can undo it. 404Human never commits or pushes for you.

- You need [Git for Windows](https://git-scm.com/downloads/win) and a project with at least one commit. Changes you have not committed are not in the copy.
- Running tests, and letting Codex make changes, relies on the isolation built into Codex on recent versions of Windows 11. Without it no tests are run, and you decide from the difference and the review.
- Claude Code only edits files, because its commands cannot be isolated on Windows. API members can review.
- One task runs at a time. It usually uses more quota than a chat round.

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

- **See the words behind a point.** Choose “⋯” to inspect the original replies. A checked quote indicates a text match. Matching can ignore punctuation, so double-check numbers, signs and context before relying on a conclusion. When a direct match is unavailable, the app may suggest a similar passage.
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
- Work mode is new, has been tried on one Windows 11 computer, and cannot control a browser yet. Codex needs pdftotext on the computer to read PDFs, so give PDFs to Claude Code.
- Development tasks are new and have been tried on small projects on one Windows 11 computer. Tests that need the network do not work, and submodules and Git LFS files are not copied.
- API connections are new and have been tested against a simulated service only, not yet against each real one.
- Antigravity thinks for a while before text appears. A lower effort level in the model settings can help.
- Voice input comes from the browser, which may send audio to a recognition service.
- The file picker window is in English in every language.

## Stop, back up and remove

- The service stops by itself a few seconds after you close the last window; a round in progress finishes first. To keep it running in the background, open "?" at the top right and clear the option there. You can also stop it from the same place.
- After stopping it, open `Manage.cmd`, or "404Human Data" in the Start menu, to back up, restore or import data. To move from the portable version to the installed one, back up in the old one and restore in the new one.
- To remove the installed version, use Installed apps in Windows Settings. It asks whether to keep your conversations. To remove the portable version, stop the service and delete the folder.
- Conversations are in the `data` folder inside the program folder and cannot be recovered once deleted. To upgrade the installed version, run the new installer; your data is kept.

See [PRIVACY.md](PRIVACY.md) for privacy and [THIRD-PARTY.md](THIRD-PARTY.md) for third-party components.

## Reporting a problem

**[Report a bug](https://github.com/senko225/404Human/issues/new?template=report.yml) · [Model compatibility](https://github.com/senko225/404Human/issues/new?template=compatibility.yml) · [Suggest a feature](https://github.com/senko225/404Human/issues/new?template=feature.yml) · [Share a successful test](https://github.com/senko225/404Human/issues/new?template=test.yml)**

[Ask a question](https://github.com/senko225/404Human/discussions/categories/q-a) · [GitHub Discussions](https://github.com/senko225/404Human/discussions)

These pages are public. Remove API keys, account details and private conversations from text and screenshots.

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

`scripts/package.mjs` builds the launcher, the portable zip and the installer on Windows. The interface text is written in Traditional Chinese in the code; `app/public/en.js` holds the English and `app/public/hans.js` converts to Simplified.

## Roadmap

We’re exploring structured debates with rebuttals, routing tasks by model capabilities and available budget, and letting the Lead split a development task between several members. These are future directions beyond the current beta.

## How it was made

The maintainer decides what 404Human should do and builds it with help from models by OpenAI, Anthropic and Google, used through Codex, Claude Code and Antigravity.

## Licence

MIT. See [LICENSE](LICENSE).
