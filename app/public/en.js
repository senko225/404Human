/* English for the program's own text: Traditional Chinese, a tab, English. See i18n.js for "~". */
const english=Object.fromEntries(String.raw`
主管	Lead
你	You
系統	System
使用者	User
成員	Member
整理	Summary
對照	Compare
自由討論	Discussion
快速回答	Quick answer
研究	Research
創意	Creative
自動	Auto
追問	Follow-up
· 聯網	· web
對照 · 不同視角	Compare · viewpoints
單一成員	One member
自動→	Auto → 
對照模式由最多 3 位成員同時各自作答	In Compare, up to 3 members answer separately at the same time
快速回答模式固定依序單路執行	Quick answer always runs one call at a time
每批最多 2 位成員同時回覆	Up to 2 members reply at the same time
追問 · 成員各自表態，並說明什麼會讓他們改變看法 · 通常	Follow-up · each member takes a position and says what would change their mind · usually
對照 · 成員從不同視角作答，每輪輪換 · 通常	Compare · members answer from different viewpoints, rotated each round · usually
對照 · 成員同時各自作答，再整理共識、分歧與遺漏 · 通常	Compare · members answer separately, then agreement, differences and gaps are summarised · usually
次呼叫	calls
· 聯網成員不讀取私人備註與長期記憶	· members using the web do not get private notes or memory
快速回答 · 1 位成員，點名多位時只由他們回覆 · 每輪最多 6 次呼叫	Quick answer · 1 member, or only those you mention · up to 6 calls per round
自動模式 · 依問題自動挑選模式與依序／平行 · 每輪最多 6 次呼叫	Auto · picks the mode and order from your question · up to 6 calls per round
平行協作（同批最多 2 位）	in parallel (up to 2 at a time)
依序協作	one after another
· 每輪最多 6 次呼叫	· up to 6 calls per round
請等本機服務重新連線後再試。	Wait for the local service to reconnect, then try again.
無法確認送出結果，請先查看對話再決定是否重送。	Could not confirm whether it was sent. Check the conversation before sending again.
連線失敗，請確認本機服務。	Connection failed. Check that the local service is running.
本輪結論	Conclusion
補充	Addition
分工	Plan
平行回覆中	are replying in parallel
主管正在整合	The Lead is summarising
主管正在分析	The Lead is planning
團隊	Team
正在重試	is retrying
正在補充	is adding to it
正在回覆	is replying
示範已暫停	Demo paused
暫停派工，當前回覆可能繼續	Paused. Replies already started may finish.
· 還有	·
位待回覆	still to reply
繼續	Resume
暫停	Pause
停止	Stop
專案	Project
工作區	Workspace
在線	Online
新增對話	New conversation
搜尋對話	Search
管理專案 ·	Manage project ·
已移除的專案 ·	Removed projects ·
專案檔案	Project files
任務看板	Task board
· 中斷	· interrupted
記憶中心	Memory
待確認	to confirm
想法收藏	Saved ideas
角色記憶	Role notes
匯出對話	Export conversation
預設	default
模型與投入程度	Model and effort
主管使用的模型	Model the Lead uses
協作成員 ·	Members ·
發言進度	Progress
已回覆	Replied
次	~
收起團隊	Close team panel
協調中	Coordinating
全域主管 · 跨專案記憶	Shared by all projects
回覆中	Replying
等待回覆	Waiting
未偵測到	Not found
待命	Ready
已用	Used
· 重試	· retry
取消這項工作	Cancel this task
取消	Cancel
的工作	~’s task
等待新任務	Waiting for a question
其他頻道正在討論	Another conversation is active
查看	Open
離線示範 · 不使用額度	Offline demo · uses no quota
插話會結束本輪，再開始新一輪	Sending now ends this round and starts a new one
平行協作（同批最多 2 位）· 每輪最多 6 次呼叫	In parallel (up to 2 at a time) · up to 6 calls per round
真實 CLI · 依序協作 · 每輪最多 6 次呼叫	Real CLIs · one after another · up to 6 calls per round
上輪工作中斷	The last round was interrupted
處理中斷	Resolve
回覆已收齊	All replies are in
查看與驗收	Review
本輪未完整 · 剩餘	Round incomplete · you still have
查看與重試	View and retry
修改	Editing
審查	Reviewing
中止	Stop
則新訊息	new
回到最新	Jump to latest
，回到最新	, jump to latest
重試	Retry
已暫停	Paused
已暫停派工，等待繼續…	Paused. Waiting to resume…
正在等待模型回覆…	Waiting for the model…
待派工：	Up next: 
可以使用	Ready
需要登入	Sign-in needed
尚未安裝	Not installed
無法確認登入狀態	Could not check sign-in
官方說明	Official guide
已有	~
個模型可用，可以直接開始。	models are ready. You can start now.
目前只有 1 個模型可用，對照至少需要 2 個。	Only 1 model is ready. Compare needs at least 2.
先準備好至少 2 個模型。	Get at least 2 models ready first.
按「安裝」會開啟視窗，用 Windows 內建的 winget 下載官方套件。按「登入」會開啟該 CLI 自己的登入流程。404Human 不會讀取或保存你的帳號與密碼。	Install opens a window that downloads the official package with winget, which comes with Windows. Sign in opens the CLI’s own sign-in. 404Human never reads or stores your account or password.
安裝	Install
登入	Sign in
安裝視窗已開啟，完成後會自動重新檢查。	The install window is open. This is checked again when it finishes.
登入視窗已開啟，完成後會自動重新檢查。	The sign-in window is open. This is checked again when it finishes.
這台電腦沒有 winget，請改用官方說明安裝。	This computer does not have winget. Please follow the official guide instead.
還沒有找到這個 CLI，請先安裝。	This CLI was not found. Install it first.
這個 CLI 的視窗已經開啟，請先完成或關閉它。	A window for this CLI is already open. Finish or close it first.
關閉所有視窗後，一起停止本機服務	Stop the service when all windows are closed
進行中的討論會先完成。取消勾選，服務就會留在背景。	A round in progress finishes first. Clear this to keep the service running in the background.
重新檢查	Check again
檢查中…	Checking…
回覆	Reply
從這則訊息建立分支	Branch from this message
分支	Branch
示範	Demo
編輯並重新生成	Edit and ask again
編輯	Edit
收藏這則訊息，或先選取其中一段再按	Save this message, or select part of it first
收藏	Save
已載入	Used
筆記憶	memory item(s)
找不到符合的訊息	No matching messages
試試其他關鍵字，或清除搜尋回到對話。	Try other words, or clear the search to return.
清除搜尋	Clear search
一個問題，幾種想法	One question, several minds
查看團隊設定	View team settings
位成員	members
請先停止語音輸入，確認文字後再送出。	Stop voice input and check the text before sending.
附件處理中	Processing attachments
請輸入希望 AI 如何處理附件。	Say what the models should do with the attachments.
這一輪會將	This round shares
個附件提供給參與的 CLI。圖片只傳給 Codex 和 Claude Code，Antigravity 可看到群組文字。附件檔名及討論會留在本機，請確認沒有敏感內容。	attachment(s) with the CLIs taking part. Images go only to Codex and Claude Code; Antigravity sees the group text. File names and the discussion stay on this computer. Check that nothing sensitive is included.
協作模式：	Mode: 
成員會同時各自作答，再由主管使用的模型整理，每輪最多 6 次呼叫。	~ Members answer separately at the same time, then the Lead’s model summarises. Up to 6 calls per round. ~
本次採用平行協作（同批最多 2 位成員，每輪最多 6 次呼叫）。	~ Up to 2 members work at the same time, with up to 6 calls per round. ~
每輪最多 6 次呼叫。	~ Up to 6 calls per round. ~
成員會使用網頁搜尋，搜尋詞會送到各 CLI 的搜尋服務。請勿在本對話放入機密。	Members will search the web, and their search terms go to each CLI’s search service. Keep secrets out of this conversation.
停止本輪並插話？	Stop this round and send?
開始真實協作？	Send to real models?
公開內容會送至參與的 CLI 所屬服務，使用現有登入及帳戶額度。主管會參考歷史與備註。	What you write goes to the services behind the CLIs taking part, using your own sign-in and quota. The Lead also uses history and notes. ~
停止並發送	Stop and send
確認發送	Send
重新命名	Rename
移除專案	Remove project
移除「	Remove “
」？	”?
這個專案的	All
個對話將從側欄和對話搜尋中移除。可從「已移除的專案」還原。原始檔案與全域記憶會保留。	conversation(s) in this project will leave the sidebar and search. You can restore them from “Removed projects”. Your files and shared memory are kept.
這是最後一個專案，移除後會開啟新的空白專案。	This is the last project, so a new empty one will open.
確認移除	Remove
已移除，可從側欄還原	Removed. You can restore it from the sidebar.
已移除的專案	Removed projects
個對話	conversation(s)
還原	Restore
切換專案	Switch project
新增專案	New project
例如：先列出風險，再安排分工。	For example: list the risks first, then assign the work.
儲存	Save
全域主管 · 所有專案共用，切換模型仍保留。主管另會搜尋跨專案公開紀錄。此處只編輯固定偏好，清空不會刪除聊天紀錄。	The Lead is shared by all projects and keeps these notes when its model changes. It can also search messages across projects. This only edits standing preferences; clearing it does not delete any chat.
成員備註只用於本頻道的這位成員。請勿填入密碼。	Used only for this member in this conversation. Do not enter passwords.
（示範）	 (demo)
指名發言	Mention a member
如何縮短 Blender 渲染時間，同時保留畫質？	How can I cut Blender render time without losing quality?
：每位成員同時各自作答，彼此看不到，最後整理共同看法、分歧、只有一人想到的重點，以及可能都漏掉的地方。	: members answer at the same time without seeing each other. The summary then shows where they agree, where they differ, what only one of them noticed, and what they may all have missed.
結論裡的「⋯」	“⋯” in a conclusion
：查看成員的原話、追問這一點，或收藏。追問時成員會各自表態，並說明什麼會讓他們改變看法。	: see what members actually said, ask about that point, or save it. In a follow-up each member takes a position and says what would change their mind.
不同視角	Viewpoints
：讓成員分別以反對者、新手、務實的人作答，每輪輪換。	: members answer as a sceptic, a newcomer and a pragmatist, rotated each round.
其他模式	Other modes
：快速回答由一位成員處理；研究和創意會由主管分工；自由討論可互相回應。對照與研究可開啟聯網查證。每輪最多 6 次呼叫。	: Quick answer uses one member. In Research and Creative the Lead divides the work. In Discussion members can respond to each other. Compare and Research can check the web. Up to 6 calls per round.
用 @ 指定成員。只指定一位時，由他直接回答。	Use @ to choose members. If you name only one, that member simply answers.
按 Enter 發送，Shift + Enter 換行。停止會終止當前的 CLI，已送出的請求仍可能計入額度。	Press Enter to send, Shift + Enter for a new line. Stop ends the running CLIs, but requests already sent may still count towards your quota.
模型可能出錯，重要資訊請自行查證。對話存在這台電腦，提問內容會送到參與的 CLI 所屬服務。	Models can be wrong, so check anything important. Conversations are stored on this computer, and what you ask is sent to the services behind the CLIs taking part.
本機服務	Local service
要備份或還原，先停止本機服務，再開啟「404Human 資料管理」。	To back up or restore, stop the service first, then open Manage.cmd.
有	~
份被隱藏的回覆保留在這台電腦，供查明原因，可能包含草稿或私人備註。位置：程式資料夾的 data\hidden	hidden reply file(s) are kept on this computer to help find the cause. They may contain drafts or private notes. Location: data\hidden in the program folder
刪除被隱藏的回覆	Delete hidden replies
停止本機服務	Stop local service
已刪除。	Deleted.
停止本機服務？	Stop the local service?
所有視窗都會中斷連線，紀錄仍會保存。	All windows will disconnect. Your conversations are kept.
確認停止	Stop
服務已停止。請先重新啟動 404Human，再按重新連線。	The service has stopped. Start 404Human again, then choose Reconnect.
還原專案	Restore project
重新命名專案	Rename project
專案名稱	Project name
若已有同名專案，可改用新名稱還原。	If the name is taken, restore it under a new one.
確認還原	Restore
專案已還原	Project restored
已更新專案名稱	Project renamed
請輸入名稱	Enter a name
已有同名專案	That name is already used
名稱	Name
建立	Create
等待本機連線	Waiting for the local connection
請先停止聽寫	Stop dictation first
正在送出	Sending
傳送	Send
已停止	Stopped
連線中斷	Disconnected
重新連線	Reconnect
本機服務已停止	The local service has stopped
尚未連上 404Human	Not connected to 404Human
請確認本機服務已啟動。	Check that the local service is running.
重新連線中	Reconnecting
連線中	Connecting
連線中…	Connecting…
正在重新連線，草稿仍在此視窗。	Reconnecting. Your draft is still in this window.
正在重新連接本機服務…	Reconnecting to the local service…
連線中斷，正在自動重試。草稿仍在此視窗，請勿重新整理。	Disconnected. Retrying automatically. Your draft is still here, so do not reload.
連線失敗，正在自動重試。	Connection failed. Retrying automatically.
無法讀取最新資料，正在自動重試。	Could not read the latest data. Retrying automatically.
本機已連線	Connected
已重新連線	Reconnected
預設成員 · 所有專案	Built-in member · all projects
未顯示的成員 ·	Unlisted member ·
可能來自已封存專案，保留勾選可維持授權	May belong to a removed project. Keep it ticked to keep its access.
僅主管	Lead only
主管與	The Lead and
已鎖定	Locked
查看來源	View source
解鎖	Unlock
鎖定	Lock
封存	Archive
版本	Version
永久刪除	Delete for good
這裡還沒有符合條件的記憶。	No matching memory yet.
搜尋記憶或來源	Search memory or source
所有分類	All categories
已封存	Archived
新增記憶	Add memory
全域主管可跨專案使用。核心及鎖定記憶優先載入。	The Lead can use these in every project. Core and locked items load first.
其他對話	Other conversation
編輯記憶	Edit memory
記憶分類	Category
記憶內容	Memory text
例如：專案報告請先列出測試結果。	For example: put test results first in project reports.
允許哪些成員一同讀取？	Which members may also read this?
主管可讀取。勾選後，同一身分在其他分支也可使用。取消勾選並儲存即可撤回。	The Lead can always read it. A ticked member can also use it in other branches. Untick and save to withdraw access.
儲存記憶	Save memory
偏好	Preference
核心	Core
經驗	Lesson
事件	Event
工作	Task
位成員可讀取	member(s) can read this
僅主管可讀取	Only the Lead can read this
· 將撤回	· will withdraw access from
的權限	~
無法確認結果，請重新開啟記憶中心檢查。	Could not confirm the result. Reopen Memory to check.
待確認 ·	To confirm ·
接受為新記憶	Accept as new
略過	Skip
比較並取代	Compare and replace
確認後只提供給主管，既有記憶不會被覆寫。選擇取代會同時封存指定的舊記憶。	Accepted items go only to the Lead, and nothing is overwritten. Replacing also archives the old item you choose.
找不到原始訊息	Original message not found
記憶來源	Memory source
· 使用者	· you
回到記憶中心	Back to Memory
其他成員	Another member
公開紀錄 ·	Message ·
原始版本已變更或封存。	The original version was changed or archived.
原始訊息已變更。	The original message has changed.
本次載入的記憶	Memory used here
這些資料曾送給此角色參考，不代表模型採用了每一筆。近期對話與私人備註另計。	These were given to this role for reference. The model may not have used all of them. Recent messages and private notes are not listed.
跨專案搜尋	Search all projects
搜尋記憶與公開對話	Search memory and messages
搜尋	Search
包含未封存的記憶與真實聊天，不含離線示範。最多顯示 40 筆。	Covers active memory and real chats, not the offline demo. Shows up to 40 results.
找不到符合的紀錄。	Nothing found.
原文	Before
目前	Now
· 已封存	· archived
· 鎖定	· locked
版本紀錄	Versions
目前 v	Current v
還原會建立新版本，只保留目前和舊版都授權的成員。升級前未保存的版本無法追溯。	Restoring creates a new version. Only members with access to both versions keep it. Versions from before an upgrade may be missing.
還原此內容	Restore this
尚無舊版。	No earlier versions.
還原至 v	Restore v
？	?
目前內容將保留為舊版。此操作不會恢復已撤銷的共享權限。	The current text is kept as an earlier version. Withdrawn access is not restored.
請重新開啟記憶中心	Reopen Memory
永久刪除記憶？	Delete this memory for good?
此筆記憶、所有版本與關聯的提取紀錄將從記憶庫移除，無法復原。原始聊天及備份仍會保留，聊天仍可被搜尋。	This item, all its versions and its capture record will be removed and cannot be recovered. Chats and backups are kept, and chats can still be searched.
輸入「永久刪除」	Type “Delete for good”
沒有可取代的記憶	Nothing to replace
已鎖定或已封存的項目不能被取代。	Locked or archived items cannot be replaced.
新記憶 ·	New ·
選擇要封存的舊記憶	Choose the old item to archive
僅封存選中的記憶，新記憶預設只提供給主管。若要保留兩筆，請回到待確認區選「接受為新記憶」。	Only the chosen item is archived, and the new one goes to the Lead only. To keep both, go back and choose “Accept as new”.
封存舊記憶並接受新記憶	Archive old and accept new
舊記憶 ·	Old ·
此頻道尚無工作。	No tasks in this conversation yet.
收到回覆不代表工作已驗證。只有你確認成果後才會寫入成功經驗。	A reply is not proof that something works. A lesson is saved only after you confirm the result.
此項目已重試，請查看下方重試結果。	Already retried. See the result below.
重試此任務（剩餘	Retry this task · calls left:
次）	~
· 主管調整	· adjusted by the Lead
· 重試自	· retry of
沒有可確認的回覆	No confirmed reply
本輪已達 6 次呼叫上限，無法再重試。	This round has used all 6 calls, so nothing more can be retried.
原附件已釋放，請重新附加後另開新輪。	The attachments were released. Attach them again in a new round.
目前團隊或模型設定與本輪不同，請先還原設定或另開新輪。	Team or model settings differ from this round. Restore them or start a new round.
本輪附件已釋放，請結束後重新附加。	The attachments were released. End this round and attach them again.
結束此輪	End this round
原設定 ·	Original settings ·
後續真實呼叫可能消耗額度。	~ Further real calls may use quota.
主管開啟	Lead on
主管關閉	Lead off
的結果未知，不會重送。	: result unknown, will not be sent again. ~
此為單項重試中斷，略過後將回到未完整狀態，不會自動派工。	This was a single retry. Skipping returns the round to incomplete and starts nothing.
略過後本輪無法記為成功。	If you skip it, the round cannot count as successful.
已完成步驟不會重送。	Finished steps are not sent again.
略過未知重試	Skip the unknown retry
略過未知步驟並繼續	Skip unknown steps and continue
繼續未執行的步驟	Continue with the remaining steps
呼叫次數：已用	Calls used:
次（剩餘	· left:
真實	Real
· 平行	· parallel
自動選擇依據：	Why this mode: 
驗收依據 ·	Evidence ·
驗收成果	Review the result
僅能重試最近未完整的一輪。	Only the latest incomplete round can be retried.
只能重試失敗或已取消的任務。	Only failed or cancelled tasks can be retried.
此任務已經重試，請查看最新結果。	This task was already retried. See the latest result.
本輪已達呼叫上限。	This round has reached its call limit.
確認重試任務	Retry this task?
· 原狀態：	· was: 
本輪已用	Used
次呼叫，目前剩餘	calls, left:
次（本次重試將使用 1 次，重試後剩餘	. This retry uses 1, leaving
次）。	~.
僅單獨重跑這項任務，不會重跑主管總結、不會因點名追加派工，也不會自動將整輪標記為完整。	Only this task runs again. The Lead’s summary is not redone, mentions start nothing new, and the round is not marked complete.
原失敗或取消紀錄會保留；若重試期間中斷，需由你手動略過或結束。	The original record is kept. If the retry is interrupted, you will need to skip or end it yourself.
我已確認單獨重試此任務，並了解上述限制	I want to retry only this task and understand the limits above
會使用現有 CLI 登入額度。	Uses quota from your signed-in CLI.
返回看板	Back to board
確認重試	Retry
請先勾選確認重試。	Tick the box to confirm first.
連線中斷，請重新開啟任務看板確認狀態。	Disconnected. Reopen the task board to check.
未通過	Not accepted
已通過	Accepted
驗收依據	Evidence
請填寫實際檢查結果，至少四個字元。	What did you check? At least four characters.
主管經驗	Lesson for the Lead
哪些做法已驗證有效？	What was shown to work?
我已親自確認成果	I checked the result myself
僅通過時新增一筆主管專用的經驗。驗收依據會保留在任務看板。	A lesson for the Lead is saved only when accepted. The evidence stays on the task board.
提交驗收	Submit
自第	From line
行開始 ·	·
行 →	lines →
行	lines
只有編碼或換行差異	Only encoding or line endings differ
選擇一個本機 UTF-8 文字或程式檔，最多 256 KiB。授權限本專案、此視窗與這個檔案，30 分鐘後失效。	Choose one local UTF-8 text or code file, up to 256 KiB. Access covers only this project, window and file, and ends after 30 minutes.
只有按下「同意送審」才會將選取文字交給 AI。每次寫入前，系統都會將原檔備份到本機資料庫。請勿選擇含密碼或金鑰的檔案。	Text goes to a model only when you choose “Send for review”. The original is backed up to the local database before every write. Do not choose files that contain passwords or keys.
選擇檔案	Choose file
換檔	Change file
解除授權	Remove access
編輯完整檔案。從回覆匯入會取代草稿，請先確認程式碼完整。	You are editing the whole file. Importing from a reply replaces the draft, so check that the code is complete.
從本頻道匯入程式碼區塊	Import a code block from this conversation
檔案草稿	File draft
重設草稿	Reset draft
協作修改選取範圍	Edit selection with members
預覽變更	Preview changes
本機備份 ·	Local backups ·
預覽還原	Preview restore
寫入	Will write
B。原始內容會先備份。其他程式若已修改檔案，這次寫入會取消。	B. The original is backed up first. If another program changed the file, this write is cancelled.
返回編輯	Back to editing
確認寫入	Write file
已清除本視窗的檔案授權與草稿。	File access and draft cleared from this window.
已寫入並核對內容	Written and verified
已新增一份本機備份。	A local backup was added.
回到檔案	Back to file
協作修改	Edit with members
請先在「協作成員」啟用至少兩個不同來源的成員。	Turn on members from at least two different sources under “Members” first.
請先完成或重設手動草稿，再選取原檔範圍。	Finish or reset your draft, then select part of the original file.
請在編輯區反白選取要修改的 1 到 4000 個字元。	Select 1 to 4000 characters to change.
協作修改與交叉審查	Edit and cross-review
請選擇不同 CLI 的成員。將傳送以下選取文字及需求，審查者也會收到修改提案。	Choose members from different CLIs. The selected text and your request will be sent. Reviewers also get the proposed change.
說明希望如何修改這段文字	How should this text change?
修改者	Editor
審查者	Reviewer
複審者	Second reviewer
不啟用	None
最多 2 次 CLI 呼叫	Up to 2 CLI calls
使用已登入的帳戶額度。CLI 及其服務可能保留紀錄，Antigravity 會以程序參數傳入提示。請勿傳送機密。所有審查通過後仍需你驗收才會寫入。	Uses quota from your signed-in accounts. CLIs and their services may keep records, and Antigravity receives the prompt as a process argument. Do not send secrets. Nothing is written until every review passes and you accept it.
我確認選取範圍及接收者	I confirm the selection and who receives it
同意送審	Send for review
對話已切換，請重新選擇成員。	The conversation changed. Choose the members again.
修改者與審查者必須使用不同的 CLI。	Editor and reviewers must use different CLIs.
正在交叉審查	Cross-review in progress
準備中…	Preparing…
關閉面板後仍可從聊天室中止。	You can still stop it from the conversation after closing this.
通過	Pass
需修改	Needs changes
未通過審查	Review not passed
未寫入檔案。修改提案	Nothing was written. Proposed change
驗收協作修改	Accept this change?
修改者 ·	Editor ·
｜ 版本	| version
我已核對差異並同意寫入此版本	I checked the difference and agree to write this version
驗收並寫入	Accept and write
已驗收並核對寫入	Accepted, written and verified
已建立原始備份。	The original was backed up.
最多	Up to
次 CLI 呼叫	CLI calls
這些成員使用相同 CLI，請調整人選。	These members share a CLI. Choose others.
CLI 預設	CLI default
上限	limit
關閉	Close
最低	Minimal
低	Low
中	Medium
高	High
特高	Extra high
最高	Maximum
超高 · 自動委派	Ultra · delegates on its own
長時間執行	Long-running
主管 ·	Lead ·
設定角色	Role to set
重新讀取清單	Reload list
模型	Model
官方模型 ID	Official model ID
自訂模型 ID	Custom model ID
預設投入程度	Default effort
主管調整上限	Highest effort the Lead may choose
待儲存 ·	Not saved ·
可切換角色，最後一起儲存。	You can switch roles and save everything together.
儲存中…	Saving…
個角色的設定	role setting(s)
的模型 ID 請以英文字母或數字開頭，並確認格式。	~: the model ID must start with a letter or number. Check its format.
由 CLI 決定投入程度。	The CLI decides the effort.
主管固定使用「	The Lead always uses “
主管可調整至「	The Lead may go up to “
」，直接 @ 時使用「	”. When you mention the member directly it uses “
固定使用「	Always uses “
」。選擇上限可授權主管調整。	”. Choose a limit to let the Lead adjust it.
」。	”.
固定預設，不調整	Always the default
暫時無法確認	Cannot confirm right now
無法確認原有等級，請重新讀取清單或改選模型。	The saved effort level could not be confirmed. Reload the list or choose another model.
全域主管 · 所有專案共用	Lead · shared by all projects
· 僅此對話	· this conversation only
正在讀取	Loading
只查詢清單，不送出對話。	Only the list is requested. No conversation is sent.
清單來自本機 CLI，實際權限與額度依供應商而定。	The list comes from your local CLI. Access and quota depend on the provider.
讀取失敗，可重新整理或使用預設與自訂 ID。	Could not load. Reload, or use the default or a custom ID.
使用 CLI 預設	Use the CLI default
自訂模型 ID…	Custom model ID…
請等服務重新連線，再儲存設定。	Wait for the service to reconnect, then save.
已儲存	Saved settings:
的設定	~
移除附件	Remove attachment
處理附件	Processing attachment
關閉附件提示	Dismiss
圖片預覽	Image preview
請選擇非空白檔案，檔名限 180 字元。	Choose a file that is not empty, with a name of up to 180 characters.
單張原圖上限 12 MB	Each original image can be up to 12 MB
無法解碼圖片，請確認檔案完整。	Could not read the image. Check that the file is complete.
圖片壓縮後仍過大，請縮小圖片。	The image is still too large after compression. Make it smaller.
支援 PNG、JPEG、WebP、UTF-8 文字、CSV、Markdown 和程式碼。	Supported: PNG, JPEG, WebP, UTF-8 text, CSV, Markdown and code.
文字附件合計上限 6000 字元	Text attachments can total up to 6000 characters
讀取失敗，請重新選取檔案。	Could not read it. Choose the file again.
請使用 UTF-8 純文字	Use plain UTF-8 text
無法讀取此文字檔	Could not read this text file
請稍候再加入附件	Wait a moment before adding attachments
每輪最多 4 個附件，請先移除部分檔案。	Up to 4 attachments per round. Remove some first.
文字合計上限 6000 字元，壓縮後圖片合計上限 4 MB。	Text can total 6000 characters, and compressed images 4 MB.
這批附件未加入。	None of these were added. ~
停止聽寫	Stop dictation
關閉語音提示	Dismiss
語音輸入	Voice input
正在完成聽寫…	Finishing dictation…
聽寫逾時，請檢查已保留的草稿。	Dictation timed out. Check the draft that was kept.
聽寫中斷，請檢查草稿。	Dictation stopped. Check your draft.
瀏覽器無法聽寫，請在輸入框按 Win + H。	This browser cannot dictate. Press Win + H in the text box.
無法啟動聽寫，請按 Win + H。	Dictation could not start. Press Win + H.
正在連接麥克風…	Connecting to the microphone…
連接逾時，請檢查麥克風權限後再試。	Timed out. Check microphone permission and try again.
正在聽寫 · 文字會加入草稿	Listening · text goes into your draft
辨識中 ·	Listening ·
請允許麥克風權限	Allow microphone access
找不到麥克風	No microphone found
未偵測到語音	No speech detected
語音服務連線失敗	Could not reach the speech service
聽寫無法使用	Dictation is unavailable
，也可按 Win + H。	. You can also press Win + H.
已達輸入上限，部分文字未加入。	Length limit reached. Some text was not added.
已加入草稿，請確認後再送出。	Added to your draft. Check it before sending.
未收到完整語音，請重試。	Speech was not received in full. Try again.
瀏覽器可能將音訊傳給語音辨識服務。404Human 不儲存錄音，文字會先放入草稿，確認後再送出。	Your browser may send audio to a speech recognition service. 404Human does not store recordings. Text goes into your draft for you to check before sending.
聽寫語言	Dictation language
中文（台灣）	Chinese (Taiwan)
中文（普通話）	Chinese (Mandarin)
中文（香港）	Chinese (Hong Kong)
Shift + 點麥克風可重新選擇。也可在輸入框按 Win + H 使用 Windows 聽寫。	Shift + click the microphone to choose again. You can also press Win + H in the text box for Windows dictation.
開始聽寫	Start dictation
已複製	Copied
已選取，請手動複製	Selected. Copy it yourself.
複製程式碼	Copy code
跳到原訊息	Go to the original message
取消引用	Remove quote
↖ 回到原對話 ·	↖ Back to original ·
· 分支	· branch
從這裡建立分支	Branch from here
保留到這則為止的	Keeps the first
則公開訊息和團隊設定。原對話會保留。	message(s) and the team settings. The original conversation stays as it is.
附件、工作和成員備註不會複製。主管備註和已儲存的長期記憶仍依原有權限使用。	Attachments, tasks and member notes are not copied. The Lead’s notes and saved memory keep their access rules.
新對話名稱	Name
建立分支	Create branch
請等待目前的協作結束後再重新生成。	Wait for the current round to finish before asking again.
原附件未保留	original attachment not kept
訊息	Message
重新選取附件 ·	Choose the attachments again ·
加入附件（選填）	Add attachments (optional)
將從這則訊息建立新分支，保留原對話。直接送出可重試原文。主管備註及長期記憶仍依權限使用。	This creates a new branch and keeps the original conversation. Send it unchanged to retry. The Lead’s notes and saved memory keep their access rules.
公開內容和所選附件會送至參與的 CLI 服務，使用現有帳戶額度。每輪最多 6 次呼叫。	Your text and the chosen attachments go to the services behind the CLIs taking part, using your own quota. Up to 6 calls per round.
重新生成	Ask again
請輸入訊息。	Enter a message.
每輪最多 4 個附件。	Up to 4 attachments per round.
無法確認結果，請先檢查對話清單再重試。	Could not confirm the result. Check the conversation list before trying again.
協作成員	Members
連線中斷，請重新開啟團隊確認結果。	Disconnected. Reopen the team to check the result.
已找到 CLI	CLI found
未找到 CLI	CLI not found
＋ 新增成員	＋ Add member
偵測到 CLI 不代表已登入。每輪最多呼叫 6 次。	Finding a CLI does not mean it is signed in. Up to 6 calls per round.
儲存團隊	Save team
已選	Selected
位	~
· 主管保留規劃和總結兩次呼叫	· two calls are kept for the Lead to plan and summarise
編輯成員	Edit member
新增成員	Add member
成員名稱	Name
例如：介面設計師	For example: Designer
使用的 CLI	CLI
頭像	Icon
螢幕	Screen
像素蟹	Pixel crab
火箭	Rocket
代表色	Colour
職責	Role
說明這位成員應負責的工作	What should this member take care of?
職責會提供給這位成員使用的 CLI。請勿填入機密。	The role is sent to this member’s CLI. Do not enter secrets.
如需更換 CLI，請另建成員，避免轉移記憶與權限。	To use another CLI, create a new member so memory and access do not move with it.
可與其他成員共用 CLI，模型與備註分開設定。	Members can share a CLI. Model and notes are set separately.
儲存成員	Save member
建立成員	Create member
成員資料已更新。	Member updated.
成員已建立。勾選後按「儲存團隊」即可參與對話。	Member created. Tick it and choose “Save team” to include it.
看原文、追問或收藏	See quotes, ask about it, or save
看原文、追問或收藏：	See quotes, ask about it, or save: 
跳到完整回答	Go to the full answer
整理時引用的原話，已核對確實出現在回答中	Quoted in the summary and checked to appear in the answer
最接近的原話，依文字比對，可能不完全對應	Closest wording found by text matching. It may not match exactly.
這是整理時補充的內容，不是成員的原話。	Added by the summary. No member said this.
找不到接近的原話。可能是整理時換了說法，請對照完整回答：	No close wording found. The summary may have rephrased it. Check the full answers:
追問這點	Ask about this
追問：「	Follow-up: “
」	”
已收藏，可在「想法收藏」整理	Saved. Find it under “Saved ideas”.
這則訊息較長，請先選取要收藏的段落。	This message is long. Select the part you want to save.
我的想法	My thoughts
寫下你的想法	Write your own thoughts
查看原對話	Open conversation
移除	Remove
找不到符合的想法。	No matching ideas.
還沒有收藏。在對照結論按「⋯」，或在任何回覆按「收藏」。	Nothing saved yet. Use “⋯” in a comparison, or “Save” on any reply.
想法已儲存	Saved
確定移除？	Really remove?
搜尋想法、備註或來源	Search ideas, notes or source
搜尋想法	Search ideas
匯出筆記	Export notes
# 想法筆記	# Idea notes
我的想法：	My thoughts: 
，	, 
想法筆記.md	Idea notes.md
程式碼	Code
使用說明	Help
搜尋此對話	Search this conversation
正在開啟 404Human	Opening 404Human
正在讀取本機專案與對話…	Reading your projects and conversations…
寫下問題或想法，讓幾個模型各自回答	Write a question or an idea, and let several models answer
協作模式	Mode
每位成員各自作答，再整理共識、分歧和遺漏	Members answer separately, then agreement, differences and gaps are summarised
每位成員從不同角度回答：反對者、新手、務實的人，每輪輪換	Members answer from different viewpoints: sceptic, newcomer, pragmatist. Rotated each round.
成員可用網頁搜尋查證，不讀取私人備註與長期記憶，不能搭配附件。	Members can check facts on the web. They get no private notes or memory, and attachments cannot be used.
聯網查證	Check the web
指名成員	Mention a member
加入檔案或圖片	Add files or images
協作方式	Order
成員依序回覆	Members reply one after another
依序	In turn
平行	Parallel
訊息將交給已登入的 CLI	Messages go to your signed-in CLIs
觀看範例，不會使用 CLI 額度	Watch an example without using any quota
離線示範	Offline demo
介面語言	Language
切換語言？	Change the language?
頁面會重新載入。已加入的附件，以及專案檔案的草稿與授權會清除。輸入框的文字會保留。	The page will reload. Added attachments, and project file drafts and access, are cleared. Text in the message box is kept.
切換	Change
、	, 
（	 (
）	)
。	.
反對者	Sceptic
新手	Newcomer
務實的人	Pragmatist
受影響的人	Person affected
一年後的你	You, a year from now
工作中	Working
等待中	Waiting
已完成	Done
失敗	Failed
已取消	Cancelled
已中斷	Interrupted
已略過	Skipped
進行中	In progress
等待恢復	Interrupted
待驗收	Ready for review
未完整	Incomplete
示範結束	Demo finished
已驗收	Accepted
偵測到發想或創意需求	asks for ideas or creative work
包含附件需深入分析	has attachments to analyse
需求較長適合多角度分析	a long request that suits several angles
偵測到分析或比較需求	asks for analysis or comparison
簡短明確問題，採精簡回覆	a short, clear question
一般團隊協作需求	general teamwork
只有一位成員，直接回答	only one member, so it simply answers
規則或偏好	rule or preference
可能與既有記憶衝突	may conflict with existing memory
需確認內容	needs checking
無效的操作	Invalid action
未知操作	Unknown action
未知檔案操作	Unknown file action
未知 CLI	Unknown CLI
已達每輪呼叫上限。	This round has reached its call limit.
未取得公開回覆	No reply was received
記憶寫入失敗，本次討論將繼續。	Memory could not be saved. The discussion continues.
對照至少需要兩位可以使用的成員，請在「協作成員」或「CLI 與 API」調整。	Compare needs at least two members that can answer. Change this under “Members” or “CLI and API”.
對照最多 5 位成員，請用 @ 指定要參與的人。	Compare allows up to 5 members. Use @ to choose who takes part.
少於兩位成員完成回覆，無法對照。可在任務看板重試失敗的成員。	Fewer than two members replied, so there is nothing to compare. You can retry the failed ones on the task board.
本輪中斷，請從任務看板決定是否繼續。	This round was interrupted. Decide on the task board whether to continue.
本輪已停止。	This round was stopped.
找不到頻道	Conversation not found
找不到專案	Project not found
專案已變更，請重新選擇。	The project has changed. Choose it again.
請等此專案的協作結束再操作。	Wait for work in this project to finish.
請先在任務看板處理中斷的工作。	Resolve the interrupted round on the task board first.
請輸入 1 至 30 個字元的專案名稱。	Enter a project name of 1 to 30 characters.
名稱已存在，請換一個名稱。	That name is taken. Choose another.
名稱已存在	That name is taken
請等待本輪結束後再確認。	Wait for this round to finish first.
請等待本輪結束後再調整記憶。	Wait for this round to finish before changing memory.
成員資料已變更，請重新開啟記憶中心核對權限。	The members have changed. Reopen Memory to check access.
請等目前討論結束再驗收。	Wait for the current discussion to finish before reviewing.
此對話沒有執行中的任務。	No task is running in this conversation.
請等待目前工作結束。	Wait for the current work to finish.
已有進行中的討論。	A discussion is already running.
其他頻道正在討論，請先停止該輪。	Another conversation is active. Stop it first.
請輸入 1 到 2400 字	Enter 1 to 2400 characters
被點名的成員尚未啟用。	A member you mentioned is not turned on.
無效的聯網設定。	Invalid web setting.
聯網查證只能用於對照或研究模式。	The web can only be checked in Compare or Research.
聯網查證不能搭配附件，避免附件內容進入搜尋。	Attachments cannot be used while checking the web, so their content never ends up in a search.
無效的視角設定。	Invalid viewpoint setting.
不同視角只能用於對照模式。	Viewpoints only work in Compare.
此頻道沒有工作	Nothing is running in this conversation
請先停止本輪再變更設定。	Stop this round before changing settings.
請等交叉審查完成後再修改成員。	Wait for the cross-review to finish before changing members.
團隊設定已變更，請重新開啟。	Team settings have changed. Open them again.
請輸入 CLI 支援的模型 ID	Enter a model ID the CLI supports
請等本輪結束後再變更全域主管。	Wait for this round to finish before changing the Lead.
請等本輪結束後再修改全域主管記憶。	Wait for this round to finish before changing the Lead’s notes.
主管備註上限 4000 字元	The Lead’s notes can be up to 4000 characters
拒絕跨站連線	Cross-site connection refused
請等協作結束後再設定。	Wait for the current work to finish before changing settings.
其他視窗已改動設定，請重新開啟確認。	Settings were changed in another window. Open them again to check.
檔案交叉審查中，請先等待或中止。	A file review is running. Wait for it or stop it first.
請等目前討論結束再送審。	Wait for the current discussion to finish before sending for review.
模型設定已變更，請重新確認送審對象。	Model settings have changed. Check the reviewers again.
請等目前協作結束再寫入檔案。	Wait for the current work to finish before writing the file.
正在討論	A discussion is running
無效的語言設定。	Invalid language setting.
無法確認 Codex 的工具限制，已停止呼叫。	Could not confirm Codex’s tool limits, so it was not called.
無法確認 Codex 的工具限制，已停止呼叫。請更新 Codex CLI。	Could not confirm Codex’s tool limits, so it was not called. Update the Codex CLI.
回覆過長	The reply was too long
模型或投入程度不可用，請重新整理清單並檢查帳號權限	The model or effort level is not available. Reload the list and check your account
已達用量限制	Usage limit reached
請在官方 CLI 重新登入	Sign in again in the official CLI
CLI 版本或參數不相容	This CLI version is not compatible
請檢查登入、網路和用量	Check your sign-in, network and usage
Codex 要求使用工具，已停止	Codex asked to use a tool, so it was stopped
公開回覆格式不完整，已隱藏內容。（開頭不是公開標記）	The reply was not in the expected form, so it was hidden. (It did not start with the public marker.)
公開回覆格式不完整，已隱藏內容。（公開內容未結束）	The reply was not in the expected form, so it was hidden. (The public part did not end.)
公開回覆格式不完整，已隱藏內容。（內容空白或混入內部標記）	The reply was not in the expected form, so it was hidden. (It was empty or contained internal markers.)
主管回覆格式不完整，已隱藏記憶資料。	The Lead’s reply was not in the expected form, so its memory data was hidden.
主管回覆格式錯誤。	The Lead’s reply was not in the expected form.
請先選擇分支起點。	Choose where to branch first.
只能重新生成自己的正式訊息。	Only your own real messages can be asked again.
原訊息有附件，請重新選取檔案。	The original message had attachments. Choose the files again.
找不到待確認記憶	That item is no longer waiting
舊記憶已變更或鎖定，請重新選擇	The old item was changed or locked. Choose again
模型回覆格式不符，已停止，沒有寫入。	The model’s reply was not in the expected form. Stopped, nothing written.
這次審查已結束。	This review has ended.
另一項審查正在執行。	Another review is running.
請選取不同的已啟用成員並確認上限。	Choose different members that are turned on, and confirm the limit.
請填寫 1 到 600 字的修改需求。	Describe the change in 1 to 600 characters.
已達本次呼叫上限。	The call limit was reached.
替換片段無效、過長或沒有變化。	The replacement was invalid, too long or unchanged.
審查結果不完整，未授權寫入。	The review was incomplete, so nothing may be written.
無效的併發數。	Invalid number of parallel calls.
本輪成員超出呼叫上限。	Too many members for this round’s call limit.
找不到這則訊息，請重新整理。	Message not found. Reload the page.
請選擇 1 到 1200 字的內容。	Choose 1 to 1200 characters.
這個想法已經收藏過了。	This idea is already saved.
最多收藏 500 個想法，請先匯出並移除不需要的。	You can save up to 500 ideas. Export and remove some first.
找不到這個想法。	Idea not found.
備註上限 600 字。	Notes can be up to 600 characters.
記憶資料格式錯誤	Invalid memory data
找不到這筆記憶	Memory not found
記憶已變動，請重新開啟記憶中心。	Memory has changed. Open it again.
請先封存並輸入「永久刪除」	Archive it first, then type “Delete for good”
請先解除鎖定	Unlock it first
請選擇有效舊版，已封存記憶須先還原	Choose a valid earlier version. Restore archived items first
請輸入 1 至 600 字元	Enter 1 to 600 characters
相同內容已存在，請編輯原記憶。	The same text is already saved. Edit that item instead.
核心及鎖定記憶已滿，請先縮短或解除鎖定。	Core and locked memory is full. Shorten or unlock something first.
無效或重複的成員識別碼。	Invalid or duplicate member ID.
成員名稱無效或已使用。	That name is not valid or already used.
成員外觀或職責無效。	Invalid icon, colour or role.
對話成員清單不完整。	The member list is incomplete.
找不到成員。	Member not found.
至少選一位成員。	Choose at least one member.
成員不存在或重複，請重新選擇。	A member is missing or repeated. Choose again.
成員或主管 CLI 已變更，請重新開啟設定。	A CLI has changed. Open the settings again.
成員清單已更新，請重新開啟團隊設定。	The member list has changed. Open team settings again.
請填寫成員資料。	Fill in the member’s details.
找不到可編輯的自訂成員。	No editable custom member found.
若要使用其他 CLI，請另建成員以隔離原有權限與記憶。	To use another CLI, create a new member so access and memory stay separate.
請選擇已啟用的審查成員。	Choose reviewers that are turned on.
成員清單已更新，請重新確認送審對象。	The member list has changed. Check the reviewers again.
無法取得模型清單，請檢查 CLI 登入、版本及網路。	Could not get the model list. Check the CLI’s sign-in, version and your network.
請輸入有效模型 ID	Enter a valid model ID
無效的投入設定	Invalid effort setting
模型或投入等級不相容，請重新整理清單。	The model does not support that effort level. Reload the list.
請先完成目前的檔案選擇。	Finish choosing the current file first.
無法選取檔案，請使用本機固定磁碟。	Could not choose the file. Use a fixed local drive.
找不到這則引用，請重新選擇訊息。	The quoted message was not found. Choose it again.
找不到可恢復的工作。	Nothing to resume.
請指定恢復方式。	Choose how to resume.
附件僅用於當輪，請結束後重新附加。	Attachments last for one round. End it and attach them again.
請先還原原本的主管、模型與成員設定，或結束這一輪。	Restore the original Lead, model and member settings, or end this round.
有結果未知的步驟，請明確選擇略過或結束。	Some steps have unknown results. Choose to skip them or end the round.
歷史步驟不符，停止恢復。	Saved steps do not match, so it was not resumed.
找不到已確認的回覆，停止恢復。	A confirmed reply is missing, so it was not resumed.
只有完整回覆的真實討論可以驗收。	Only complete, real discussions can be reviewed.
請選擇驗收結果。	Choose a result.
請填寫 4 到 400 字的驗收依據。	Enter evidence of 4 to 400 characters.
請確認已親自驗證並填寫經驗。	Confirm that you checked it, and enter a lesson.
此輪已結束或已切換。	This round has ended or changed.
此任務已結束或取消。	This task has ended or was cancelled.
請先確認重試這項任務。	Confirm the retry first.
僅能重試最近未完整的一輪。	Only the latest incomplete round can be retried.
原附件已釋放，請重新附加後發起新一輪。	The attachments were released. Attach them again in a new round.
團隊或模型設定已變更，請重新發起討論。	Team or model settings have changed. Start a new discussion.
無效的協作模式。	Invalid mode.
附件格式不正確	Invalid attachment
每次最多 4 個附件	Up to 4 attachments at a time
僅支援 UTF-8 純文字	Only plain UTF-8 text is supported
文字附件合計最多 6000 字元	Text attachments can total up to 6000 characters
圖片過大	The image is too large
圖片格式不正確	Invalid image
無法使用這個路徑或檔案類型。	This path or file type cannot be used.
不能使用連結或接合點。	Links and junctions cannot be used.
請選擇不超過 256 KiB 的單一一般檔案，不能使用硬連結。	Choose one ordinary file of up to 256 KiB. Hard links cannot be used.
僅支援 UTF-8 純文字及一致的換行格式。	Only plain UTF-8 text with consistent line endings is supported.
檔案已被替換，請重新選取。	The file was replaced. Choose it again.
檔案已變更，請重新選取。	The file has changed. Choose it again.
路徑只能從系統選擇器指定。	The path can only come from the file picker.
不能編輯服務或資料目錄。	The program and data folders cannot be edited.
檔案授權已失效，請重新選取。	File access has ended. Choose the file again.
檔案已被其他程式修改，請重新選取並比對。	Another program changed the file. Choose it again and compare.
請選取原檔中的 1 至 4000 個字元。	Select 1 to 4000 characters of the original file.
備份不存在或內容損壞。	The backup is missing or damaged.
請輸入完整文字，不接受空白檔案。	Enter the full text. Empty files are not accepted.
修改超過 256 KiB。	The change is larger than 256 KiB.
沒有變更。	Nothing changed.
請先預覽並確認這次變更。	Preview and confirm this change first.
請先驗收本次送審版本。	Accept the reviewed version first.
寫入前檔案已變更，請重新選取。	The file changed before writing. Choose it again.
寫入或驗證失敗。已保存原始備份，請重新選取並檢查。	Writing or checking failed. The original was backed up. Choose the file again and check it.
API 連線	API connections
改用 API	Use an API
本對話有 API 成員，費用由該 API 服務依用量計算。	This conversation has API members. That API service charges for what they use.
API 成員不會搜尋網頁。	 API members do not search the web.
只有標明可看圖片的 API 成員會收到圖片。	 Only API members marked as able to see images receive them.
投入程度由 API 模型的預設決定。	The API model’s own default decides the effort.
清單來自 API 服務，實際權限與費用依供應商而定。	This list comes from the API service. Actual access and cost depend on the provider.
使用連線預設 ·	Connection default ·
需要金鑰	Key needed
使用的 CLI 或 API	CLI or API to use
插頭	Plug
API 成員可以和 CLI 成員在同一輪一起回答。費用由 API 服務依用量計算，和訂閱方案分開。	API members can answer in the same round as CLI members. The API service charges by use, separately from any subscription plan.
還沒有 API 連線。	No API connections yet.
新增 API 連線	Add API connection
編輯 API 連線	Edit API connection
服務	Service
其他	Other
同時加入目前對話	Also add it to this conversation
已儲存，留空則不變更	Saved. Leave empty to keep it
本機服務通常不需要金鑰。	Local services usually need no key.
已連線，找到	Connected. Found
個模型。請在模型 ID 欄選擇或輸入。	models. Choose or type one in the Model ID box.
已儲存，並加入目前對話。	Saved and added to this conversation.
已儲存。可在「協作成員」選擇要參與的成員。	Saved. Choose who takes part under “Members”.
移除連線和金鑰	Remove connection and key
移除 API 連線？	Remove this API connection?
會刪除這台電腦上的金鑰。使用它的成員會留在名單，但無法再回答。對話紀錄不受影響。	This deletes the key from this computer. Members that use it stay on the list but can no longer answer. Conversations are not affected.
已移除。	Removed.
API 網址	API address
API 格式	API format
OpenAI 相容	OpenAI-compatible
API 金鑰	API key
模型 ID	Model ID
可先讀取清單再選	You can load the list first, then choose
檢查連線並讀取模型	Check connection and load models
這個模型可以看圖片	This model can see images
金鑰會用 Windows 帳戶加密，只存在這台電腦。提問內容、附件文字和相關記憶會送到上方網址。讀取模型不會送出對話。	The key is encrypted with your Windows account and stays on this computer. Questions, attached text and related memory are sent to the address above. Loading models does not send any conversation.
無法連線到 API，請檢查網址和網路	Could not reach the API. Check the address and your network
API 回報錯誤，回覆未完成	The API reported an error, so the reply is incomplete
模型拒絕回答這個問題	The model declined to answer this question
回覆超過長度上限，未完成	The reply went over the length limit and is incomplete
API 連線中斷，回覆未完成	The API connection dropped, so the reply is incomplete
API 沒有回傳內容	The API returned nothing
API 回傳了無法辨識的內容，請檢查網址	The API returned something unreadable. Check the address
API 金鑰無效或沒有權限	The API key is not valid or lacks permission
API 帳戶餘額不足	The API account has no credit left
找不到 API 網址或模型	The API address or model was not found
已達 API 用量或頻率限制	The API’s usage or rate limit was reached
內容超過 API 上限	The content is over the API’s limit
API 服務暫時無法使用	The API service is unavailable right now
API 拒絕了請求，請檢查金鑰、模型和網址	The API rejected the request. Check the key, model and address
API 網址無效。	The API address is not valid.
API 網址必須使用 https，只有本機服務可用 http。	The API address must use https. Only a local service may use http.
連線名稱請以文字開頭，最多 24 個字元，只用文字、數字、空格、底線或連字號。	Start the connection name with a letter. Use up to 24 letters, numbers, spaces, underscores or hyphens.
已有同名的 API 連線。	An API connection with this name already exists.
無效的 API 格式。	Invalid API format.
請選擇或輸入模型 ID。	Choose or type a model ID.
API 金鑰格式不正確，請重新貼上。	The API key looks wrong. Paste it again.
無法用 Windows 加密 API 金鑰，未儲存。	Windows could not encrypt the API key, so it was not saved.
無法讀取 API 金鑰，請重新輸入。	Could not read the API key. Enter it again.
API 沒有提供模型清單，請直接輸入模型 ID。	The API gave no model list. Type the model ID instead.
這個 API 連線需要重新輸入金鑰。	This API connection needs its key entered again.
找不到這個 API 連線。	This API connection was not found.
最多 12 個 API 連線。	Up to 12 API connections.
請輸入 API 金鑰。更換網址後也需要重新輸入。	Enter the API key. It is needed again after changing the address.
CLI 與 API	CLI and API
這個程式可以呼叫	This program may call
使用來源	Sources to use
CLI 和 API	CLI and API
兩種成員可以在同一輪混用	Both kinds of member can answer in the same round
只用 CLI	CLI only
使用 CLI 已登入的帳號，不呼叫 API 連線	Uses the accounts your CLIs are signed in to, and never calls an API connection
只用 API	API only
不使用 CLI 的訂閱額度	Uses no CLI subscription quota
· 只用 CLI	· CLI only
· 只用 API	· API only
適用於所有對話。關閉的來源不會被呼叫，成員和設定會保留。主管：	Applies to every conversation. A source that is off is never called. Members and settings are kept. Lead: 
來源已關閉	Source is off
已儲存。目前設為只用 CLI，要使用它請在「CLI 與 API」變更。	Saved. Only CLIs are in use now. Change that under “CLI and API” to use it.
無效的使用來源。	Invalid source setting.
還沒有可以使用的 API 連線，請先新增。	No API connection is ready yet. Add one first.
沒有找到已安裝的 CLI。	No installed CLI was found.
這位成員的來源已關閉，請在「CLI 與 API」調整。	This member’s source is off. Change it under “CLI and API”.
被點名的成員來源已關閉，請在「CLI 與 API」調整。	The source of a member you named is off. Change it under “CLI and API”.
這個對話沒有可用來源的成員，請在「協作成員」或「CLI 與 API」調整。	No member here has a source that is on. Change this under “Members” or “CLI and API”.
主管的來源已關閉，請在「CLI 與 API」調整。	The Lead’s source is off. Change it under “CLI and API”.
開發任務	Development tasks
· 進行中	· running
· 待驗收	· to review
選一個 Git 專案並說明需求。一位成員在專案的副本中修改，程式實際執行測試，再由另一家的模型審查。你確認後才會改動專案。	Choose a Git project and say what you need. One member works in a copy of the project, the tests are really run, and a model from another provider reviews the result. Your project changes only after you confirm.
還沒有開發任務。	No development tasks yet.
新增開發任務	New development task
待你判斷	Needs your decision
至少需要一位 CLI 成員負責修改，以及一位不同來源的成員負責審查。請先在「協作成員」或「CLI 與 API」準備。	You need one CLI member to make changes and one member from a different source to review. Set them up under “Members” or “CLI and API”.
開始	Start
Claude Code 在 Windows 上無法隔離指令，所以只讓它改檔，測試仍由 404Human 執行。	Claude Code cannot isolate commands on Windows, so it only edits files. 404Human still runs the tests.
請在開啟的視窗選擇資料夾…	Choose a folder in the window that opened…
尚未選擇專案。	No project chosen yet.
未在分支上	not on a branch
個檔案	file(s)
個檔案。	file(s).
。注意：有	~. Note:
項改動尚未提交，副本不會包含它們。	uncommitted change(s) will not be in the copy.
測試輸出	Test output
修改前的測試就沒有通過	Tests already failed before any change
修改前的測試通過	Tests passed before any change
第	Attempt
次修改 ·	·
測試逾時，已中止	Tests took too long and were stopped
測試沒有通過	Tests failed
測試通過	Tests passed
沒有執行測試，這台電腦無法使用隔離環境	Tests were not run: isolation is not available on this computer
沒有設定測試指令	No test command was set
審查通過 ·	Review passed ·
審查沒有完成 ·	Review not completed ·
審查者認為需要修正 ·	The reviewer asks for a fix ·
已改動	Changed
沒有完成	Not finished
副本和專案相同，沒有差異。	The copy matches the project. There is no difference.
新增	Added
刪除	Deleted
測試檔	test file
沒有可顯示的文字差異	No text difference to show
差異太長，只顯示前面的部分。	The difference is long. Only the first part is shown.
正在讀取差異…	Reading the difference…
無法讀取差異。	The difference could not be read.
差異	Difference
已寫入專案，但沒有提交到 Git。請自行檢查後再提交。	Written to the project but not committed to Git. Check it yourself before you commit.
測試或審查沒有全部通過，我已自行檢查差異	The tests or the review did not all pass. I have checked the difference myself
套用到專案	Apply to project
會改動專案中的檔案，不會提交或推送。套用後可以復原。	This changes files in your project. It does not commit or push. You can undo it afterwards.
復原這次套用	Undo this
刪除任務和副本	Delete task and copy
所有開發任務	All development tasks
已套用	Applied
已復原。	Undone.
刪除任務和副本？	Delete the task and its copy?
已套用到專案的改動會保留，但之後無法再復原。	Changes already applied stay in your project, but you can no longer undo them here.
副本中的修改會一起刪除，無法復原。你的專案不受影響。	The changes in the copy are deleted too and cannot be recovered. Your project is not affected.
確認刪除	Delete
選擇專案資料夾	Choose project folder
需要是 Git 專案，並且至少提交過一次。	It must be a Git project with at least one commit.
要做什麼	What to do
例如：匯出時檔名加上日期，並補上測試。一次只交代一件事，效果較好。	For example: add the date to the export file name and add a test. One thing at a time works best.
測試指令	Test command
例如 npm test，沒有可留空	Such as npm test. Leave empty if there is none
測試在隔離環境執行，不能連網，也讀不到專案以外的檔案。	Tests run in isolation: no network, and no access to files outside the project.
最多嘗試	Attempts at most
1 次	1
2 次	2
3 次	3
每次修改限時	Time limit per attempt
5 分鐘	5 minutes
10 分鐘	10 minutes
20 分鐘	20 minutes
一次開發任務使用的額度通常比一次聊天多。修改者可以讀取副本中的所有檔案，審查者會收到差異和測試結果，內容會送到各自的服務。	A development task usually uses more quota than a chat round. The member making changes can read every file in the copy; the reviewer gets the difference and the test result. What they read is sent to their services.
我確認專案中沒有不能送出的機密	I confirm the project holds no secrets that must not be sent
補充說明	Extra notes
還要改什麼？可以留空，直接依測試與審查結果繼續	What else should change? Leave empty to continue from the test and review results
再改一次	Try again
準備中	Preparing
修改中	Editing
測試中	Testing
審查中	Reviewing
找不到這項開發任務。	This development task was not found.
另一項開發任務正在進行，請先等待或停止。	Another development task is running. Wait for it or stop it first.
請重新選擇專案資料夾。	Choose the project folder again.
請用 1 到 2000 字說明要做什麼。	Say what to do in 1 to 2000 characters.
測試指令限一行、300 字以內。	The test command must be one line of up to 300 characters.
請先確認會送出的內容。	Confirm what will be sent first.
修改者必須是 CLI 成員，API 成員只能審查。	Only a CLI member can make changes. An API member can review.
修改者與審查者必須使用不同的來源。	The two members must come from different sources.
這台電腦無法使用 Codex 的隔離功能，請改由其他成員修改。	Codex’s isolation is not available on this computer. Choose another member to make changes.
隔離環境中找不到測試指令使用的程式，還沒有呼叫模型。	The program in the test command was not found inside the isolation. No model has been called.
成員沒有改動任何檔案。	The member changed no files.
差異太大，無法交給審查者。請把任務拆小。	The difference is too large for the reviewer. Split the task.
這項任務目前不能繼續。	This task cannot continue now.
補充說明限 1000 字。	Extra notes are limited to 1000 characters.
這項任務已經結束。	This task has already ended.
請等這項任務結束。	Wait for this task to finish.
這項任務還沒有可以查看的內容。	There is nothing to show for this task yet.
這項任務的副本不在這台電腦上。	The copy for this task is not on this computer.
這項任務目前不能套用。	This task cannot be applied now.
測試或審查沒有全部通過，請再確認一次。	The tests or the review did not all pass. Confirm once more.
這項任務還沒有套用。	This task has not been applied.
請先停止這項任務。	Stop this task first.
審查者的回覆格式不符。	The reviewer’s reply had the wrong format.
隔離測試需要 Codex，請先安裝。	Isolated tests need Codex. Install it first.
找不到這個 CLI，請先安裝。	This CLI was not found. Install it first.
成員需要的動作不在允許範圍內，已停止。	The member needed an action that is not allowed, so it stopped.
找不到 Git，請先安裝 Git for Windows。	Git was not found. Install Git for Windows first.
請選擇本機磁碟中的專案資料夾。	Choose a project folder on a local disk.
這個資料夾不是 Git 專案。請先在專案中執行 git init 並提交一次。	This folder is not a Git project. Run git init in it and commit once first.
請選擇 Git 專案最上層的資料夾。	Choose the top folder of the Git project.
這個 Git 專案還沒有任何提交，請先提交一次。	This Git project has no commits yet. Commit once first.
這個專案超過 20000 個檔案，目前無法處理。	This project has more than 20000 files, which is not supported yet.
專案在準備期間有新的提交，請重新開始。	A new commit was made while preparing. Start again.
副本中的檔案過多，已停止。	The copy holds too many files, so the task stopped.
成員在副本中建立了 Git 資料，已停止。	The member created Git data in the copy, so the task stopped.
成員在副本中建立了連結，已停止。	The member created a link in the copy, so the task stopped.
副本內容和你看到的差異不同，請重新檢查。	The copy no longer matches the difference you saw. Check it again.
沒有可以套用的改動。	There is nothing to apply.
寫入專案失敗，已還原改過的檔案。請確認檔案沒有被其他程式鎖住。	Writing to the project failed and the files were put back. Check that no other program has them locked.
找不到這位成員，請重新選擇。	This member was not found. Choose again.
這位成員的來源已改變，請建立新的任務。	This member’s source has changed. Create a new task.
這位成員目前無法使用，請在「CLI 與 API」檢查。	This member cannot be used right now. Check it under “CLI and API”.
工作模式	Work mode
：選一個資料夾，讓一位成員實際讀檔、改檔和執行指令。有風險的步驟會先問你，改動可以復原。	: choose a folder and let one member read files, change files and run commands. It asks you before risky steps, and changes can be undone.
Claude Code 在 Windows 上無法隔離指令，所以每個指令都會問你。	Claude Code cannot isolate commands on Windows, so it asks you about every command.
Codex 的指令在隔離環境中執行，不能連網，也讀不到資料夾以外的檔案。	Codex runs commands in isolation: no network, and no access to files outside the folder.
· 可上網	· web allowed
· 等你確認	· needs your answer
等你確認	Needs your answer
你允許了	you allowed this
你拒絕了	you refused this
例如：讀完資料夾裡的 PDF，整理成一份重點摘要，存成「摘要.md」。	For example: read the PDF in this folder, write a summary of its key points and save it as summary.md.
修改和刪除的檔案會回到執行前的內容，新增的檔案會移出資料夾，保留在這項工作的紀錄中。資料夾以外的改動和指令的其他影響無法復原。	Changed and deleted files go back to how they were. New files are moved out of the folder and kept with this task’s record. Changes outside the folder and other effects of commands cannot be undone.
個步驟	~ step{s}
改檔	Edit
已新增	New
已修改	Changed
已刪除	Deleted
個步驟等你確認。	~ more steps need your answer.
後面還有	Then
允許一次	Allow once
分鐘	~ min
秒	~ s
刪除紀錄	Delete record
刪除紀錄？	Delete this record?
只能讀取資料夾裡的檔案，不會改動任何東西。	Can only read files in the folder. Nothing is changed.
只讀	Read only
可以上網查資料	Can look things up on the web
可以改檔和執行指令，但每次都會先問你。	Can change files and run commands, but asks you each time.
在你選的資料夾外面，之後無法自動復原。	This is outside the folder you chose and cannot be undone automatically.
執行	Run
執行的成員	Member
尚未選擇資料夾。	No folder chosen yet.
工作模式目前支援 Claude Code 和 Codex。請先在「CLI 與 API」安裝並登入其中一個，並確認這個對話有它的成員。	Work mode supports Claude Code and Codex for now. Install and sign in to one of them under “CLI and API”, and make sure this conversation has a member that uses it.
工作比聊天使用更多額度。成員可以讀取這個資料夾裡的所有檔案，讀到的內容會送到它所屬的服務。	This uses more quota than a chat. The member can read every file in this folder, and what it reads is sent to its service.
已復原	Undid
已復原的改動	Changes that were undone
建議選一個只放這次工作內容的資料夾。	Choose a folder that holds only what this task needs.
復原這次的改動	Undo these changes
復原這次的改動？	Undo these changes?
想修改這些檔案	Wants to change these files
想新增這個檔案	Wants to create this file
想修改這個檔案	Wants to change this file
想執行這個指令	Wants to run this command
想開啟這個網址	Wants to open this address
成員的說明：	The member says:
成員與權限	Member and permissions
我確認資料夾裡沒有不能送出的機密	I confirm that the folder holds nothing confidential that must not be sent
所有工作	All tasks
拒絕	Refuse
接著做	Next
搜尋檔案	Search files
搜尋詞會送到成員所屬的服務。常見的技術文件網站會直接開啟，其他網站會先問你。	Search terms are sent to the member’s service. Well-known documentation sites open directly; it asks you before opening others.
搜尋詞會送到成員所屬的服務。	Search terms are sent to the member’s service.
改動的檔案	Changed files
改動紀錄不在這台電腦上。	The record of these changes is not on this computer.
新增工作	New task
時間上限	Time limit
會刪除這項工作的過程、回答和備份，之後無法再復原它的改動。資料夾裡的檔案不受影響。	The steps, answers and backups of this task will be deleted, and its changes can no longer be undone. Files in the folder are not affected.
會在隔離環境中執行，不能連網，也碰不到資料夾以外的檔案。	It runs in isolation: no network, and no access to files outside the folder.
查網路	Web
檔案很多	Many files
權限	Permissions
正在準備…	Preparing…
每次詢問	Ask each time
沒有成功	did not succeed
沒有改動資料夾裡的檔案。	No files in the folder were changed.
注意：裡面有可能存放密碼或金鑰的檔案：	Note: these files may hold passwords or keys:
無法比對這次的改動，請自行檢查資料夾。	The changes could not be compared. Check the folder yourself.
直接修改資料夾裡的檔案，碰到其他有風險的事才問你。	Changes files in the folder directly and asks you only before other risky steps.
確認復原	Undo
網址會送到這個網站。確認裡面沒有你的資料。	The address is sent to this site. Check that it holds none of your data.
補充要求或下一步。可以換另一位成員接手。	Add to the request or give the next step. Another member can take over.
讀 PDF 需要電腦上有 pdftotext，PDF 建議交給 Claude Code。	Codex needs pdftotext on this computer to read PDFs, so Claude Code is the better choice for them.
讀取	Read
資料夾內自動	Automatic in the folder
這一輪允許相同指令	Allow this same command this round
這一輪允許這個網站	Allow this site this round
這一輪都允許改檔	Allow all file changes this round
這個對話沒有可用的 Claude Code 或 Codex 成員。	This conversation has no Claude Code or Codex member that can be used.
這個指令沒有隔離，可以碰到電腦上的其他檔案和網路。看不懂就先拒絕。	This command is not isolated. It can reach other files on the computer and the network. If you do not understand it, refuse it.
這個檔案會影響其他工具的行為，請看清楚內容。	This file changes how other tools behave. Read the change carefully.
這個資料夾太大，無法在執行前備份，只能用「只讀」。	This folder is too large to back up first, so only “Read only” is available.
過程	Steps
選一個資料夾，交代一件事，讓一位成員實際動手：讀檔、改檔、執行指令、查資料。有風險的步驟會先問你，改動可以復原。	Choose a folder, give one task, and let one member do it: read files, change files, run commands, look things up. It asks you before risky steps, and changes can be undone.
選擇資料夾	Choose folder
還沒有工作。	No tasks yet.
：成員需要你確認一個步驟	: a member needs your answer on a step
請選擇本機磁碟中的資料夾。	Choose a folder on a local drive.
找不到這個資料夾。	This folder was not found.
範圍太大。請選擇一個只放這次工作內容的資料夾。	That covers too much. Choose a folder that holds only what this task needs.
這是系統或程式的資料夾，不能用來工作。	This folder belongs to Windows or a program and cannot be used.
這個資料夾存放其他程式的資料，不能用來工作。	This folder holds other programs’ data and cannot be used.
這個資料夾存放設定或金鑰，不能用來工作。	This folder holds settings or keys and cannot be used.
這個資料夾包含 404Human 自己的程式或資料，不能用來工作。	This folder contains 404Human itself or its data and cannot be used.
資料夾太大，無法在執行前備份。	The folder is too large to back up first.
找不到這項工作。	This task was not found.
另一項工作正在進行，請先等待或停止。	Another task is running. Wait for it or stop it first.
請用 1 到 8000 字說明要做什麼。	Describe the task in 1 to 8000 characters.
工作模式目前只支援 Claude Code 和 Codex 的成員。	Work mode only supports members that use Claude Code or Codex for now.
請重新選擇資料夾。	Choose the folder again.
這台電腦無法使用 Codex 的隔離功能，請改由 Claude Code 執行。	Codex’s isolation does not work on this computer. Use Claude Code instead.
等待確認超過 30 分鐘，已停止。	No answer within 30 minutes, so the task stopped.
這個步驟已經處理過了。	This step has already been answered.
這項工作已經結束。	This task has already ended.
請先復原較新的一次。	Undo the newer round first.
請先停止這項工作。	Stop this task first.
`.trim().split('\n').map(line=>line.split('\t')))
// Server text with something filled in. The parts in brackets are translated too when they are known.
const englishPatterns=[
 [/^工作 · (.+)：([^，：]+?)(?:，([^]+))?$/,(name,status,why)=>'Work · '+name+': '+status+(why?'. '+why:'')],
 [/^「([^]+)」之後又有改動，沒有復原任何檔案。$/,p=>'“'+p+'” was changed again afterwards, so no file was undone.'],
 [/^「([^]+)」正在被其他程式使用，復原還沒完成。請關閉那個程式後再按一次。$/,p=>'“'+p+'” is in use by another program, so the undo is not finished. Close that program and try again.'],
 [/^無法備份「([^]+)」，請關閉正在使用它的程式後再試。$/,p=>'“'+p+'” could not be backed up. Close the program that is using it and try again.'],
 [/^開發任務 · (.+)：([^，：]+?)(?:，([^]+))?$/,(name,status,why)=>'Development task · '+name+': '+status+(why?'. '+why:'')],
 [/^(差異包含不允許的路徑|專案中的這個路徑是連結，無法套用|專案中的檔案已經不同，沒有套用|套用後這個檔案又有改動，沒有復原|Git 無法完成這個步驟)：([^]+)$/,(what,x)=>({'差':'The difference contains a path that is not allowed','套':'This file changed again after it was applied, so nothing was undone','G':'Git could not finish this step'}[what[0]]||(what.includes('連結')?'This path in the project is a link, so nothing was applied':'This file in the project is different now, so nothing was applied'))+': '+x],
 [/^(.+)（HTTP (\d+)）$/,(x,n)=>x+' (HTTP '+n+')'],
 [/^等待超過 (\d+) 秒$/,n=>'No reply within '+n+' seconds'],
 [/^找不到 (.+)，請檢查 PATH。$/,x=>x+' was not found. Check that it is installed and on PATH.'],
 [/^CLI 無法啟動 (.+)$/,x=>'The CLI could not start: '+x],
 [/^(.+)（退出碼 (.+)）$/,(x,n)=>x+' (exit code '+n+')'],
 [/^每輪最多 6 次呼叫，目前最多可啟用 (\d+) 位成員。$/,n=>'Up to 6 calls per round, so at most '+n+' members can be turned on.'],
 [/^([^：\n]+) · ([^：\n]+)：([^]+)$/,(who,cli,why)=>who+' · '+cli+': '+why]
]
if(typeof module!=='undefined')module.exports={english,englishPatterns}
