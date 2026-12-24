# Privacy

**English** · [繁體中文](PRIVACY.zh-Hant.md) · [简体中文](PRIVACY.zh-Hans.md)

404Human has no server of its own, no accounts and no usage statistics.

**Stays on your computer**
- Conversations, role notes, memory and settings are stored unencrypted in the program's `data` folder. Anyone who can read that folder can read them.
- When a reply is hidden because its format was wrong, up to 5 originals are kept in `data\hidden` to help find the cause. They may contain model drafts or private notes. The program never uploads them, and you can delete them from "?" at the top right. Read them before you report a problem.
- The local service only accepts connections from this computer.

**Leaves your computer**
- Your question, recent conversation, attachments, and related notes and memory are given to the CLIs taking part, which send them to their own services. How they are stored and used depends on each service's policy.
- With "Check the web" on, search terms go to each CLI's search service. Members using the web are not given role notes or long-term memory.
- Audio from voice input may be sent by the browser to a recognition service. 404Human does not store recordings.

**Limits on tools**
- Members cannot read or write your files or run commands. This is enforced with CLI options, so the actual effect still depends on each CLI.
- Antigravity has no option to turn off its built-in search. When "Check the web" is off, it is only told in text not to use it.
- "Project files" handles only files you choose yourself, and shows the difference before writing.

Do not enter passwords, keys, identity numbers or anything that must not be shared.
