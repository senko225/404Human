# Privacy

**English** · [繁體中文](PRIVACY.zh-Hant.md) · [简体中文](PRIVACY.zh-Hans.md)

404Human has no server of its own, no accounts and no usage statistics.

**Stays on your computer**
- Conversations, role notes, memory and settings are stored unencrypted in the program's `data` folder. Anyone who can read that folder can read them.
- When a reply is hidden because its format was wrong, up to 5 originals are kept in `data\hidden` to help find the cause. They may contain model drafts or private notes. The program never uploads them, and you can delete them from "?" at the top right. Read them before you report a problem.
- API keys are kept in `data\keys.json`, encrypted for your Windows account. They are not in backups, and are never shown again or sent anywhere except the address you entered. Other programs running under your Windows account could still decrypt them. Removing a connection deletes its key.
- The local service only accepts connections from this computer.
- The "Install" button runs winget, which downloads the official package from its publisher. The "Sign in" button opens the CLI's own sign-in. 404Human does not see what you enter there.

**Leaves your computer**
- For API members, 404Human sends the same content directly to the address you entered, with your key. Images are sent only if you marked the model as able to see them.
- Your question, recent conversation, attachments, and related notes and memory are given to the CLIs taking part, which send them to their own services. How they are stored and used depends on each service's policy.
- With "Check the web" on, search terms go to each CLI's search service. In such a round members, including API members that do not search, are not given role notes or long-term memory.
- Audio from voice input may be sent by the browser to a recognition service. 404Human does not store recordings.

**Limits on tools**
- In chat, members cannot read or write your files or run commands. This is enforced with CLI options, so the actual effect still depends on each CLI.
- Antigravity has no option to turn off its built-in search. When "Check the web" is off, it is only told in text not to use it.
- "Project files" handles only files you choose yourself, and shows the difference before writing.
- "Work mode" is separate and only starts when you choose a folder. The member may read every file in it; what it reads goes to its service. Changes are made in the folder itself. The earlier versions, the steps and the answers are kept in `data\work` until you delete the task.
- In work mode, a Claude Code command that you allow is not isolated and can reach other files and the network. Codex runs its commands in isolation. With web access on, search terms go to the member's service.
- "Development tasks" is separate and only starts when you choose a project. The member making changes works in a copy under `data\dev` and may read everything in it; what it reads goes to its service. The reviewer is sent the difference and the test output. Your project is changed only when you press "Apply to project".
- Tests, and commands run by Codex or Antigravity, run in the isolation of Codex or Antigravity, which blocked outside files and the network when tested. Copies stay until you delete the task.

Do not type passwords, keys, identity numbers or anything that must not be shared into a conversation.
