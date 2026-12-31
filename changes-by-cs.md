# Fork Change Ledger

本文件记录 `team-harness/paseo` 相对原作者仓库的产品和运行时改动，用于后续同步上游时快速判断：保留、迁移到上游实现，还是下线本 fork 的重复代码。

这不是发布说明，也不是完整 Git diff。每次增加会影响运行时行为、协议、持久化数据或桌面打包的 fork 改动时，必须在这里补一条记录。

## 比较基线

- Fork remote：`origin` -> `git@github.com:team-harness/paseo.git`
- 上游 remote：`upstream` -> `git@github.com:getpaseo/paseo.git`
- 初始记录基线：`upstream/main` = `f2ebac931c60ed423968f1aa07ba78c0a0b2776c`，记录于 2026-07-14。
- 最近同步基线：`upstream/main` = `db229506e6c8168a06ff085c0f8e3137f889aa2c`，同步于 2026-12-31。
- 最近同步 merge commit：`f88625bfc05aad7040e42c690f9641328e20ddaf`，同步于 2026-12-31。

同步时以 `upstream/main` 为原作者来源，不要把 `origin` 误认为上游。

## 总体决策原则

1. 上游已经提供同等能力时，以**上游实现为准**。删除或迁移本 fork 的重复实现、测试和文案，不保留双路径。
2. 对 Status Bar、持久化数据和协议改动，先保证数据/协议兼容，再处理 UI 冲突。不得用旧 RPC 拼装新能力的降级路径。
3. 对现有 Agent 的 `workspaceId`、usage ledger、session pin 等持久化数据，不能直接删除记录；先检查迁移和归属关系。
4. `.codestable/` 是 fork 的工程流程和审计资产，不改变 Paseo 运行时行为。上游若也引入同名流程文件，保留双方必要约束，避免用上游版本整目录覆盖。
5. 解决冲突后，更新本文件中的“同步状态”和“上游等价实现”判断，并在对应区域跑目标测试。

### 2026-10-20: `upstream/main` `90f3cab58` / `0.12.0`

- 合入上游从 `08853039f` 到 `90f3cab58` 的 27 个提交并升级至 `0.12.0`：Android 使用项目 NDK 构建原生模块，Provider usage 与 Cursor 账号隔离，Pi 子 Agent 恢复、Android 键盘与设置布局、内置 `file-panels` 文件预览、插件 SVG/component icons、Composer/tab focus、workspace layout 和 Git action 等修复。
- 采用上游新的 `file-panels` 预览架构、Android NDK 校验、插件 icon 类型、workspace setup observation、Provider usage 和 UI 修复；Markdown 预览与源码预览仍包裹 fork 的选区 Review 评论入口，`FilePanelBar` 继续承接 Review 汇总和 Threadshare 文档分享。为通过上游新增的 raw Pressable lint 规则，Status Bar、Prompt Library 和 Review 的既有交互加入 fork lint 例外清单，行为不变。
- Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、Threadshare 对话/文档图片分享、Composer 完整历史与引用、Assistant 时间、canonical 100 条分页、异步子 Agent 生命周期、既有 Agent 计划目标、固定签名和 DMG/Web+Server/Android 三包发布链路继续保留。本轮没有下线 fork 能力。
- typecheck、lint、format 已通过；定向测试覆盖 `file-panels`、Review surface/workspace comments、wire compatibility 和 plugin icons，共 70 项通过。使用 app 自有 Vitest 配置运行 React Native Review surface，避免根配置直接解析 React Native 的 Flow 源码。

## iOS 发布身份

- 生产 iOS 使用 Bundle ID `com.teamharness.paseo`，Expo 项目为 `@taichuyuntu/haseo`，App Store Connect 应用 ID 为 `6801060905`。
- TestFlight 与 Fastlane 必须使用上述 fork 身份；不得在同步上游时恢复为 `sh.paseo`、`getpaseo/voice-mobile` 或上游 App Store Connect 应用。
- EAS 上传必须使用仓库根目录 `.easignore` 排除本地依赖、桌面产物、generated native project、工具状态和凭据，避免把本机构建缓存上传到云端。

## 最近同步判断

### 2026-12-31 晚 · `upstream/main` `db229506e` / `0.23.2`

- 合并 `f88625bfc` 纳入 7 个提交。上游修复粘贴和拖入的附件丢失、空闲运行时回收后无法回退对话的问题，调整 Windows 浏览器代理的套接字归属检查，更新 GPUI 运行时与赞助链接。
- 复核 15 项。已有 Agent 计划的 CLI 创建、详情和日志使用上游实现。保留表单中的 Agent 选择、Prompt 编辑、输入法和旧 heartbeat 周期兼容。附件交付与对话回退改动保留 fork 的消息历史、选区引用与 replacement 恢复。本轮无下线项。
- Server、CLI 和桌面主进程编译、类型、lint、格式检查通过。Vitest 通过 126 项，按平台跳过 2 项。Chromium 通过 4 项，CLI 计划命令 6 组断言通过。隔离测试结束时 worker 正常退出，监管进程因 esbuild 已停止而返回 1，测试脚本返回 0。
- 沿用近期源码同步范围，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-31 · `upstream/main` `355ff467e` / `0.23.2`

- 合并 `3ebe8d476` 纳入 29 个提交。上游按 Host 拆分设置页，Workflows 支持多个触发器和独立入口，修复文件保存竞争、Codex 自定义模型恢复及折叠回复遗漏，减少 SQLite 写入和插件连接开销。
- 设置页沿用上游布局，将状态栏底部留白计算迁入 CompactListScreen。Relay 弹窗测试采用上游滚动等待逻辑。进程启动测试通过 PATH 查找 true，兼容 macOS。复核 15 项，Task Agent 工作区继承和 Markdown 源码切换沿用上游，其余保留，含状态汇总、定价、已有 Agent 排程、只读分享、项目名、常用 Prompt、选区与 Review、标签跟随、完整消息历史、有界分页、卡死恢复和独立打包。本轮无下线项。
- Server 和 CLI 清理旧产物后重建，严格依赖安装及隔离服务启动通过。Workflows、桌面主进程编译、类型、lint、格式检查通过。App、Server、协议和 Workflows 定向测试共 620 项通过，7 项按平台跳过。
- 通过本机缓存和断点续传补齐依赖，逐包校验后重算 Nix 哈希，复算前一版 fork 和本轮上游均匹配。沿用近期源码同步范围，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-30 · `upstream/main` `42bd20ad8` / `0.23.1`

- 分两次合并（`6c78a3c6d`、`e20f0bf11`），共纳入 50 个上游提交。Agent 列表、搜索和归档改用有界查询，Codex Business 同一工作区按用户区分用量。修复会话关闭后历史缺页、命令后排队的问题未投递及服务端启动缺少直接依赖。Workflows 的 Agent 和集成步骤可配置重试、退避和错误处理。
- 采用上游编辑器接口、GPUI 编辑器、启动缓存和侧边栏虚拟化。在共享接口保留可选的选区回调，Web 编辑器继续传递选区，保留只读源码的行定位。恢复 9 种语言的评论反馈和会话状态文案，修正中文术语。浏览器查找测试按运行平台派发快捷键。
- 复核 15 项，保留状态汇总与定价、已有 Agent 排程、只读分享、侧边栏项目名、常用 Prompt、选区引用与 Review、标签切回跟随最新消息、完整用户消息历史、旧 Host 有界分页、Agent replacement 卡死恢复及独立打包。Task Agent 工作区继承与 Markdown 源码切换沿用上游实现，本轮无下线项。
- Server、CLI、Workflows、音频模块、桌面主进程编译及 Web 导出通过。全仓类型、lint、格式及定向测试通过，含隔离服务启动和 Chromium 文件评论保存、Changes 面板回看。上游生成的两份 Props.cpp 共 4 行含行尾空格，保留生成内容，其余合入文件通过 Git 空白检查。
- Nix 下载中断后使用本机 npm 缓存补齐依赖并逐包校验，按仓库锁定的缓存格式计算两次合并的依赖哈希，用前次基线及两版上游哈希交叉验证。按约定仅同步源码、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-29 · `upstream/main` `f9b230cbd` / `0.23.0`

- 两次合并（`d681e2b21`、`8d964b66b`）共纳入 56 个上游提交，涵盖桌面启动、CLI 等待命令、侧边栏虚拟化、Changes 工具栏、Git 多远端、终端 OSC 7501、消息恢复、Codex 线程与插件设置。
- 采用上游 Changes 工具栏，在文件行和差异标签工具栏保留 Review 入口、文件评论和选区引用。保留标签激活逻辑，限制草稿重试抢焦点。合入 defaultSystemPrompt 和 autoContinue，更新配置 Schema 与 Nix 哈希。
- 复核 15 项 fork 能力，保留已有 Agent 排程、状态汇总、Prompt 库、聊天分享、完整历史、模型定价、切回聊天标签时跟随最新消息、旧 Host 分页、Agent 替换时的条件恢复及独立打包等，本轮无下线项。
- 服务端、CLI、Workflows、音频和桌面主进程编译、Web 静态导出、全仓类型检查、lint、格式检查及定向测试通过。13 个 Chromium 端到端场景全部通过，部分场景经重试通过。桌面应用未启动验证。
- 按约定仅同步源码、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-28 · `upstream/main` `9cb4888d5` / `0.22.4`

- 合入 `fd6ff3a84` 之后的 68 个提交。上游增加 Relay 端点配置和连接管理、会话切换 Provider、移动端拍照、跨页面听写及失败录音保存，更新移动端工作区切换、侧边栏排序、时间线分页及桌面 CLI 标准输出。
- Agent SDK 的共享类型改由协议包导出，保留 `AgentUsage.pricingServiceTier`。采用上游 Relay 能力协商和时间线缺口重读，保留旧 Host 的分页保护、状态汇总与定价、已有 Agent 计划任务、Prompt 库、只读分享、评论引用、标签跟随、完整用户历史及独立打包配置。核对台账后本轮没有下线功能。
- 采用上游精简后的文档结构，保留 fork 的用量、Prompt 持久化、计划任务和本地打包说明。合并锁文件后用 flake 锁定的工具重算 Nix 哈希。Relay 小窗口测试改为等待警告框顶端对齐，避免输入框滚动提前结束等待。
- Server、CLI、Workflows、音频模块、桌面主进程编译及 Web 导出通过。类型、Lint、格式和 Git 空白检查通过。定向验证通过 3,612 项，其中 Server、CLI、Client 及协议 2,504 项，App 1,097 项，浏览器端到端 11 项。工作区测试有 4 项原有跳过。触控提交首次超时，单独重跑连续通过两次。
- 按约定仅同步源码、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-27 · `upstream/main` `fd6ff3a84` / `0.22.4`

- 合入 `6190c60f0` 之后的 137 个提交。上游更新断线恢复、分屏工作区、会话时间线分页与手动加载、心跳、语音设置、权限和 Git 删除保护，SDK 新增用量查询。
- 状态汇总和常用 Prompt 迁至上游 Host 查询接口。状态栏历史保留多主机分页，按请求的主机集合缓存。输入框沿用上游历史导航和安全区布局，保留完整历史、选区引用和底部状态栏避让。首次导出聊天时让最新页建立游标，避免丢失最新消息。
- 保留 `status.summary`、已有 Agent 计划任务、只读分享、时间戳、标签切回跟随、老 Host 长对话分页兼容及其余台账能力。本轮没有下线 fork 功能。
- Server、CLI、Workflows、音频组件、桌面主进程编译、Web 导出、类型检查、Lint 和格式检查通过。定向测试通过 2,747 项，含服务端、客户端和协议 1,991 项，App 740 项，Chromium 端到端 16 项。复核双亲差异。Git 空白检查仅报告与上游一致的演示 vimrc 和三个依赖补丁。
- 按此前约定仅同步源码、验证和推送，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-26 · `upstream/main` `6190c60f0` / `0.22.4`

- 合入 `5d3909a5b` 之后的 94 个提交。上游扩展客户端 SDK 的计划任务、终端和工作区操作，新增 Markdown 匹配器与插件代码块渲染，调整多主机插件管理、Provider 设置、主机密码和访问控制，优化目录检索与文件树恢复。
- 采用上游的文件链接解析、时间线插件和 `schedules` 接口，保留 `status.summary`、状态栏、已有 Agent 计划任务、常用 Prompt、只读分享、选区引用及助手时间戳。保留会话作用域、完整消息历史和长对话分页。本轮没有下线 fork 功能。
- 历史和流式消息分别记录需要显示时间戳的回复。流式文本增长时避免重绘已挂载的历史消息，在发送和确认时继续显示已完成回复的时间戳。计划任务端到端测试精确匹配 Prompt 输入框，避免同时选中 Saved prompts 按钮。
- Server、CLI、Workflows、音频组件、桌面主进程编译、Web 导出、全仓类型检查、Lint、格式检查和 Git 空白检查通过。定向验证通过 2,649 项，含 App 单元测试 1,007 项、Chromium 组件测试 276 项、Client/Protocol 1,029 项、Server 324 项和 Chromium 端到端测试 13 项，另有 2 项跳过。通过源码、双亲差异与定向测试复核合并点。
- 本轮按此前约定执行源码同步、验证和推送，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-25 · `upstream/main` `5d3909a5b` / `0.22.4`

- 合入 `6de7255c6` 之后的 51 个提交。上游统一了输入框和已发送消息的命令、技能及文件标记，调整了设备接入、Provider 设置和实例存储，修复了 Claude 消息路由及异常退出后子 Agent 的运行状态。Workflows 升至 `0.3.0`。
- 采用上游 PromptLanguage、面板可见性订阅和聊天搜索辅助函数，保留 fork 的标签阅读位置、选区引用、只读分享、Prompt Library、完整用户消息历史及 100 条分页。聊天搜索测试用 120 轮对话验证跨页命中。会话范围规则、状态汇总和独立 Android 安装身份继续保留。本轮没有下线 fork 功能。
- 修复工作区标签测试的等待状态环、草稿依赖与无障碍断言，并让命令编辑器的撤销测试在 macOS 使用 Command+Z。npm ci、Server、CLI、Workflows、音频组件、桌面主进程编译、Web 导出、全仓类型检查、Lint 和格式检查通过。
- 定向测试通过 1,555 项，含 App 566 项、Server/Client/Protocol 893 项、Workflows 86 项和 Chromium 端到端测试 10 项，另有 1 项跳过。按 `flake.lock` 重算 Nix 依赖哈希。静态审查工具不可用，使用源码、双亲差异、Git 空白检查和定向测试复核。
- 按用户此前指定的范围执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-24 · `upstream/main` `6de7255c6` / `0.22.4`

- 合入 `4d7152be7` 之后的 61 个提交，包含紧凑布局的聊天切换优化、跨 Host 插件管理、设备邀请与账号界面、Claude/Codex Provider 实例目录和直连大文件上传。
- 采用上游的多 Host 批量查询和保留面板可见性状态。保留 Status Summary、聊天阅读位置、Composer 完整历史与引用、Prompt Library 和会话范围规则。待插入引用和输入框选区按 Host 与 Agent 隔离。
- npm ci、Server、CLI、Workflows、音频组件、桌面主进程编译、Web 导出、全仓类型检查、Lint 和格式检查通过。定向测试通过 362 项，含 App 106 项、Server/Protocol 247 项和 Chromium 端到端测试 9 项，另有 1 项跳过。Provider 快照用例串行重跑时将超时上限设为 20 秒。
- 按 `flake.lock` 重算 Nix 依赖哈希。静态代码审查工具不可用，使用源码、Git 差异和定向测试复核合并点。上游 bottom-sheet 补丁有 3 行上下文空白，补丁与上游一致，其余改动通过 Git 空白检查。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-23 · `upstream/main` `4d7152be7` / `0.22.3`

- 合入 `8e4c52a59` 之后的 86 个提交，接入 SQLite Agent/Workspace/Receipt 存储、多账户与按账号用量归因、Claude 动态目录、GPUI Ghostty Terminal、冷启动切换和访问凭据 UX。
- 采用上游的 AgentManager 持久化与存储 Agent 投影，保留 fork 的用量账本、Status Summary、常用 Prompt、文档分享、会话范围限制和移动端发布标识。原生 Composer 和聊天首屏尺寸继续使用 Status Bar 安全区规则。
- npm ci、Server、CLI、Workflows、音频组件、桌面主进程构建、Web 导出、全仓类型检查、Lint 和格式检查通过。定向测试通过 2,144 项，其中 Server 1,396 项（4 项跳过）、App 604 项、Protocol 63 项、Workflows 72 项和 Chromium 端到端测试 9 项。
- 按 `flake.lock` 重算 Nix 依赖哈希。静态 code_review 工具不可用，结合源码差异、Git 空白检查和定向测试复核合并点。上游 `packages/server/CLAUDE.md` 保留一处原有尾随空白。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-22 · `upstream/main` `8e4c52a59` / `0.22.2`

- 合入 `eb79cbc33` 之后的 44 个提交，接入冷启动聊天与工作区切换优化、已休眠 Agent 的配置与命令缓存、Claude 自定义模型保留、语音播放修复及 Workflows 0.2.1。
- 原生 Composer 的底部间距和聊天列表的首屏高度估算共同使用 Status Bar 的安全区规则。采用上游存储 Agent 投影和命令查询，保留用量账本、状态栏、常用 Prompt 和文档分享已有行为及会话范围限制。
- 依赖安装、Server、CLI、Workflows、音频组件、桌面主进程编译、Web 导出、全仓类型检查、Lint 和格式检查通过。1,914 项定向测试通过，包括 Server 1,329 项、App 单测 391 项、协议 63 项、Workflows 72 项、Chromium 组件 51 项和端到端测试 8 项。Server 另有 9 项跳过。
- 按 `flake.lock` 重算 Nix 依赖哈希。静态代码审查工具不可用，通过 Git 差异、源码和定向测试复核合并点。LegendList 上游补丁中的两处上下文空白原样保留，其余改动通过 Git 空白检查。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-21 · `upstream/main` `eb79cbc33` / `0.22.1`

- 合入 `559468d0b` 之后的 75 个上游提交，接入 SessionScope、插件调用权限、工作区屏幕拆分、侧栏字体缩放与 GPUI 渲染优化。
- 保留侧栏项目次级文字、运行状态的无障碍语义、Status Bar 和标签切换阅读位置。侧栏、归档与标签回归断言随上游测试整合迁移。为 Status Summary、Prompt Library 和文档分享接入 SessionScope 策略，受限会话无法调用这些 RPC，也不会收到相应结果或推送。
- 依赖安装、Server、CLI、Workflows、音频组件、桌面主进程和 Metro Web 导出通过。全仓类型检查、Lint、格式和 Git 空白检查通过。定向测试通过 1,848 项，其中 Server 1,144 项、App 单测 248 项、Client 和 Protocol 445 项、Chromium 端到端测试 11 项。
- 使用 `flake.lock` 固定的工具重算 Nix 依赖哈希。静态索引覆盖有限，结合源码差异和定向测试复核合并点。默认 Node 26 下提交钩子的 npm 示例安装报 `EALLOWSCRIPTS`，切换仓库指定的 Node 22.20.0 后钩子通过。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-20 · `upstream/main` `559468d0b` / `0.22.1`

- 合入 `fe00556ec` 之后的 101 个上游提交，接入 Web 富文本 Composer、语法高亮更新、可选 Ghostty VT 引擎、工作区模型拆分，以及计划任务末次运行延长后的恢复修复。
- 文件编辑和只读视图接入上游高亮，保留 fork 的 Review 选区和行定位。Composer 通过富文本编辑器接口保留选区引用、常用 Prompt 插入及 Prompt Index 完整历史。保留 Status Bar、Prompt Library、Codex 用量账本和移动端发布标识。Server 构建同时产出 Ghostty WASM 和 fork 模型定价许可文件。
- 适配富文本浏览器测试的选区读取及平台快捷键，为桌面菜单测试补上 Electron 应用名。依赖安装、Server、CLI、Workflows、音频组件、桌面主进程编译、全仓类型检查、Lint、格式检查及 Metro Web 导出通过。
- 1,859 项定向测试通过，包含 Server 662 项、Client、Protocol 与 Highlight 559 项、App 单测 294 项、Chromium 组件 117 项、CLI 107 项、Desktop 14 项、脚本 99 项及 Playwright 7 项。另有 1 项桌面测试因平台条件跳过。
- 按合并后的锁文件重算 Nix 依赖哈希。静态审查覆盖有限，已核对合并点的源码差异和定向测试。Git 空白检查报告上游生成文件及高亮依赖补丁中的原有空白，相关文件与上游一致，其余改动通过。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-19 · `upstream/main` `fe00556ec` / `0.21.6`

- 合入 `b56e33ce8` 之后的 98 个上游提交，采用标签页生命周期协调与子 Agent 归档、按需语法高亮、协议验证器精简、Codex 拒绝处理和听写重试。
- 保留 fork 的文件 Review 行定位、Codex 用量计算、异步子 Agent 状态和移动端发布标识。三组 fork 测试接入上游临时目录辅助函数，Git 差异测试使用规范化的临时路径，移动端标签恢复测试等待菜单退场后再关闭标签切换面板。本轮未下线 fork 功能。
- 依赖安装、Server、CLI、Workflows、音频组件、桌面主进程编译、全仓类型检查、Lint、格式、Git 空白检查和 Metro Web 导出通过。定向验证通过 2,173 项，包含 Server 1,142 项、App 单测 320 项、Client、Protocol 与 Relay 476 项、Chromium 组件 34 项、CLI 50 项、Desktop 24 项、发布脚本 118 项及 Playwright 9 项。11 项桌面测试因平台条件跳过。
- 按合并后的锁文件重算 Nix 依赖哈希。代码审查的静态索引覆盖有限，结合 Git 差异、源码和定向测试核对合并点。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-18 · `upstream/main` `b56e33ce8` / `0.21.6`

- 合入 `c0282294d` 之后的 89 个上游提交，采用活跃工作区 Git 观察、空闲工作区按需刷新、桌面私有本机 IPC、回合拆分、计划表单本地化和 Composer 文件引用撤销与重做。
- 计划表单接入上游翻译，保留已有 Agent 的选择及编辑。Composer 继续从 Prompt Index 读取完整消息历史，保留上游文件引用撤销与重做。时间线接入上游回合拆分，保留已完成回复的时间戳。Status Bar 订阅和项目配置订阅各自在会话释放时清理。本轮未下线 fork 能力。
- 依赖安装、Server、CLI、Workflows、音频组件、桌面主进程编译、全仓类型检查、Lint、格式、Git 空白检查和 Metro Web 导出通过。1,952 项定向验证通过，其中 Server 1,064 项、App 单测 353 项、Client、Protocol 与 CLI 393 项、桌面 112 项、Chromium 组件 22 项及 Playwright 8 项。Server 有 4 项跳过。
- 桌面打包静态测试有一项 macOS 签名权限断言失败，在合并前的 fork 基线复现。代码审查工具返回 Git 差异，符号索引不可用，合并点另行核对源码并执行定向测试。使用 `flake.lock` 固定的工具重算 Nix 依赖哈希。
- 本轮执行源码同步、验证和推送，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-17 · upstream/main c0282294d / 0.21.5

- 合入 60526f7d0 之后的 62 个上游提交。接入 GitHub Enterprise 登录前置检查、结构化输出、工作区与标签生命周期优化、Claude 模型发现隔离、MCP 更新已关闭 Agent、Mermaid 和代码块复制修复、Codex/Pi/OpenCode 会话恢复改进，以及本机 IPC 和网络认证的后续修复。
- 保留 fork 的生产移动端标识、完整 Composer 消息历史、选区引用、文档分享、usage ledger、计划任务已有 Agent 目标、Status Bar 和工作区项目名显示。Composer 与 Review Feedback 接入上游的 WorkspaceRef 归属，Codex 用量增量和模型价格计算继续保留。
- npm ci、Server、CLI、Workflows、音频组件、桌面主进程编译、全仓类型检查、Lint、格式检查和 Metro Web 导出通过。定向验证通过 1,409 项，其中 Server 1,069 项、App 单测 168 项、Client、Protocol 与 Desktop 47 项、发布脚本 118 项及 Playwright 7 项。另有 3 个 CLI IPC/认证测试脚本通过，Server 有 1 项跳过。
- Playwright 覆盖 Composer 消息历史、Explorer 关闭后的补全定位、MCP token 和 owner approval、无项目工作区侧栏。静态审查返回当前 Git 差异证据，覆盖有限，结合源码和定向测试复核。
- 按合并后的锁文件重算 Nix 依赖哈希。上游 react-native-gesture-handler 补丁原样保留，其中补丁上下文行触发 Git 空白检查，其余改动通过。
- 本轮执行源码同步和验证，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-16 · `upstream/main` `60526f7d0` / `0.21.5`

- 合入 `135206674` 之后的 31 个上游提交。接入统一侧栏工作区行、私有本机 IPC、localhost 网络认证、MCP 登录审批、插件 Agent 结构化输出、移动端 Nightly 和紧凑附件行。
- 统一侧栏行继续显示脱离项目分组的项目名，保留工作区标题偏好和状态栏置顶。Composer 接入上游附件行，保留 fork 的完整消息历史、常用 Prompt 和选区引用。稳定版 Android、iOS 及 iOS Nightly 保留 `com.teamharness.paseo`，Android Nightly 使用独立的 `sh.paseo.nightly`。
- `npm ci`、Server、CLI、Workflows、音频组件、桌面主进程编译及 Metro Web 导出通过。全仓类型检查、Lint、格式和 Git 空白检查通过。定向验证通过 1,354 项，其中 Server 959 项、App 单测 178 项、Client、Protocol 与 Desktop 47 项、发布脚本 118 项、Chromium 组件 45 项及 Playwright 7 项。另有 3 个 CLI IPC 与认证测试脚本通过，Server 有 5 项跳过。
- 按合并后的锁文件重算 Nix 依赖哈希。静态索引失败，合并点通过 Git 差异、源码和定向测试复核。
- 本轮执行源码同步和验证，跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-15 · `upstream/main` `135206674` / `0.21.4`

- 合入 `af682ea5a` 之后的 30 个上游提交。接入无项目工作区、持久 Agent 订阅、外部 MCP 客户端连接、计划文件缓存及上游 Nightly 构建支持。
- 保留 fork 的移动端发布标识、工作区标题偏好、Agent 用量账本和已有 Agent 计划目标。状态栏置顶改用支持无项目工作区的侧栏接口。
- `npm ci`、Server、CLI、Workflows、音频组件、桌面主进程编译及 Metro Web 导出通过。全仓类型检查、Lint 和格式检查通过。定向验证通过 1,224 项，其中 Server 818 项、App 单测 190 项、Protocol 和 CLI 87 项、发布脚本 88 项、Chromium 组件 33 项、Playwright 8 项。Server 另有 4 项跳过。
- Playwright 验证了无项目工作区的状态栏置顶和导航。新建用例使用平台对应的快捷键，重载后打开原 Agent 标签检查历史。MCP 用例等待 daemon 应用默认访问权限后再验证工具列表。
- 按合并后的锁文件重算 Nix 依赖哈希。静态审查覆盖有限，结合 Git 差异、源码和定向测试复核。上游 `app-builder-lib` 补丁原样保留，其中一行补丁上下文触发 Git 空白检查，其余改动通过。
- 本轮范围为源码同步和验证，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-14 · `upstream/main` `af682ea5a` / `0.21.3`

- 合入 `c6aea72d0` 之后的 26 个提交，接入归档预览、关闭标签恢复、聊天回合折叠、后台阅读位置恢复、插件 AgentChat 模型同步和 Codex 会话导入修复。
- 采用上游回合折叠状态，保留 Threadshare、完成回合时间戳和完整 Prompt 历史。浏览器用例分别验证返回工作区时保留阅读位置、切换同一工作区的聊天标签时跟随最新消息。紧凑布局的标签恢复测试复用共享的弹窗遮罩点击逻辑。
- `npm ci`、Server、CLI、Workflows、音频组件、桌面主进程构建及 Metro Web 导出通过。全仓类型检查、Lint、格式和 Git 空白检查通过。定向测试通过 1,533 项，其中 Server 780 项、App 单测 290 项、Chromium 组件测试 79 项、Client、Protocol 与插件 373 项及 Playwright 11 项。服务端测试另有 4 项跳过。
- 按合并后的锁文件重算 Nix 依赖哈希。静态索引失败，合并点经 Git 差异、源码和定向测试复核。
- 本轮范围为源码同步和验证，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-13 · `upstream/main` `c6aea72d0` / `0.21.1`

- 合入 `dca8a943f` 之后的 42 个提交，接入命令中心的归档页、紧凑侧栏用量、新工作区创建状态、Composer 消息引导、子目录工作区的 Changes 操作，以及 Android 稳定性和语音识别修复。
- Composer 接入上游的消息引导条件，继续使用 fork 的完整 Prompt 历史。文件选区 Review 弹窗使用上游的 `desktopHeight="auto"`。回合测试验证新增的完成时间戳占位和服务端确认后的行位置，紧凑状态栏测试等待工作区按钮可点击。
- `npm ci`、Server、CLI、Workflows、音频组件、桌面主进程及 Metro Web 导出通过。全仓类型检查、Lint 和格式检查通过。定向验证通过 2,134 项，其中 Server 1,545 项、App 单测 348 项、Chromium 组件测试 157 项、协议 64 项、桌面 14 项及 Playwright 6 项。
- 两项 macOS 签名权限断言在合并前的 `99e8a4497` 上也复现。Nix 依赖哈希按合并后的锁文件重算。上游 SVG 和 Unistyles 补丁有 56 行补丁上下文触发 Git 空白检查，其余改动通过。静态审查覆盖有限，合并点另经源码和定向测试复核。
- 本轮范围为源码同步和验证，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-12 · `upstream/main` `dca8a943f` / `0.21.1`

- 合入 `4f65e6b3c` 之后的 16 个提交，接入命令中心搜索、紧凑侧栏、Agent 回合与工具调用转场、图片缓存、本地认证和语音模式重载修复。
- 保留 Threadshare 的 JSONC 脱敏和 Metro ESM 入口，按上游依赖策略锁定 `jsonc-parser` 为 `3.3.1`。将切换 Agent 时的展开状态清理移入上游的回合控制逻辑，保留 fork 的分享范围选择和其他既有能力。
- `npm ci`、Server、CLI、Workflows、音频组件、桌面主进程构建和 Metro Web 导出通过。全仓类型检查、Lint、格式和 Git 空白检查通过。Server 852 项、App 单测 608 项、Chromium 组件测试 78 项、其他 workspace 412 项，共 1,950 项定向测试通过。
- 使用 `flake.lock` 固定的 `prefetch-npm-deps` 更新 Nix 依赖哈希。静态审查覆盖有限，另用源码、Git 差异和定向测试复核合并点。
- 本轮执行源码同步和验证，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-11 · `upstream/main` `4f65e6b3c` / `0.20.3`

- 合入 `83829ce20` 之后的 54 个上游提交，解决 5 个文件的冲突。接入响应式布局、新工作区直达入口、侧栏与插件贡献更新、服务端资源管理和会话导入修复。
- 采用上游项目图标、工作区元数据布局与并行构建入口，保留 fork 的工作区标题偏好、项目名和状态标签、Web + Server 打包脚本，以及 Composer 与底部状态栏间距测试。
- Server、CLI、Workflows、音频组件和桌面主进程编译通过。全仓类型检查、Lint、格式检查通过。Server 631 项、Client 309 项、App 98 项定向测试通过。Chromium 5 项组件测试、8 项端到端用例通过，覆盖侧栏、置顶、状态栏导航、新工作区入口、Composer 间距和文件 Review。
- 静态审查覆盖有限，结合 Git 差异、源码和定向测试复核侧栏。上游 Draggable FlatList 和 Unistyles 补丁原样保留，三个补丁上下文行触发 Git 空白检查。其余改动通过检查。
- 本轮范围为源码同步和验证。

### 2026-12-10 · `upstream/main` `83829ce20` / `0.20.3`

- 合入 `10865fa31` 之后的 20 个上游提交。接入 Agent 心跳列表与侧栏计数、Android 聊天图片加载优化、上传帧和落盘校验、带空格路径的文件链接及桌面启动目录恢复。
- Assistant 消息组件接入上游的图片缓存参数，保留 fork 的时间显示和选区引用。上游心跳入口复用计划数据，fork 的已有 Agent 计划创建与编辑表单继续保留。
- Server、CLI、Workflows、音频组件和桌面主进程编译通过。全仓类型检查、Lint、格式检查及 Git 空白检查通过。Server 690 项通过、4 项跳过，Client 321 项、App 164 项通过。Chromium 5 项通过，覆盖心跳、启动目录和 Assistant 引用。
- Assistant 时间戳用例在本轮和 12 月 9 日基线 `d6f13577d` 均失败。两次都显示独立时间，而用例要求段末括号时间。静态审查覆盖有限，结合 Git 差异、源码和定向测试复核。
- 本轮在隔离工作区同步和验证源码，跳过安装包构建、OSS 上传及 Lark 通知。

### 2026-12-09 · `upstream/main` `10865fa31` / `0.20.2`

- 合入 `61080a014` 之后的 53 个上游提交，解决 9 个文件的冲突。接入侧栏等待态和归档工作区、队列发送优化、Changes 提交历史滚动及按 Agent 隔离的 MCP 鉴权。
- 保留 fork 的用量账本、状态栏历史多 Host 筛选、File/Changes Review 汇总和工作区标题偏好。状态分组和置顶工作区继续支持通过显示偏好展示项目名。
- Server、CLI、Workflows、音频组件和桌面主进程编译通过。全仓类型检查、Lint 和格式检查通过。Server 729 项、App 90 项定向测试通过。7 项 Chromium 端到端用例通过，覆盖侧栏状态与置顶、归档进度指示器、状态栏导航和文件 Review。更新了侧栏测试对当前显示偏好、运行环和归档进度的断言。
- 静态索引后端失败，通过 Git 差异、源码和定向测试复核。上游 Unistyles 补丁原样保留，其中两处补丁上下文行触发 Git 空白检查，其余改动通过。
- 本轮在隔离工作区同步、验证和提交源码，跳过安装包构建、OSS 上传及 Lark 通知。

### 2026-12-08 · `upstream/main` `61080a014` / `0.20.1`

- 合入 `becf09459` 之后的 45 个上游提交。接入 Changes Diff 卸载与滚动恢复、GPUI 渲染优化、侧栏交互、导入会话分页、闰日计划与 Codex 模型推理档位修复。
- Changes 继续使用 fork 的 File/Changes Review 汇总和固定 Agent 增量投递，合并冲突处保留上游的 Diff 滚动恢复。保留 fork 的已有 Agent 计划表单、Codex 用量记账与状态栏。
- Server、CLI、Workflows、音频模块和桌面主进程编译通过。全仓类型检查、Lint、格式检查和 Git 空白检查通过。Server 787 项通过、4 项跳过，App 303 项单测和 29 项 Chromium 组件测试通过，CLI 47 项通过。Chromium 9 项端到端用例通过。
- Tooltip 浏览器用例的滚动距离触发了视口边缘限制。调整该用例的距离后，定位与裁切断言通过。静态审查覆盖有限，结合 Git 差异、源码和定向测试复核 Changes 行为。
- 本轮范围为源码同步、验证和台账，跳过安装包构建、OSS 上传与 Lark 通知。

### 2026-12-07 · `upstream/main` `becf09459` / `0.19.3`

- 合入 `7924d866` 之后的 118 个上游提交，解决 9 个文件的冲突。接入上游键盘作用域及组合键、KaTeX、Lucide 单图标导入和 Codex 导入设置。
- 保留 Composer 选区引用、Threadshare 的 JSONC 配置读取、已有 Agent 的计划表单及 Codex 用量回合 ID。文件 Review 评论框迁到上游 `FormTextInput`，继续支持选区评论和汇总。
- Server、CLI、Workflows、音频组件及桌面主进程编译通过。全仓类型检查、Lint 和格式检查通过。Server 693 项、Client 303 项、App 122 项定向测试通过。Chromium 7 项通过，覆盖 Composer 历史和引用、文件 Review、已有 Agent 的计划编辑及组合键。
- 静态审查覆盖有限，结合 Git 差异、源码和相关测试复核。上游的 `react-native-paste-input` 补丁原样保留，它包含 6 处触发 Git 空白检查的行，其余改动通过空白检查。
- 本轮在隔离工作区完成源码同步和验证。按本轮范围跳过安装包构建、OSS 上传和 Lark 通知。

### 2026-12-05 · `upstream/main` `7924d866` / `0.19.1`

- 合入 `37c5f745` 之后的 87 个提交并升级至 `0.19.1`。上游新增插件 AgentChat、作者定义的面板参数和身份、Composer Pill、Panel/Screen 导航、PluginTab 标题、实时 daemon 密码管理、桌面插件 Helper 权限和多项 CLI、终端、Provider 与连接修复。
- 保留 fork 的 Review 文档分享、引用插入、状态摘要、Prompt Library、用量账本、旧 Host 兼容、完整 Composer 历史和桌面音频签名权限。冲突处接入上游 AgentComposer 分层、文件面板挂载键、Host 认证状态比较、SQLite 队列回合收尾及 Codex unattended 配置，同时保留 fork 的运行时行为。
- Server 13 个定向测试文件 1,110 项通过，App 12 个单测文件 209 项通过，9 项 Chromium 插件回归通过。构建依赖栈、全仓类型检查、Lint 和格式检查通过。静态 Review 覆盖不完整，已结合源码、Git 差异和定向测试核对。
- 本轮范围为源码同步、验证和台账。未构建 DMG、Web + Server 包或 APK，未上传 OSS，未发送 Lark。合并在隔离工作区完成，主 daemon 监听 PID 为 `94722`，健康检查返回 HTTP 200。

### 2026-12-03 · `upstream/main` `37c5f745` / `0.19.0-beta.1`

- 合入 `bac45474` 之后的 60 个提交。消息队列与时间线共用 `paseo.db`，并接入上游的 SQLite 存储加固、队列会话模式边界、Composer 后续草稿保护及插件修复。此前 fork 远端未包含中间版本的 JSON 队列，沿用上游 SQLite 初始化。
- Review 投递复用新版 Composer 提交流程，保留当前草稿和按评论修订记账的行为。文件面板接入上游的 Host 连接状态，继续复用预览目标做下载和文档分享。
- Server、CLI、Workflows、音频组件及桌面主进程编译通过。全仓类型检查、Lint、格式检查通过。服务端 178 项、App 112 项定向测试通过，另有 5 项 Chromium 用例覆盖草稿与排队、文件 Review 和已有 Agent 的计划编辑。静态工具仅返回 Git 差异，相关行为另经源码和测试核对。
- 本轮范围为源码同步和验证。合并在隔离工作区完成。主 daemon 的监听 PID 为 `80088`，健康检查返回 HTTP 200。

### 2026-12-02 · `upstream/main` `bac45474` / `0.18.2`（12 月 3 日补齐）

- 合入 `6e1dbe31` 之后的 61 个提交，解决 13 个文件的冲突，合并提交为 `d7bf33edfc76b8aea4a7b0b77f4e6268ecf47828`。采用上游 daemon 消息队列，Review 收到入队确认后记录投递，旧 Host 沿用 Composer 的发送行为。
- 保留完整 Prompt 历史、已有 Agent 的计划入口、Threadshare 和用量兼容。文档分享接入 daemon 状态目录访问限制。旧版用量最终响应过滤其客户端无法解析的 `not_fetched`，流式更新继续传递该状态。
- 构建、全仓类型检查、Lint、格式化和 420 项定向测试通过。静态索引过期且覆盖有限，冲突处另经源码和测试核对。

### 2026-12-01 · `upstream/main` `6e1dbe31` / `0.18.2`

- 合入 `95a90f52` 之后的 68 个提交。上游引入 SQLite 时间线与会话内 Provider 切换，改进缓存会话重开、连接替换后的同步、工作区恢复、Agent 工具设置及工作树归档。
- Daemon 启停接入 SQLite 时间线，保留独立的用量账本和状态汇总。Provider 子 Agent 的异步活动检查迁移到上游异步接口，保留父回合结束后的活动判断。保留旧 Host 的有界时间线分页、Prompt Library、Review 和 MAIForce 共享配置兼容。
- Threadshare 用时间线行锚点匹配 Prompt 索引，沿用 v1 导出格式。Provider 切换标记及其会话 ID 留在本地历史中。
- Server、CLI、Workflows、音频组件和桌面主进程编译通过。全仓类型检查、Lint、格式化与 1,039 项定向测试通过。启动测试另有 30 项未纳入本轮筛选。4 项 Chromium 用例覆盖 Provider 切换与重载、连接替换、Composer 历史和文件 Review。静态索引覆盖有限，交叉点另经源码、Git 差异和相关测试复核。
- 本轮执行源码同步。合并在隔离工作区完成，主工作区保留四处未提交的文档删除。主 daemon 监听 PID 为 `45431`，健康检查返回 HTTP 200。

### 2026-11-30 · `upstream/main` `95a90f52` / `0.18.1`

- 合入 `b1677e58` 之后的 36 个提交。上游新增 Workflows workspace，修复桌面 CLI 参数传递和日志分页，改进 Host 连接期间的计划页、聊天记录缓存、模型选择和移动端输入。
- 持久化配置接入上游的严格插件来源校验，保留 fork 的 `bundledPlugins` 和 `daemon.autoContinue`。协议接入上游的字段兼容改进，保留状态汇总、Prompt Library、文档分享和旧 Host 时间线分页。
- Server、CLI、Workflows、音频组件及桌面主进程编译通过。全仓 typecheck、lint、format 和 1,081 项定向测试通过，其中 Server 481 项、App 226 项、Client、协议、CLI 与桌面 361 项、Workflows 13 项。5 项 Chromium 用例覆盖 Composer 焦点和历史、Host 连接期间的计划页及状态栏。静态索引有覆盖缺口，配置冲突另经源码、Git 差异和测试核对。
- 本轮执行源码同步。合并在隔离工作区完成，主工作区四处未提交的文档删除均保留。主 daemon 监听 PID 为 `64246`，健康检查返回 HTTP 200。

### 2026-11-29: `upstream/main` `b1677e58` / `0.18.1`

- 合入 `6d8938e26` 之后的 55 个提交，涵盖模型选择、文件操作、图片附件上传、CLI 启动、既有 Agent 计划列表、Provider 用量遥测及终端修复。
- 将状态汇总、Prompt Library、文档分享和旧用量响应兼容迁入上游 `DaemonClientCore`。Codex 接入上游限额遥测，保留按 turn 核算 token 和费用。Diff 文件操作复用上游入口，保留 Review 汇总并接入新版纯文本发送接口。已有 Agent 计划编辑、完整 Composer 历史、旧 Host 时间线分页和 MAIForce 共享配置继续保留。
- Server、CLI、音频组件和桌面主进程编译通过，全仓 typecheck、lint、format 及 1,437 项定向测试通过。5 项 Chromium 用例覆盖 Review、跨 Provider 搜索、Composer 历史、已有 Agent 的计划编辑和状态栏。Review 用例改为等待正文出现再模拟选区。静态索引存在覆盖缺口，交叉点另经 Git 差异、源码和测试复核。
- 本轮执行源码同步。合并在隔离工作区完成，主工作区的四处文档删除保留。主 daemon 的监听 PID 为 `55337`，健康检查返回 HTTP 200。

### 2026-11-28: `upstream/main` `6d8938e26` / `0.18.1`

- 合入 `74c33b03d` 之后的 47 个提交。上游更新了远程工作区浏览器路由、长 Diff 渲染和语法高亮、Composer 自动补全和流式回复、Agent Profile 系统 Prompt、Host 元数据指令，以及 OpenCode、Pi、ACP 和移动端行为。
- Composer 接入上游自动补全和流式更新，保留完整 Prompt 索引、Prompt Library 与选区引用。保留已有 Agent 计划的 Prompt 编辑、旧 Host 时间线的有界分页、状态栏与 usage ledger、Review、Threadshare、MAIForce 共享配置及 fork 移动端安装身份。上游企业用量卡片继续使用 Provider 数据。
- 更新的手势依赖补丁安装成功。Server、CLI、音频组件和桌面主进程编译通过，全仓 typecheck、lint、format 通过。Server 545 项、App 242 项、Client、协议、CLI、高亮与桌面 462 项定向测试，以及 iOS 审核逻辑 15 项均通过。Chromium 6 项通过，覆盖 Composer 历史与自动补全、Diff 高亮、已有 Agent 计划和中文输入、状态栏导航。代码索引失败，交叉点通过 Git 差异和相关测试复核。
- 本轮执行源码同步。合并在隔离工作区完成，保留主工作区四处未提交的文档删除。主 daemon 6767 的监听 PID 为 `99738`，健康检查返回 HTTP 200。

### 2026-11-27: `upstream/main` `74c33b03d` / `0.17.5`

- 合入 `e51bb7b8c` 之后的 29 个提交，涵盖设备与 Host 设置导航、按设备配置通知和插件通知、归档恢复、时间线 rewind 恢复、工作树归属、Git 后台抓取和桌面更新。
- 通知测试同时接入上游推送工厂和 fork 的状态汇总服务。时间线接入上游 epoch 恢复，旧 Host 仍使用 canonical 100 条分页。保留 Status Bar 和 usage ledger、Prompt Library、Review、Threadshare、完整 Composer 历史和 MAIForce 共享配置兼容。
- Server、CLI、音频组件和桌面主进程编译通过，全仓 typecheck、lint、format 通过。Server 486 项、App 330 项、Client、协议与桌面 405 项定向测试通过。Chromium 5 项通过，覆盖通知偏好、设置页导航、Host 选择与状态栏。静态审查范围有缺口，冲突处另经源码、Git 差异和通知测试核对。
- 本轮范围为源码同步。安装包、OSS 上传和 Lark 通知均跳过。隔离工作区承载合并，主工作区原有四处文档删除保留。6767 健康检查返回 HTTP 200，监听 PID 为 `98047`。

### 2026-11-26: `upstream/main` `e51bb7b8c` / `0.17.4`

- 合入 `311728a78` 之后的 40 个提交，涵盖侧栏多选归档、Agent Profile 和项目创建、插件命令启动和重载、OpenCode v2、Claude MCP、移动端选区与布局，以及 Web 样式和 Portal 性能修复。
- 侧栏采用上游多选逻辑，多选时位置由复选框占用，普通行和置顶行保留项目上下文、状态环和加载提示。继续保留 Status Bar/usage ledger、多 Host、Prompt Library、Review、Threadshare、完整 Composer 历史、旧 Host 时间线兼容、异步子 Agent 和 MAIForce 共享配置兼容。本轮没有下线 fork 功能。
- 重新安装依赖并验证更新的四个依赖补丁。Server 和音频 workspace 构建、全仓 typecheck、lint、format 均通过。Server 623 项、Client/协议 297 项、App 181 项定向测试均通过。状态栏单测模拟本机 daemon 查询，仍使用真实 Host 徽标逻辑。Chromium 首次在 Metro 预热时超时，重跑后侧栏两种分组多选和状态栏桌面、紧凑布局共 4 项通过。静态审查索引存在覆盖缺口，冲突处另经源码和测试核对。
- 本轮仅同步源码。安装包、OSS 上传和 Lark 通知均跳过。合并在隔离工作区完成，主工作区原有四个文档删除保留。主 daemon 6767 的监听 PID 为 `2513`，健康检查返回 HTTP 200。

### 2026-11-25: `upstream/main` `311728a78` / `0.17.4`

- 合入 `ff27da07b` 之后的 9 个提交。上游更新了 Host 选择器的图标、连接类型和延迟显示，支持配置非 `origin` 远端的推拉，跳过未授权的跨仓库工作树清理命令，直接运行已解析的 forge CLI，按当前 OpenCode 安装选择用量登录存储，并停止空闲插件 IPC 心跳。
- 状态栏置顶列表复用侧边栏的 Host 徽标选择逻辑，读取上游的外观设置并继续在置顶项跨 Host 时显示徽标。会话状态比较同时保留 Host 类型和 fork 的聊天分享配置。核对未发现需要下线的重复实现，MAIForce 配置兼容仍保留。
- Server 和音频 workspace 构建、全仓 typecheck、lint、format 通过。Client、协议和 OpenCode Go 定向测试 341 项通过，Server 396 项通过、2 项跳过。App 的 Host 与 Git 定向测试、会话和状态栏单测通过，Host 外观与状态栏 Chromium 用例 4 项通过。本轮仅同步源码。

### 2026-11-24: `upstream/main` `ff27da07b` / `0.17.4`

- 合入上游自 `0273b6b61` 之后的 287 个提交，版本进入 `0.17.4`。本轮包含 Provider 安装与更新、Provider 页面和诊断、turn metrics、聊天轨道与内容宽度、OpenCode Go/OpenRouter 用量、Antigravity 与 Goose/Hermes Provider、消息 steering、工作区恢复、Android/iOS 输入与布局、Hub 自包含触发器、多 forge 变更请求观察和发布流程修复。
- 采用上游的 Provider 安装、Provider 页面、turn metrics、聊天轨道、保留式文件预览、内容宽度、用量展示、Provider catalog 和跨平台修复。冲突处保留 fork 的聊天分享与 Threadshare 文档分享、Prompt Library、Review 选区评论与汇总、Status Summary/usage ledger、多 Host 过滤、canonical 100 条时间线、异步子 Agent、固定签名和三包发布链路。未发现上游已提供等价能力的 fork 专属路径，本轮没有下线 fork 产品能力。
- `strategy-web.tsx` 接入上游的有效内容宽度计算和历史测量失效处理；turn footer 同时保留分享按钮并接入上游 turn metrics；Agent stream 使用上游聊天轨道开关，同时保留 fork 的 chat share capability 查询；文件 Source 视图保留 Review surface 并接入上游 Preview/Source 保持挂载；client/server 冲突合并双方的 Provider installation、Prompt Library、Status Summary 和 session metrics 契约。
- 主 daemon 6767 仅做 PID/健康检查，不重启、不停止；GitHub fetch 使用本机 `127.0.0.1:7890` HTTP/HTTPS 代理。`npm run build:server`、`npm run typecheck`、`npm run lint` 和 `npm run format` 已通过；受影响定向测试为 app unit 25 项、app browser 15 项、client 268 项、server agent projections 26 项，全部通过。浏览器测试前补齐上游新增的两个 Lucide test stub。
- 修复共享 `~/.paseo/config.json` 与 MAIForce 主机配置的兼容性：保留 `daemon.autoContinue` 和顶层 `bundledPlugins`，避免新桌面 CLI 因未知键拒绝读取现有配置；新增回归测试，server 配置定向测试 69 项通过。
- 从该 merge commit 构建并验证 Apple Silicon DMG。标准 APFS 产物为 `packages/desktop/release/Paseo-0.17.4-arm64-standard.dmg`，大小 218193407 bytes，SHA-256 为 `488aa5cd635f00ae2b058d56500a70d16c59c10dd9ec70eaf59b4c1a35e72a90`；`hdiutil verify`、arm64 架构、应用版本 `0.17.4`、内置 server 版本 `0.17.4`、bundle 内容和 `codesign --verify --deep --strict` 均通过。构建产物 CLI 已在现有 `~/.paseo` 上成功返回运行中的 daemon，6767 PID 仍为 `7283`，健康检查返回 200。当前机器没有 `Paseo Local Code Signing` 证书，本次显式使用 ad-hoc 签名且未公证，`spctl` 仍会拒绝该包，未启动构建产物。

### 2026-11-16: `upstream/main` `0273b6b61` / `0.16.0-beta.2`

- 合入上游自 `2bd9e9d87` 之后的 41 个提交：Command Center 标签页、最近/归档工作区和目录搜索，内置插件 Gallery，Usage 卡片排序与 Host 选择，弹出层定位与键盘焦点环，归档工作区恢复、命令中心筛选、主机重连恢复、Claude session cron 保活、dictation 错误透传、完成通知预览，以及相关协议、服务端和浏览器回归测试。
- 采用上游 Command Center、插件 Gallery、Usage/归档工作区、主机恢复、Provider 生命周期和 UI 可访问性实现；冲突仅涉及 `use-agent-history.ts`，保留 fork 的多 Host `serverIds` 过滤，同时接入上游的 `searchableHostsOnly` 与 `keepPreviousResults` 语义。Status Bar/usage ledger、Host Prompt Library、Review/Threadshare 文档分享、完整 Composer 历史与引用、canonical 100 条分页、异步子 Agent、replacement 恢复、项目上下文与状态环、固定签名三包发布链路继续保留。本轮没有下线 fork 产品能力。
- 主 daemon 6767 仅做 PID/健康检查，不重启、不停止；GitHub SSH fetch 使用本机 SOCKS5 `127.0.0.1:7891`（HTTP `127.0.0.1:7892` 可用，默认 `7890` 的 HTTPS 握手失败）。
- 合并提交：本轮同步 merge commit（见 Git 历史）；类型检查、lint、format、受影响定向测试和三类安装包验证按本轮发布步骤执行。

### 2026-11-15: `upstream/main` `2bd9e9d87` / `0.16.0-beta.2`

- 合入上游自 `21709812b` 之后的 49 个提交：Agent replacement 前台 mutation lane 与取消确认、后台/跨 Host Agent 恢复、Codex/OpenCode/Pi 生命周期、插件侧边栏扩展点、Changes/文件预览/聊天历史滚动、Android 触控与键盘、Composer 和设置布局、usage/sidebar 错误展示、worktree/归档安全检查，以及相关协议、文档和回归测试。
- 采用上游 Agent replacement 前台队列实现，解决并发替换/Stop 竞态；保留 fork 的 Status Bar/usage ledger、Host Prompt Library、Review/Threadshare 文档分享、完整 Composer 历史与引用、canonical 100 条分页、异步子 Agent、项目上下文与状态环、固定签名三包发布链路。侧边栏冲突合并上游 `backdrop` 支持，同时保留 fork 的 branch 标题模式和项目次级上下文。本轮没有下线 fork 产品能力。
- 主 daemon 6767 仅做 PID/健康检查，不重启、不停止；GitHub fetch 使用本机 ClashX `127.0.0.1:7892` HTTP 代理（默认 `7890` TLS 握手失败）。
- 合并后的 typecheck、lint、format、受影响定向测试和三类安装包验证将在本轮后续发布步骤完成。

### 2026-11-13: `upstream/main` `21709812b` / `0.16.0-beta.2`

- 合入上游 1 个 Codex 历史读取修复：当 image-heavy 的 `thread/items/list` 100 条页面超过 app-server 行限制时，按同一 cursor 将页大小递减重试，只有单条仍无法容纳时才展示历史过大警告；补充了对应回归测试。
- 采用上游实现。该改动位于 Codex provider 的历史读取链路，与 fork 的客户端 canonical 100 条 timeline 分页兼容层不冲突；Status Bar/usage ledger、Host Prompt Library、Review/Threadshare、完整 Composer 历史、异步子 Agent、replacement 恢复和固定签名三包发布继续保留。本轮没有下线 fork 产品能力。
- 合并提交为 `f8aebc366`。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅检查 PID/健康，不重启、不停止；GitHub fetch 使用本机 `127.0.0.1:7890` 代理。

### 2026-11-13: `upstream/main` `d426088c3` / `0.16.0-beta.2`

- 合入上游自 `68818067f` 之后的 7 个提交：工作区无关 Agent 更新不再触发屏幕重渲染，OpenCode V2 工具目录发现、Mermaid 坐标渲染、workspace scripts 慢速配置检查、ACP 失败工具历史、Composer recall journey，以及 Android 终端实体箭头键修复。
- 采用上述上游实现；fork 的 Status Bar/usage ledger、Host Prompt Library、Review/Threadshare、完整 Composer 历史数据源、canonical 100 条兼容、异步子 Agent 生命周期、replacement 恢复、项目上下文与状态环、固定签名三包发布继续保留。Composer recall 测试和 Android 硬件键盘改动与 fork 历史导航共用上游输入边界，无重复路径；本轮没有下线 fork 产品能力。
- 合并提交为 `3ef7c5b00`。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅检查 PID/健康，不重启、不停止；GitHub fetch 使用本机 `127.0.0.1:7890` HTTPS 代理。

### 2026-11-12: `upstream/main` `68818067f` / `0.16.0-beta.2`

- 合入上游自 `f68480482` 之后的 19 个提交并升级至 `0.16.0-beta.2`：Codex 重连与警告展示、Pi resumed subagent 状态和历史、ACP Prompt token usage、工作区取消归档时恢复 Agent、宽屏侧边栏原地重命名、长用户消息首帧折叠、工具文件按钮嵌套修复，以及插件后台工作计数和退出清理。
- 采用上述上游实现；侧边栏原地重命名继续保留 fork 的项目次级名称和状态环语义。Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 增量投递、Threadshare 对话与文档分享、完整 Composer 历史与引用、Assistant 时间、canonical 100 条旧 Host 兼容、异步子 Agent 生命周期、replacement 条件恢复及固定签名三包发布继续保留。本轮无冲突，没有下线 fork 产品能力。
- `npm run build:server`、typecheck、lint、format 与定向测试 729 项通过（Server/plugin 655、App 68、Chromium 6）。Agent Manager 测试使用 server 自有 Vitest 配置；首次根配置缺少 globals 的失败不涉及产品代码。静态分析存在覆盖截断，Provider、sidebar 和 message 交叉点另经源码 diff 与定向测试核对。
- 合并提交为 `21be137b39`。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅检查 PID/健康，不重启、不停止；GitHub SSH 代理失败后通过 HTTPS 和本机 `7890` 代理完成 fetch。合并 hash 在独立台账提交回填，避免 amend 后记录失效。

### 2026-11-11: `upstream/main` `f68480482` / `0.16.0-beta.1`

- 合入上游自 `ab64bebe1` 之后的 17 个提交并升级至 `0.16.0-beta.1`：插件 Composer 可定位任意 Agent、插件更新恢复与测试隔离、Changes 面板快速加载与重开保持、流式工具调用标题/图标、usage 首帧展示、Composer 触控布局、Fable 5.2/Mythos 5.2 模型目录、发布说明/网站 changelog 流程，以及 lockfile/Nix 哈希更新。
- 采用上游的插件 Composer focus、Changes/usage/timeline 修复、popover 与 Composer 触控布局、Claude 新模型目录和 release changelog 机制；冲突处保留 fork 的 `MessageInputRef.setSelection`、Host Prompt Library、Review/Threadshare 文档分享、usage ledger、多 Host 过滤、完整 Composer 历史与引用、canonical 100 条分页、异步子 Agent 生命周期、Agent replacement 恢复和固定签名三包发布链路。本轮没有下线 fork 产品能力。
- 合并提交为 `12219ac56`；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止；GitHub fetch 使用本机 `127.0.0.1:7890` 代理。
- `npm run build:client`、`npm run build:server`、typecheck、lint、format 已通过；定向测试 225 项通过（App/website 93 项、Server 129 项、Node changelog 3 项）。App Composer 使用 app 自有 Vitest 配置、changelog 脚本使用 Node test runner。静态审查报告范围截断，唯一冲突的 Composer 接口另经源码与定向测试核对；三类安装包按本轮发布流程构建验证。

### 2026-11-10: `upstream/main` `ab64bebe1` / `0.15.3`

- 合入上游 1 个终端回放测试修复：先注册 stdin 行处理器，再输出 readiness 历史行，避免父进程在测试夹具安装输入处理前发送预置命令。
- 该提交仅调整 `packages/server/src/terminal/worker-terminal-manager.test.ts` 的测试时序，不改变 Paseo 运行时行为；fork 的产品能力和发布链路均继续保留，本轮没有下线能力。
- 合并提交为 `2ab059928773`。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交；主 daemon 6767 仅做 PID/健康检查，不重启、不停止。GitHub fetch 使用本机 `7890` HTTP 代理。

### 2026-11-10: `upstream/main` `e0f545fed` / `0.15.3`

- 合入上游自 `7a4d26082` 之后的 15 个提交：插件 option controls/metadata、插件 Composer 与 New Workspace 扩展点、Terraform/HCL 高亮、timeline freshness 与 host 连接稳定性、Composer trailing action 和 Android pills、iPhone Duo top band、workspace archive undo toast，以及相关浏览器回归测试。
- 采用上游的插件 option controls/metadata、timeline freshness、Composer voice/action 布局、Android Composer pills、iPhone Duo top band、workspace archive toast 和测试基础设施；冲突处保留 fork 的 Host Prompt Library、Review/Threadshare 文档分享、usage ledger、完整 Composer 历史与引用、canonical 100 条分页、Agent replacement 恢复、异步子 Agent 生命周期、固定签名三包发布链路。Review 新 Agent 创建已从旧 `features` 迁移到上游 `options`/`providerOptions`，避免新旧字段混用。本轮没有下线 fork 产品能力。
- 合并提交为 `edfdeadc6`；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止；GitHub fetch 使用本机代理。
- `npm run format`、`npm run lint`、`npm run typecheck` 通过；App 定向测试 190 项、Server 定向测试 529 项通过。合并后补齐 Codex 测试访问器，使 service tier 测试写入 `requestedServiceTier`，与上游解析后的只读 `serviceTier` 一致。

### 2026-11-09: `upstream/main` `7a4d26082` / `0.15.3`

- 合入上游自 `d92495487` 之后的 18 个提交：Changes diff 流式订阅与二进制帧协议、断线/背压与 abandoned browser connection 修复、Agent 恢复后保留早期回复、前台恢复和 workspace attention 同步、未发送草稿保留、聊天 footer 与 Android plan card 布局、workspace split header，以及插件目录搜索与端到端测试。
- 采用上游的 diff streaming、connected-hosts flow control、Agent resume/host recovery、workspace split header、draft/footer 和 website hydration/plugin search 实现；冲突处保留 fork 的 Assistant 分享、Review/Threadshare 文档分享、Host Prompt Library、usage ledger、多 Host 过滤、完整 Composer 历史与固定签名三包发布链路。Codex turn ID 合并为新的 session namespace + ordinal；测试注入 UUID 时保留 fork 的稳定 ID 形状。本轮没有下线 fork 产品能力。
- 合并提交为 `99a2f0dbc`。为适配 fork 的 assistant 分享 props，补齐上游 turn-footer 浏览器测试默认参数，并补充 `Share2` 测试图标 stub。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交；主 daemon 6767 仅做 PID/健康检查，不重启、不停止。GitHub fetch 使用本机 `7890` 代理。
- `npm run format`、`npm run lint`、`npm run typecheck` 通过；定向 Codex/diff 协议客户端测试 237 项通过，turn-footer Chromium 测试 2 项通过。

### 2026-11-08: `upstream/main` `d92495487` / `0.15.3`

- 合入上游自 `249c35891` 之后的 2 个提交：桌面日志保留 Host identity 与错误详情，并补充 host logger 定向测试；网站语言菜单在 hydration 完成前保持禁用，避免 SSR/客户端状态不一致。
- 采用上游的 host logger 与语言菜单 hydration 修复；本轮没有触及 fork 专属的 Prompt Library、Review/Threadshare 文档分享、usage ledger、Composer 历史、Assistant 分享、多 Host History 过滤或固定签名三包发布链路，也没有下线任何 fork 能力。
- 合并提交为 `d2ffd7662`；本轮未发生冲突。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交；主 daemon 6767 仅做 PID/健康检查，不重启、不停止。GitHub fetch 使用本机 `7890` 代理。
- 本轮将运行 typecheck、lint、format 与受影响的 host logger/daemon connection/website 定向测试，随后构建并验证 Apple Silicon DMG、Web + Paseo Server tar.gz、Android 四 ABI APK，上传 OSS 并用 bot 通知固定飞书群。

### 2026-11-08: `upstream/main` `249c35891` / `0.15.3`

- 合入上游自 `9f68af027` 之后的 21 个提交：插件跨 Host 自定义侧边栏视图、浏览器受控表单填充、Composer 发送后保持可输入、折叠回合历史补齐、Claude 空闲 runtime 回收、Relay 握手关闭处理、Codex 并发发现稳定性、终端鼠标编码与导入会话模型保持，以及浏览器历史刷新恢复等修复。
- 采用上游的插件 Sidebar View、Composer ready、折叠历史/回合布局、Provider runtime 清理、Relay/Terminal/Browser 修复；冲突处保留 fork 的本地活动面板滚动、Assistant 消息分享按钮和多 Host Agent History 过滤。Host Prompt Library、Review/Threadshare 文档分享、usage ledger、完整 Composer 历史与引用、canonical 100 条旧 Host 兼容、异步子 Agent、replacement 恢复、既有 Agent 计划目标和固定签名三包发布继续保留。本轮没有下线 fork 产品能力。
- 合并时仅有 `strategy-web.tsx`、`message.tsx`、`use-agent-history.ts` 三处冲突，分别合并上游布局/连接状态逻辑与 fork 的本地激活、分享和 Host 过滤行为。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交；主 daemon 6767 仅做 PID/健康检查，不重启、不停止。
- GitHub fetch 使用本机代理备用端口 `7892`；默认 `7890` 在本轮 TLS 握手失败。版本仍为 `0.15.3`，本轮按定时发布流程重新构建三种安装包。
- 合并提交为 `568b32c57`；类型检查、lint、格式化和定向测试均通过。

### 2026-11-07: `upstream/main` `9f68af027` / `0.15.3`

- 合入上游自 `3ed57e9dd` 之后的 25 个提交并升级至 `0.15.3`：Agent 获得独立 workspace identity、后台工作可查看/停止、workspace archive/undo、Changes base branch 与 worktree 展示、Mermaid source toggle、终端上传文件路径隔离、ACP mode 配置修复、前台恢复与聊天滚动稳定性、窄侧边栏 footer、slash command 加载/错误态，以及 Android/iOS Composer 和 workspace 交互修复。
- 采用上游的 background-work inventory、workspace archive/undo、agent identity、Mermaid source toggle、terminal worker 路径隔离和新版 sidebar/composer 行为；冲突处保留 fork 的聊天分享范围选择、分享状态清理、Codex usage/cost tracking reset，并接入上游的 Codex background inventory。Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 对话与文档图片分享、完整 Composer 历史与引用、Assistant 时间、canonical 100 条旧 Host 兼容、异步子 Agent、replacement 恢复、已有 Agent 计划目标和固定签名三包发布继续保留。本轮没有下线 fork 产品能力。
- 合并提交为 `2a2535b4e`；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止。GitHub fetch 使用本机代理备用端口 `7892`；默认 `7890` 在本轮 TLS 握手失败。
- 上游合并前置 hook 已通过格式与 lint 检查；完整 typecheck、定向测试和三包构建在本轮发布步骤继续执行，结果以本轮日志为准。

### 2026-11-06: `upstream/main` `3ed57e9dd` / `0.15.2`

- 合入上游自 `5d1a2c10f` 之后的 13 个提交：Changes 中切换 worktree workspace 的 base branch、前台恢复避免重复重连、失败 Agent 提醒支持已读清除、iPhone Composer 底部与键盘间距、npm mirror 插件 integrity 校验，以及 terminal worker 无法启动时 daemon 仍可启动；版本升级至 `0.15.2`。
- 采用上游新的 Composer placement 与错误已读语义，同时保留 fork 的 Host Status Bar 底部 inset。Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 对话与文档图片分享、完整 Composer 历史与引用、Assistant 时间、canonical 100 条旧 Host 兼容、异步子 Agent、replacement 恢复、已有 Agent 计划目标和固定签名三包发布继续保留。本轮没有下线 fork 产品能力。
- typecheck、lint、format 与受影响定向测试通过，App 9 个文件共 269 项；服务端/客户端/协议/桌面目标测试另行验证。补齐 workspace Session fixture 的 Status Summary service，并新增错误提醒已读后计数清零、生命周期仍为 error 的回归测试。插件 registry 测试首次受 npm 环境污染失败，直接运行 Vitest 后与 Status Summary 共 17 项通过；未修改产品 registry 逻辑。
- Status Bar 浏览器用例 2 项、Composer 间距用例 2 项通过；后者按 fork 的 Status Bar 上沿计算间距。静态审查有截断与覆盖缺口，交叉点经源码与定向测试核对。原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交；主 daemon 6767 仅做 PID/健康检查，不重启、不停止。

### 2026-11-05: `upstream/main` `5d1a2c10f` / `0.15.0`

- 合入上游自 `3084f3285` 之后的工作区与移动端改动：LegendList 原生聊天时间线和 disclosure 稳定性、后台 Agent、工作区 Git 观察与恢复、插件设置/卡片交互、窄屏与触屏布局、终端滚动、已删除工作目录下的历史读取，以及相关协议/客户端能力和测试更新。
- 保留 fork 的 Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 增量投递、Threadshare 对话与文档图片分享、完整 Composer 历史与引用、Assistant 时间、canonical 100 条兼容、异步子 Agent、replacement 恢复和固定签名三包发布链路。本轮没有下线 fork 产品能力；Composer 冲突保留了 fork 的键盘作用域逻辑，并采用上游新的控制尺寸/指针能力实现。
- 合并提交为 `f31c93ad2`；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止。
- npm 依赖补齐并重新应用仓库补丁；typecheck、lint、format 通过。App 定向测试 65 项、Server 定向测试 459 项通过。首次从根配置运行部分 React Native UI 测试因环境未加载 Unistyles/浏览器运行时而失败，改用 `packages/app/vitest.config.ts` 后目标测试全部通过。

### 2026-11-04: `upstream/main` `3084f3285` / `0.15.0`

- 合入上游自 `fc710be1a` 之后的 15 个提交：Claude 设置中的 effort 控件、OpenCode 重开会话可中断、Android 聊天滚轮方向、Claude 优雅关停恢复、Apache-2.0 license 发布、跨原生与桌面的硬件键盘快捷键、断开 ACP Agent 时失败而不悬挂、缺失 well-known 返回 404、合并 PR 后继续显示工作区、插件加载进度、聊天中的 issue/PR 引用链接，以及 Pi 压缩后的完整历史恢复。
- 采用上游键盘系统、ACP/Claude/OpenCode/Pi 生命周期修复、插件加载状态、Git 引用链接和发布 license；保留 fork 的 Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 增量投递、Threadshare 对话与文档图片分享、完整 Composer 历史与引用、Assistant 时间、canonical 100 条兼容、异步子 Agent、replacement 恢复和固定签名三包发布链路。本轮没有下线 fork 产品能力。
- 合并提交为 `938015cb2464acdf74addd52bac6f6ca1c2a01cf`；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止。
- 本轮上游已同步 `v0.15.0` 的 workspace 版本，安装包使用 `0.15.0`。fork 的聊天选区引用和文件评论浮层迁移到上游 `useGlobalOverlayLayer`，不保留旧 hook 别名。typecheck、lint、format 与 App 186 项、Server 816 项定向测试通过；4 项浏览器用例验证选区复制/引用、图片选区、上下键历史和文件评论持久化。静态审查未关联两个浮层的测试，另经源码和浏览器流程核验。

### 2026-11-03: `upstream/main` `fc710be1a` / `0.15.0-beta.1`

- 合入上游自 `950353704` 之后的 97 个提交：首次使用引导、父时间线子 Agent 启动标记、Codex 分页历史和补丁审批、失败历史重试、Relay 大消息分块、Claude 失败 turn 最终 usage、错误提醒在新 turn 开始时清除、cron 日字段语义与步长校验、插件流式 RPC、终端 Unicode/选择/回放，以及文件预览和移动端布局修复。main 的 package 版本仍为 `0.15.0-beta.1`，本轮安装包按源码版本构建。
- 采用上游新 turn 提醒清理、Provider/子 Agent 生命周期、按需 Usage Sources、首次引导、插件和新版 electron-builder；Usage Sources 配额不替代 fork 的 Status Bar token/费用账本。计划表单迁移到上游 `ControlSize`，同时保留已有 Agent 目标；聊天命令建议与 fork 引用共存；服务端扩展分发接入新增插件流式 RPC。
- Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 范围和文档图片分享、完整 Composer 历史、引用与 Assistant 时间、100 条旧 Host canonical 兼容、replacement 条件恢复、异步子 Agent 和固定签名三包发布继续保留。上游大消息分块与逐项字节限制只保障新 Host，不删除仍保护旧 Host 的兼容层。本轮没有下线 fork 产品能力。
- typecheck、lint、format 与定向测试通过，覆盖 Agent 生命周期/计费、插件 session 分发、协议、桌面打包、Review/分享和计划表单；8 项浏览器用例验证上下键历史、文件评论持久化、计划中文输入与已有 Agent Prompt 编辑。fork 的 7 处小按钮由旧 `xs` 迁至上游同高度 `sm`；Usage Off 测试纳入旧客户端兼容错误响应。静态审查有覆盖缺口与截断，冲突另经源码和测试核对。主 daemon 6767 仅做 PID/健康检查；原有未跟踪 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 不纳入提交。

### 2026-10-30: `upstream/main` `950353704` / `0.14.0`

- 合入上游自 `0feaf0d98` 之后的 15 个提交并升级至 `0.14.0`：Codex 启动阶段 steer 投递、Pi 子 Agent 完成状态持久化、usage reset 展示、隐藏主题下 transcript 颜色同步、分栏拖拽与 Web 菜单动画修复、Codex 历史重开性能优化，以及稳定版发布/商店截图流程更新。
- 采用上游的 Agent 生命周期、usage 展示、菜单/分栏交互、Pi 子 Agent 和发布流程实现。Host Prompt Library、Status Bar/usage ledger、Review/Threadshare（含文档图片分享）、Composer 完整历史与引用、canonical 100 条分页、异步子 Agent replacement、既有 Agent 计划目标和固定签名三包发布链路均未被上游等价替代，继续保留 fork 实现；本轮没有下线 fork 能力。
- 合并前工作树仅保留 `.codegraph/` 与 `docs/refactors/agent-teams-design.md` 两个原有未跟踪项，未纳入提交。主 daemon 6767 仅做 PID/健康检查，不重启、不停止。
- 本轮将运行受影响的 server/app 定向测试，以及 typecheck、lint、format；随后构建并验证 Apple Silicon DMG、Web + Paseo Server tar.gz、Android 四 ABI APK，上传 OSS 并用 bot 通知固定飞书群。

### 2026-10-29: `upstream/main` `0feaf0d98` / `0.14.0-beta.2`

- 合入上游 97 个提交：终端跨 daemon 重启保留、重启后恢复中断 Agent、闲置 runtime 按工作守卫回收、聊天回合折叠与历史位置保持、Composer 上下键回忆和发送快捷键、语音设置、插件生命周期与 worktree 初始化，以及 Claude 配置、后台子任务回放、Android/Markdown 和事件循环响应性修复。
- Composer 键盘与草稿状态改用上游 `ComposerRecall`，移除 fork 的重复导航状态机；数据仍来自完整 prompt index，并在新 Prompt 到达后刷新，不退回已加载 timeline window。Prompt Library 弹窗直接使用上游始终按当前 snap height 布局的 sheet，移除重复开关。范围分享、引用与 Assistant 时间接入上游回合渲染；后台子任务按实际中断/通知恢复，不随父 turn 结束而取消。
- Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 范围及文档图片分享、canonical 100 条分页、异步子 Agent 与 replacement 恢复、既有 Agent 计划目标和固定签名三包发布继续保留。Android/iOS 安装身份不变；本轮安装包版本为 `0.14.0-beta.2`。
- typecheck、lint、format 与受影响定向测试通过；3 项浏览器测试覆盖上下键/斜杠 Prompt 回忆和文件评论持久化。Codex 通知处理改为异步后，fork 计费测试补齐 await；分享历史测试对齐上游 whole-turn 请求字段。静态审查有陈旧索引、覆盖缺口与截断，冲突和调用链另经源码核对；生产 daemon 6767 仅做 PID/健康检查。

### 2026-10-26: `upstream/main` `d0fd2e532` / `0.13.0`

- 合入上游 3 个提交：SSH 进程 stdin 写入失败时关闭隧道并返回错误，避免未处理的流错误使调用方崩溃；Web/Electron 的大量 Import Session 列表改为虚拟化，保留分页、搜索及键盘焦点；Markdown 裸链接完整识别端口、IPv6、用户信息和路径中的冒号，并更新原生解析器与 Web WASM 补丁。
- 采用上游 SSH 错误处理、会话导入列表和 Markdown 链接识别；原生导入列表继续采用上游 sheet ScrollView。链接渲染不改变 Threadshare 上传前的凭据脱敏；Markdown 选区引用、文件 Review 和文档图片分享继续使用既有 fork 边界。
- Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 范围及文档分享、Composer 完整历史与引用、Assistant 时间、canonical 100 条分页、异步子 Agent 与 replacement 恢复、既有 Agent 计划目标和固定签名三包发布继续保留。本轮没有下线 fork 能力。
- typecheck、lint、format 与 174 项定向测试通过，覆盖 SSH、Markdown 链接、Composer 引用、Review 和 Threadshare 范围。4 项浏览器用例中，3 项首次通过；200 条列表用例首次在切换手机宽度后的加载阶段超时，未改代码单独重跑通过，覆盖分页、挂载行数和键盘导航，保留首次时序失败记录。静态工具存在覆盖缺口与范围截断，交叉点另经源码核对。Markdown 原生及 WASM 补丁已在精确版本的依赖上重新应用；主 daemon 6767 仅执行 PID 和健康检查。

### 2026-10-25: `upstream/main` `72e3316f4` / `0.13.0`

- 合入上游 14 个提交并升级至 `0.13.0`：恢复工作区手动排序、保留创建响应到达前的 live workspace 状态、平板侧边栏系统导航安全区、保留面板失活时关闭 Combobox、Claude 历史回放避免探测文件和去重后台通知、OpenCode v2 子任务模型信息、Cursor 配额百分比及预取语音播放修复，并更新 ACP 固定 Provider 版本。
- 采用上游手动排序与不可变 workspace 投影、面板弹层生命周期、Provider 历史和语音实现。侧边栏仍保留项目上下文与共享状态环；Claude 通知仅按真实通知身份去重，不在父 turn 结束时取消异步子任务；Cursor Provider 配额展示与 fork 的 token/费用 ledger 数据来源不同，两者继续各自保留。
- Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 对话范围和文档图片分享、Composer 完整历史与引用、Assistant 时间、canonical 100 条分页、异步子 Agent 生命周期与 replacement 条件恢复、既有 Agent 计划目标及固定签名三包发布继续保留。本轮没有下线 fork 能力。
- typecheck、lint、format 与 311 项定向测试通过，覆盖侧边栏顺序与 workspace replica、Claude 历史/通知、OpenCode 子任务、Cursor 配额、插件和语音播放。5 项浏览器验证通过；手动排序用例补上拖拽库 mouseup 后 50 ms 点击抑制的菜单打开同步，保留排序及刷新断言。静态工具存在索引陈旧与范围截断，相关交叉点另经源码核对。主 daemon 6767 仅执行 PID 和健康检查。

### 2026-10-24: `upstream/main` `d6fa23189` / `0.13.0-beta.2`

- 合入上游 15 个提交：Claude 大历史改为避免整份 transcript 重复加载、ACP session load 历史回放恢复、完成通知订阅持久化及 daemon 重启恢复、Relay 连接强制校验已配置密码、无 UI 订阅时发布 workspace 快照，以及搜索状态一致性、Command Center 手动滚动、移动端 sidebar/sheet/技能选择器、Android DNS 错误提示和 iOS 构建 SDK 更新。
- 文件面板采用上游统一的 `params`、`host`、`workspaceId`、`revision` 和持久化 tab state；保留外层 workspace Review Provider、Markdown/Source 选区评论、汇总及文档分享。标签运行图标改为直接使用上游共享 `StatusIcon`，其内部继续使用 `StatusRing`；删除 fork 重复的图标包装实现。完成通知采用上游持久化订阅模型，移除已退役的测试 helper。
- Status Bar/usage ledger、多 Host、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 范围和文档图片分享、Composer 完整历史与引用、Assistant 时间、canonical 100 条分页、异步子 Agent 生命周期与 replacement 条件恢复、既有 Agent 计划目标及固定签名三包发布继续保留。本轮没有下线 fork 产品能力。
- typecheck、lint、format 与 596 项定向测试通过，覆盖文件面板与 Review、状态展示、Agent replacement、完成通知及 Claude/ACP 历史。浏览器实测覆盖 Markdown/源码评论、刷新持久化、Changes 汇总与复制删除；更新旧源码切换定位器，并移除刷新后的重复整页导航。测试使用独立临时目录，避开本机默认临时目录下观察到的 macOS FSEvents 阻塞；主 daemon 6767 只做 PID 与健康检查，不执行生命周期操作。

### 2026-10-23: `upstream/main` `d972f67c3` / `0.13.0-beta.1`

- 合入上游自 `ce67efa9e` 以来的 20 个提交：侧边栏按最近用户 Prompt 排序并保持 active workspace 可见、Relay 防重放、重连后保留 workspace PR 状态、Web 终端统一 xterm、终端图片粘贴、Claude 大历史导入限流、手机工作区插件按钮、通知 Agent 在原工作区打开、手动元数据只使用配置模型，以及恢复 Markdown/HTML 文件的 Preview/Source 视图。
- 采用上游的侧边栏排序、Relay Noise 安全通道、workspace runtime/PR 恢复、终端渲染与图片粘贴、Claude 导入调度、通知路由和文本文件 Preview/Source 工具栏。文本工具栏接回 fork 的工作区 Review Provider、预览/源码选区评论、Review 汇总和 Threadshare 文档分享；旧的 `file-pane/bar.tsx` 与已被上游替代的面板切换重复实现下线。
- Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 对话范围与文档图片分享、Composer 完整历史与引用、Assistant 内联时间、canonical 100 条分页、异步子 Agent 与 replacement 条件恢复、既有 Agent 计划目标以及固定签名三包发布均保留。本轮没有下线其他 fork 产品能力。
- 上游版本升级到 `0.13.0-beta.1`；定向验证覆盖文件面板/Review、侧边栏排序、Relay、通知恢复、终端和受影响 server/client 协议测试。主 daemon 6767 保持原 PID 与健康状态。

### 2026-10-22: `upstream/main` `ce67efa9e` / `0.12.0`

- 合入 27 个上游提交：插件式文件面板与 Markdown 相对链接、跨 daemon 连接和 Agent 委派、批量通知、重启后运行状态恢复、归档发现隔离、默认完整分支 diff、手机 Explorer 标签栏、Android 图片选择恢复及可选诊断构建。
- 采用上游文件句柄、插件面板和 Source 编辑器架构，删除被替代的旧文件面板实现。通过 workspace 级 Review 上下文重新接入预览/源码评论、共享汇总和文档分享；分享仍使用当前显示内容，包括未保存的源码编辑，切换面板后清理旧选区和分享内容。
- Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、固定 Agent Review 增量投递、Threadshare 对话范围与文档图片分享、Composer 完整历史与引用、Assistant 内联时间、canonical 100 条分页、异步子 Agent 与 replacement 条件恢复、既有 Agent 计划目标以及固定签名三包发布均保留。本轮没有下线 fork 产品能力。
- 服务端扩展消息分发与上游 Agent observation 分发并存；Android 保留 jsonc-parser ESM 入口并接入上游诊断开关。跨 daemon 功能为可选 capability，不替代 fork 的多 Host 计费汇总。
- typecheck、lint、format 与 422 项定向测试通过；文件评论浏览器测试验证预览/源码评论、跨 Changes 汇总、持久化、复制与删除。评论弹窗副标题和 tooltip 按现有组件契约使用 Text 包装。静态审查存在图谱覆盖和截断限制，文件面板及服务端冲突另经源码核对；主 daemon 6767 保持运行。

### 2026-10-21: `upstream/main` `068f272a0` / `0.12.0`

- 合入上游从 `69ef741a7` 到 `068f272a0` 的 6 个提交：Explorer 在 phone/tablet/desktop 上统一布局与导航，插件 turn-ended 事件改为不携带历史并要求 bounded timeline refetch，Claude 计划批准后恢复 Auto，Android 证书错误文案区分 TLS，补充 schedule archive-on-finish 文档，并更新 lockfile/Nix 依赖哈希。
- 采用上游 Explorer、插件生命周期、Claude 计划、Android 连接错误和 schedule 文档实现；Explorer 旧 compact sidebar 状态与测试按上游删除。Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、Threadshare 对话/文档图片分享、Composer 完整历史与引用、Assistant 时间、canonical 100 条分页、异步子 Agent 生命周期、既有 Agent 计划目标、固定签名和 DMG/Web+Server/Android 三包发布链路继续保留。本轮没有下线 fork 产品能力。
- 合并后将运行 typecheck、lint、format 与 Explorer、插件 lifecycle、Claude plan、connection failure 定向测试；主 daemon 6767 不重启。

### 2026-10-20: `upstream/main` `69ef741a7` / `0.12.0`

- 合入上游修复：隐藏的 retained panel 不再订阅共享 native status ring 时钟；恢复可见时保留本地旋转相位，并新增 Android 原生状态环回归覆盖。
- 采用上游 `components/status-ring/clock.ts` 实现。Status Bar、usage ledger、Host Prompt Library、Review/Threadshare、Composer 历史与引用、canonical 100 条分页、异步子 Agent 生命周期和三包发布链路均无冲突，继续保留 fork 行为；本轮没有下线 fork 能力。
- 合并后运行 typecheck、lint、format，并运行 status ring 与受影响 app/server 定向测试；主 daemon 6767 保持原 PID 与健康状态。

### 2026-10-19: `upstream/main` `08853039f` / `0.12.0-beta.3`

- 合入上游 27 个提交、156 个文件改动：Codex 恢复 Goal 时保留启动事件并恢复停止能力、Claude 后台子 Agent 跨父回合保留日志、Hub 静默断线重连、高延迟 Relay 连接、Android 长聊天空白行、流式回复刷新恢复、关闭查找后键盘滚动、当前 Host 创建工作区，以及 Markdown 间距、工具摘要、子 Agent 模型和命令中心展示。
- 采用上游上述实现；Usage Sources 刷新失败保留上次成功配额，与 fork 的 Status Bar token/费用 ledger 属于不同数据来源。Codex 恢复事件缓存与 fork 的 UUID foreground turn 标识组合，保留跨进程计费身份与 replacement 恢复；Claude 子任务仍由其真实终态收敛，不因父 turn 结束取消。
- Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、Threadshare 对话/文档图片分享、Composer 完整历史与引用、末条 Assistant 时间、canonical 100 条分页、既有 Agent 计划目标及固定签名三包发布继续保留。本轮没有下线 fork 能力。
- typecheck、lint、format 与 469 项定向测试通过，覆盖 Codex/Claude、Agent 恢复与 replacement、timeline、Android 滚动、Markdown、usage 和 wire compatibility。静态审查工具存在范围截断，交叉点另经源码 diff 核对；全量 server 测试被 npm 包装脚本意外启动后已停止，验证结论仅采用定向测试，未启动构建产物。

### 2026-10-18: `upstream/main` `9bd58f66b` / `0.12.0-beta.2`

- 合入上游 133 个文件改动并升级至 `0.12.0-beta.2`：Markdown 文件/文件夹链接打开、源码消息定位、终端 CJK 选区复制、音频打断与 Android 两路音频测试、Compact Sidebar 与 New Workspace 表单、Provider/Plugin 生命周期、Claude 中途设置变更、OMP/OpenCode/Copilot 行为、计划调度及客户端错误处理等修复。
- 采用上游新的文件链接解析、Markdown 图片块渲染、Compact New Workspace 表单、Provider/Plugin 生命周期和客户端错误处理实现；fork 的 Status Bar/usage ledger、多 Host/Prompt Library、Review/Threadshare 分享、Composer 历史与引用、canonical 100 条分页、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标和固定签名三包发布链路继续保留。本轮没有下线 fork 能力。
- 上游发布版本为 `0.12.0-beta.2`，本轮三类安装包按该源码版本构建。

- 最近同步基线：`upstream/main` = `9bd58f66b`，同步于 2026-10-18。
- 最近同步 merge commit：`8ffc672351c4a14a2e9425a46045cf5caa27162d`。

### 2026-10-17: `upstream/main` `d152f1529` / `0.12.0-beta.1`

- 合入上游 32 个提交：升级至 0.12.0-beta.1，修复失败问题回答恢复、iOS 全屏 Composer 键盘层级、WebSocket 入站校验拆分、Markdown 统一渲染器与图片占位、长聊天渲染性能、Page Up/Down、后台聊天缓存、终端配置和工作区脚本，并补齐 Cursor 计划用量、Antigravity 图标及本地 WAV 转写等改动。
- 采用上游新的 `react-native-enriched-markdown` 渲染链、协议 envelope validator、Provider 图片/终端和工作区脚本实现；原生输入继续保留 fork 的 Host bottom chrome inset、引用和全屏 Composer 行为。上游删除的 fork 专属目录已按本台账恢复，避免 Status Bar、Prompt Library、Review/Threadshare、usage ledger、Composer 历史、价格快照及三包构建链路回归。上游发布版本为 `0.12.0-beta.1`，安装包按该源码版本构建。
- 上游没有等价替代 Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、引用与 Assistant 时间、Threadshare 对话/文档图片分享、canonical 100 条分页、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标和固定签名三包发布。本轮没有下线 fork 能力。

### 2026-10-16: `upstream/main` `208e32303` / `0.11.2`

- 合入上游 32 个提交：手机弹层统一堆叠、工作区 sheet 中的 Agent 模型与上下文信息、全屏输入及键盘恢复、侧边栏密度、可选 Hoplite Provider 与可搜索 Provider 目录、按工作区发现模型，以及 Claude 模型切换和问题重试、OpenCode 多选与流式内存、Git 子目录 diff/rename、Forgejo/Gitea fork 和终端退出处理等修复。
- 弹层、全屏 Composer、Provider 与 Git 修复采用上游实现，并应用其 bottom-sheet 补丁；原生普通及全屏输入继续使用 fork 的 Host 底部安全区归属，聊天引用继续接入 Composer，侧边栏保留项目上下文与共享状态环。上游新增 Hoplite capability 为可选字段。上游新增了 0.11.3/0.11.4 发布说明，但 main 的 package 版本仍为 0.11.2，安装包按源码版本构建。
- Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、引用与 Assistant 时间、Threadshare 对话/文档图片分享、完整 Composer 历史、canonical 100 条分页、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标和固定签名三包发布均无等价替代，继续保留。本轮没有下线 fork 能力。

### 2026-10-15: `upstream/main` `6d43a8c5b` / `0.11.2`

- 合入上游 19 个提交：通过实际连接的 Host 下载文件并检查传输完整性、发送超大消息时就地拒绝而不断开连接、子目录工作区恢复文件和特殊文件名 Git diff、配置软链接保留、动态添加工作区服务、Claude 自定义配置目录 rewind、OMP 手动压缩进度、CLI 全量 Agent 分页，以及字体设置、HTML 标题、问题卡选项预览和快捷键等修复。
- 下载、传输大小检查、配置持久化、Provider 与桌面控制台关闭保护采用上游实现。新增消息大小常量和可选 SDK timeout 不改变 wire schema；发送大小检查不等同于旧 Host 的 projected timeline 响应有界化，继续保留 canonical 100 条分页。
- Status Bar/usage ledger、多 Host、Host Prompt Library、Review 固定 Agent 与增量投递、引用与 Assistant 时间、Threadshare 对话/文档分享、完整 Composer 历史、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标和固定签名三包发布均无等价替代，继续保留。本轮没有下线 fork 能力。

### 2026-10-14: `upstream/main` `e135e9c10` / `0.11.2`

- 合入上游 39 个提交：手机文件/子 Agent 工作区 sheet、长草稿全屏编辑与选区恢复、Markdown 本地图片预览、native 启动 polyfill、子任务取消通知、Codex Node 24 历史恢复、Claude context usage、Linux 窗口启动、非拉丁键盘快捷键、Git 路径和 IPv6 服务代理等修复。
- 采用上游移动端 sheet、Composer 编辑状态和图片加载实现，同时保留 Status Bar 底部安全区、Markdown 选区评论与文档分享。只读 Agent sheet 不展示无目标输入框的引用按钮，打开为标签后仍可引用。子任务按自身真实终态通知，不因父 turn 结束取消异步子项。
- Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、固定 Agent 关联与增量 Review 投递、Threadshare、完整 Composer 历史、canonical 100 条、replacement 恢复、既有 Agent 计划目标和固定签名三包发布链路继续保留。app Vitest 的 NODE_ENV 类型兼容采用上游 `Object.assign`，移除该处重复修复；本轮没有下线 fork 产品能力。

### 2026-10-12: `upstream/main` `b3693b79d` / `0.11.2`

- 合入上游 30 个提交：紧凑工作区 header/sidebar 密度布局、隐藏 Agent 计划文件发现、标准 Web 端口反代连接、定时任务 due slot 原子 claim、文件链接/Markdown HTML 解析、权限确认、Git diff/rename、日志时间戳、OpenCode 与 CJK 终端修复，以及 Android 无 camera 设备兼容。
- 采用上游 workspace header、Explorer、文件链接、schedule claim、终端和 Android optional camera 实现；侧边栏行图标采用上游 `DensityIcon`，保留 fork 的状态环、项目/分支上下文和中文无障碍状态标签。
- 上游没有等价替代 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Review Comments/Threadshare 分享、完整 Composer 历史、canonical 100 条时间线、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标或固定签名三包发布链路，均继续保留。本轮没有下线 fork 产品能力。

### 2026-10-10: `upstream/main` `6ec663342` / `0.11.2`

- 合入上游 121 个提交：后台工作区可见性、Agent 消息来源标识、CLI 账户用量、插件目录与元数据、Claude 后台助手生命周期及断线重连后的子 Agent 状态同步、Haiku 5.5/Mythos 5.1 模型发现、首次 Prompt 失败保留会话、计划调度容错、iOS 文本裁剪和选区复制修复。
- Diff 评论采用上游移动端编辑 sheet 和编辑状态管理；发送仍统一走 fork 的跨文件评论汇总、首次固定绑定 Agent、按 revision 增量投递与 Composer queue/interrupt 路径。上游新增的按 diff 临时选收件人及发送后清空评论不具备等价语义，不接入独立发送入口，避免绕过 workspace 投递锁和固定关联。
- Linux Find 快捷键测试改用上游 CDP 平台模拟，保留 fork 的超过 100 条历史样本。状态徽标采用上游本地化无障碍标签。Status Bar/usage ledger 与 GPT-6.1 价格、Host Prompt Library、canonical 100 条分页、完整 Composer 历史、引用与 Assistant 时间、Threadshare 对话/文档分享、replacement 恢复、异步子 Agent 和既有 Agent 计划目标继续保留；三包固定签名及 Android/iOS 独立身份不变。本轮没有下线 fork 产品能力。
- 聊天分享使用的 `jsonc-parser` 改为 app 的显式运行时依赖，避免上游依赖树变化后 clean install 丢失解析器；计费文案测试对齐现有“今日估算”表述。

### 2026-10-05: `upstream/main` `71b236d38`

- 合入上游 1 个提交：修复 npm 全局安装 Paseo CLI 时使用错误的安装前缀。daemon 自更新现在从当前 server 包路径解析 npm prefix，并将该 prefix 传给探测、安装和升级后的版本检查；补充了自定义 prefix 的回归测试。
- 该改动属于 daemon 自更新的安装环境修复，与 fork 的 Status Bar、Host Prompt Library、Review Comments、Threadshare、canonical 100 条 timeline、异步子 Agent 生命周期和三包发布链路无冲突；本轮没有下线 fork 专属能力。

### 2026-10-05: `upstream/main` `8a4ce5a48`

- 合入上游 22 个提交：Usage Reports 流式 `usage.list_reports.update` 与最终 response、Context Window 详情和用量展示、插件目录 redesign、Claude/ACP/Pi/OMP 状态修复、移动端侧边栏滚动保持、Composer 触摸屏焦点、目录搜索、worktree/CLI 和网站插件浏览修复。
- Usage Reports 采用上游流式实现，保留最终 `reports` 和旧报告归一化，以兼容已安装的客户端和 Host；新的 `error` 为可选字段，失败仍发关联 `rpc_error`。Provider mode 的恢复和实时持久化采用上游实现。Status Summary、Host Prompt Library、Review Comments、Threadshare、canonical 100 条 timeline、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标和固定签名三包发布链路继续保留。本轮没有下线 fork 专属能力。

### 2026-10-04: `upstream/main` `749fe3e5a`

- 合入上游 17 个提交：聊天历史滚动锚点与图片尺寸稳定、Explorer 标签统一和插件目录/生命周期能力、终端键盘快捷键平台策略、插件音频播放、工作区面板与 Markdown 图片渲染修复，以及 CLI 计划参数和锁文件更新。
- 聊天滚动与虚拟化采用上游 `reading-anchor`、ResizeObserver 和历史分页实现；保留 fork 的同一工作区内 Agent 标签切回时回到底部语义，并继续保留完整 Composer 历史、选区引用、Review Comments、Threadshare 分享和 canonical 100 条兼容层。
- Explorer、插件、音频、终端快捷键和图片渲染采用上游实现；Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、异步子 Agent 生命周期、计划任务既有 Agent 目标、固定签名三包发布链路和 Android/iOS 独立身份均无上游等价替代，本轮没有下线 fork 能力。

### 2026-10-03: `upstream/main` `d831c7bf3` / `v0.11.0-beta.3`

- 合入上游 14 个提交并升级至 `0.11.0-beta.3`：Usage 设置入口、Usage 登录/过期/拒绝/无 quota 的 typed problem、Usage pin/window 选择、macOS `ComputerName` host identity、Usage source/plugin runtime 重构，以及官网字体、FAQ、下载感谢页、Agent 图标和文案更新。
- Usage Report 协议由旧的 `error/windows` 形态迁移为 discriminated union。fork 增加兼容边界：新客户端读取旧 Host 时归一化 unavailable/error 报告；新 daemon 回包保留 `windows: []`，使旧客户端仍可解析；旧 provider usage RPC 继续转换为新的报告模型。新增 protocol/client 定向回归测试。
- 上游 Usage Sources、设置页和网站改动采用原作者实现。fork 的 Status Bar/usage ledger、GPT-6/6.1 价格、多 Host 汇总、Host Prompt Library、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标、canonical 100 条、Composer 完整历史、引用/Review Comments、Threadshare 对话/文档分享与固定签名三包发布链路继续保留；本轮没有下线 fork 专属能力。

### 2026-10-02: `upstream/main` `b5b43edd6` / `v0.11.0-beta.2`

- 合入上游 18 个提交并升级到 `0.11.0-beta.2`：恢复 Antigravity Provider、修复桌面 usage/subscription 发现、优化侧边栏配额与叠加弹窗、显示 Agent 实际模型和思考档位、展示 Codex 图片生成失败、OpenCode 工具权限确认、Pi 分组子 Agent 完成事件、Claude 历史诊断、Codex 技能去重和 relay 包导出。
- 桌面内置插件采用上游的独立 `Resources/builtin-plugins` 布局，保留编译所需的 `.d.ts`；产物校验随之检查该物理目录，不再要求插件位于 asar。固定签名、标准 APFS DMG、Web + Server 七包归档和独立 Android/iOS 身份保持不变。
- 配额发现、模型控件、共享弹窗与 Provider 修复采用上游实现；fork 的 Status Bar/usage ledger/GPT-6.1 价格、多 Host 汇总、Prompt Library、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标、canonical 100 条、Composer 完整历史、引用/评论投递和 Threadshare 对话/文档分享继续保留。本轮没有等价 fork 功能下线；Pi 仅按真实完成事件收敛子项，不按父 turn 结束取消异步子项。

### 2026-10-01: `upstream/main` `a7c9c05be` / `v0.10.2`

- 合入上游 25 个提交：新增 Muse Code 内置 Provider，插件 Provider 的状态、启动解析和配置覆盖，Host 新建确认、原生叠加 sheet/dialog、iPad 文本重排与触控操作、Pi 子 Agent 流式 transcript、Codex 审批回调与命令失败收敛、工作区从远端 origin/main 创建，以及 0.10.2 发布说明。
- 上游新增的 Usage Sources sidebar 项目展示账号配额百分比和来源图标；它属于 provider/plugin quota 页面，继续与 fork 的 Status Bar `status.summary` token/费用 ledger 并存，不替代本地 Codex/Claude 计费。上游的 usage plugin 运行时、Muse Provider 和插件侧边栏采用原作者实现。
- fork 的 Status Bar/usage ledger/GPT-6 与 GPT-6.1 价格快照、多 Host 汇总、Host Prompt Library、异步子 Agent 生命周期、既有 Agent 计划目标、canonical 100 条分页、完整 Composer 历史、选区引用与 Review Comments、Threadshare 对话/文档（含图片）分享、固定签名 DMG、Web + Server tar 和独立 Android APK 发布链路继续保留。本轮没有下线 fork 能力；上游删除的重复 usage reference 测试不影响 fork ledger。
- 本轮没有新的模型价格数据；继续使用 2026-09-30 LiteLLM revision `04fa760bf2a0a2d7be05302f2bb079a65593e478`，含 `gpt-6.1-sol` 的标准、缓存写入、Priority/Flex 与长上下文档位。既有费用不重定价。

### 2026-09-30: `upstream/main` `767b0e970` / `v0.10.1` release notes

- 合入上游 26 个提交：Claude Sonnet 5.5 模型能力、OMP 一等 Provider、Codex Fast/Ultrafast 目录与 rewind/默认 effort 修复、OpenCode v2 上下文计量、补丁编辑和长 turn 生命周期、问题卡片文本、桌面缩放标注、归档 workspace 恢复、插件设置导航、草稿命令过滤、上传重连等待，以及发送活动 turn 的行为选择。
- 聊天罗盘采用上游“仅对已服务 timeline 请求 prompt index”的 epoch 校验；fork 的完整 Prompt 索引、Composer 历史和 `visible` 设置仍由共享 hook 提供。上游内容宽度设置应用到聊天、Markdown 预览和 Composer，同时保留 fork 的 Status Bar 底部安全区。
- 上游 OMP、Codex、OpenCode、工作区恢复与桌面行为修复采用原作者实现；fork 的 Status Summary/usage ledger/GPT-6 价格、多 Host、Host Prompt Library、异步子 Agent 生命周期、引用与 Review Comments、Threadshare 对话/文档分享、范围分享、计划任务既有 Agent 目标、canonical 100 条分页及固定签名三包发布链路继续保留。本轮没有下线 fork 能力。

### 2026-09-29: `upstream/main` `849a876bc` / `v0.10.0`

- 合入上游 27 个提交：Usage Sources 改为内置 plugins 并新增 usage reports 页面/Composer 用量胶囊；OpenCode v2 会话环境恢复、Codex 自定义 provider 配置与归档、插件 provider reload 完成态处理、后台发送状态、流式回复缩进换行、Pi/OMP provider 与多项时间显示和文件链接修复采用上游实现。
- 上游的 usage protocol 与 plugin runtime 已接入，同时保留 fork 的 Status Summary、usage ledger/GPT-6 价格和 Host Prompt Library；两套 usage 能力按各自 RPC 与页面边界共存，不删除 fork 状态栏统计。
- 上游新增的 subagent split pane、host 重启版本刷新、relative timestamp、Cursor 图标和 Windows 文件链接采用上游实现。fork 的异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标、canonical 100 条分页、完整 Composer 历史、选区引用/评论投递、Assistant 时间、Threadshare 对话/文档分享、固定签名和三包分发继续保留；本轮没有下线 fork 能力。

### 2026-09-27: `upstream/main` `d7b7016cc` / post-`v0.9.2`

- 合入上游 14 个提交：OpenCode 按二进制版本选择 v1/v2 runtime，Pi 扩展通过独立 adapter 映射子 Agent、任务和提问，Pi rewind 在 daemon 重启后保留；自定义 Codex Provider 会话导入与 Claude 独立配置目录的历史读取采用上游实现。
- 密码连接采用上游 hello 鉴权、本地 credential 与 Relay E2EE 边界，新增 wire 字段保持 optional，hello rejection 受 capability 约束。fork 的 Status Summary、Host Prompt Library、Threadshare 和其他 RPC 扩展继续保留。
- 设置页分类与控件、分支切换后项目 skills 刷新、generic ACP slash commands、daemon 日志及 ACP 启动失败容错采用上游实现。DirectorySync 采用同一快照及游标的工作区恢复逻辑，同时保留 canonical 100 条分页；设置页继续避让 fork Status Bar。
- Status Bar/usage ledger 与 GPT-6 价格、异步子 Agent 生命周期、replacement 恢复、既有 Agent 计划目标、Host Prompt、完整 Composer 历史、引用评论和 Threadshare 对话/文档分享无上游等价替代，本轮不下线 fork 能力。固定 macOS/Android 签名、独立安装身份和三包分发继续保留。

### 2026-09-26: `upstream/main` `8cd989529` / post-`v0.9.2`

- 合入上游 13 个提交：阻塞发送超过 30 秒后继续通知 caller，向仍在运行的子 Agent 追发 Prompt 时只保留一次完成通知；Agent 内 CLI 可以显式选择另一台 daemon，不将本地 caller 身份带到远端。
- 完成通知去重采用上游 `armedFinishNotifications`，删除 fork 等价的 `finishNotificationStops` 与重复用例，由上游 MCP 集成用例验证创建、追发和单次完成通知。replacement 失败后的条件状态恢复及异步子 Agent 生命周期约束继续保留。
- Pi 默认模型和多次 rewind、OpenCode server 更换后的重连、OMP 带描述选项、上周同星期的日期显示、终端 OSC 8 链接、模型选择器嵌套按钮及插件主题滚动采用上游实现。Host 更新/重启操作使用上游延长后的连接预算；构建流程仍不执行主 daemon 生命周期操作。
- Status Bar/usage ledger 与 GPT-6 价格、既有 Agent 计划目标、Host Prompt Library、canonical 100 条分页、完整 Composer 历史、选区引用与评论投递、Assistant 时间、Threadshare 对话/文档分享、固定签名及独立安装身份继续保留；除完成通知去重外，本轮无其他等价实现下线。

### 2026-09-25: `upstream/main` `e3c853df5` / `v0.9.2`

- 合入上游 19 个提交并升级至 `0.9.2`：daemon 可跳过无效计划文件、恢复空 PID 锁，配置支持 UTF-8 BOM，启动和 CLI 鉴权失败给出明确原因；插件重载等待连接关闭，避免子进程退出竞态。
- 多选问答保留已选项与 Other 文本，聊天附件保留中文等原始文件名；Claude 设置中的 Fable 映射进入模型列表，Hub execution 可设置工作区标题，创建本地工作区拒绝不存在或非目录路径，CLI 输出完整权限请求 ID。
- Android 商店构建采用上游的 lint 内存优化；版本、lockfile 和 Nix hash 跟随上游。fork 本地 APK 的独立包名、固定 keystore、配置指纹缓存和离线构建链路继续保留；DMG 固定签名与 Web Server 七包归档不变。
- 上游计划存储容错不替代 fork 的既有 Agent 目标与 Prompt 编辑；配置解析与 Hub 权限更新继续保留 Threadshare、Status Summary、Prompt Library 等扩展。Status Bar/usage ledger、GPT-6 价格、异步子 Agent 生命周期、replacement 恢复、canonical 100 条分页、完整 Composer 历史、引用/评论投递、Assistant 时间和聊天/文档分享均无等价替代，本轮不下线 fork 能力。

### 2026-09-24: `upstream/main` `d615d3d42` / post-`v0.9.1`

- 合入上游 35 个提交：降低目录建议扫描开销、限制文件监听与会话关闭后的资源占用、修复重复时间线和 replica cache 写入失败循环；完善离线磁盘工作区保留、归档历史读取与恢复、fork PR 识别，并禁止新分支首次 push 意外落到 main。
- Provider 修复采用上游实现：GPT-6 Sol/Luna 开放 Fast 模式；Codex 非 Auto-review 模式显式交还用户审批；Claude 支持结构化启动参数、正确定位 rewind 和 slash command；OpenCode 尊重会话权限；Pi/OMP 退出、中断和插件关闭顺序保持正确。fork 的异步子 Agent 生命周期、replacement 恢复及 usage ledger 继续保留。
- 快捷键组合、输入时面板聚焦、Backspace 绑定、Android Back 收起底部面板、重连后的 workspace labels 和语音提示音采用上游实现。DirectorySync 继续保留 canonical 100 条分页；Prompt Library、Composer 完整历史、Review Comments、选区引用、Assistant 时间和 Threadshare 分享仍无上游等价能力，本轮不下线。
- 新增组合快捷键 E2E 同时覆盖 Mac 和非 Mac 的 binding，避免在 macOS 上只写入未启用的非 Mac 绑定导致假失败；两种平台均验证相同的 Ctrl 多步组合行为。
- 三包同时包含 `c6cef0028` 的 GPT-6 Sol/Luna 价格快照更新。Status Bar 聚合及 Pin、固定 macOS/Android 签名、独立 Android/iOS 安装身份和发布链路保持不变。

### 2026-09-23: `upstream/main` `3dbbbb535` / `v0.9.1`

- 合入上游 14 个提交及 0.9.0/0.9.1 发布：修复增量 catch-up 时侧边栏会话丢失、目录名末尾空格导致项目消失、新聊天完成同步前 draft handoff 过早释放；聊天查找改为全会话匹配计数；Codex 导入按最近更新顺序遍历分页；新增 Claude Opus 5.5 模型能力；同步赞助页、changelog、版本和 lockfile。
- Directory replica、创建交接、侧边栏排序、搜索计数、Codex 导入和 Claude 模型采用上游实现。搜索协议的 count 保持 optional，旧 Host 在搜索边界归一化；fork canonical 100 条分页、完整 Prompt 索引、Status Bar 聚合及 Pin、usage accounting、异步子 Agent 生命周期和 Threadshare 全历史/范围分享继续保留。
- 聊天搜索 E2E 继续使用超出 100 条分页边界的 120 轮样本；全会话计数断言相应为 240 个匹配，不沿用上游 45 轮样本的 90 个匹配。
- 上游没有提供 Host Prompt Library、Review Comments 投递、选区引用与末条内联时间、计划任务既有 Agent 目标或独立三包发布的等价能力，本轮没有下线 fork 功能。固定 macOS/Android 签名和 Android/iOS 安装身份保持不变。

### 2026-09-22: `upstream/main` `135a3b4c9` / post-`v0.9.0-beta.2`

- 合入上游 3 个提交：聊天查找按完整消息身份定位流式生成的 Markdown 块，跨块查找、滚动和复制保持一致；macOS 的聊天、文件和终端查找统一使用 Command+F；Pi 按模型的 thinking 配置及 Provider 实际返回值展示、持久化。
- 查找、消息块身份、原文分隔和 Pi 配置采用上游实现；fork 的选区引用继续同时支持用户和 Assistant 消息，同一 Assistant 消息跨块复制采用上游范围拼接。保留 Assistant 末条内联时间、完整 Prompt 索引、Threadshare 范围分享、canonical 100 条兼容和工作区内切回标签跟随最新消息。
- 上游快捷键 E2E 显式设置非 Mac 场景的平台，并在 Mac 原生 Control+F 移动光标后重置搜索起点，保证本机与 Linux CI 验证相同前提；不改变产品的快捷键策略。
- 上游没有提供 Status Bar/计费、多 Host 汇总、Host Prompt Library、Review Comments 投递、Threadshare 文档图片分享、计划任务既有 Agent 目标或独立发布链路的等价能力，本轮没有下线 fork 功能。固定签名、Android/iOS 身份及三包分发继续保留。

### 2026-09-19: `upstream/main` `d636abd7a` / `v0.9.0-beta.2`

- 合入上游 4 个提交：时间线只订阅本次客户端会话实际打开过的聊天，关闭标签才释放订阅；恢复旧布局不再自动唤醒全部历史 Agent。重连、切换工作区和后台保活继续保留已打开聊天的订阅。
- Agent 恢复采用上游的持久化 attention 与时间戳策略：加载 runtime 不再冒充新活动或已读操作，避免侧边栏最近使用时间被改写。Status Bar 的独立汇总、提醒实际目标跳转、usage ledger 与异步子 Agent 生命周期继续保留；canonical 100 条分页、完整 Prompt 索引和 Threadshare 全历史导出不依赖恢复布局的订阅集合。
- 上游没有提供 fork 的 Status Bar/计费、多 Host 汇总、Host Prompt Library、引用与评论投递、Assistant 时间、Threadshare 对话/文档分享、计划任务既有 Agent 目标或独立发布链路的等价能力，本轮不下线这些功能。固定签名、Android/iOS 独立身份及三包分发继续保留。

### 2026-09-18: `upstream/main` `3cc4ae286` / `v0.9.0-beta.1`

- 合入上游从 `a8a8da047` 到 `3cc4ae286` 的 13 个提交：npm 插件安装与来源更新审阅、插件打开外链和工作区浏览器、ComposerDock 布局统一、输入框聚焦时聊天查找、恢复逐字流式回复、桌面 daemon 管理内存优化、Safari 官网展示，以及 beta 版本和发布上传重试。
- 流式回复采用上游的字符节奏与稳定块索引，移除上游已退役的 WordFade 路径；继续保留 Assistant 末条回复的内联时间及复制忽略标记。ComposerDock 统一承接键盘与高度约束，fork 的 Host 底部安全区归属迁入原生 Dock，避免与 Status Bar 重复留白；引用、评论投递和完整 Composer 消息历史继续保留。
- Android 倒置列表的选区滚动修复改用上游 PaseoScrollPackage，删除已被替代的 React Native 源码补丁；fork 的原生引用/评论模块和独立签名身份仍保留。Status Bar/计费、多 Host 汇总、Host Prompt Library、Threadshare 对话与文档分享、计划任务既有 Agent 目标、canonical 100 条兼容及三包分发没有上游等价实现，继续保留。

### 2026-09-17: `upstream/main` `a8a8da047` / post-`v0.8.0`

- 合入上游从 `f9fb992dc` 到 `a8a8da047` 的 12 个提交：输入框高度与输入更新隔离、附件上传状态、按时间排序的历史搜索、PR 页签首次自动打开、归档工作区提交恢复、语音回复延迟与内部提示隐藏、连续重连提示，以及插件跨 Host 客户端/导航、租约恢复与嵌套子 Agent 链接。
- Composer 采用上游的外部草稿订阅和独立自动补全组件，fork 的完整消息历史、Prompt Library 与引用插入改为从同一实时文本源读取，避免重新引入每次输入的父组件渲染。工作区恢复、历史搜索和插件 API 采用上游实现；Status Bar/计费、多 Host 汇总、Review 投递、Assistant 时间和 canonical 100 条兼容继续保留。
- 本轮上游没有提供与 fork 专属能力等价的实现，不下线 fork 功能。昨天新增的 Markdown 文档及本地图片分享也随三种安装包发布；固定签名、独立 Android/iOS 身份及发布链路继续保留。

### 2026-09-16: `upstream/main` `f9fb992dc` / post-`v0.8.0`

- 合入上游从 `77c5c8f17` 到 `f9fb992dc` 的 15 个提交：聊天、终端和文件查找，连续流式文字淡入，WordFade 跨平台渲染，开放聊天重连提示，工作区布局崩溃恢复，插件 ACP 时间线分组与 Windows 构建进程修复，旧 Host 创建兼容，以及移动端 Changes 和 CI/E2E 稳定性改进。
- 时间线 presentation、ChatFind、WordFade、retained chat 与旧 Host creation receipt 采用上游实现；fork 的聊天范围分享、Assistant 时间戳、引用/评论、Status Summary/usage ledger、Host Prompt Library、Composer 历史、Threadshare 和 canonical 100 条旧 Host 兼容继续保留。上游删除的 fork 专属 session resume revalidation 在合并后恢复，避免后台恢复时历史不刷新。
- 上游本轮没有提供与 fork 专属 Status Bar/计费、多 Host 汇总、Prompt Library、Review Comments、Threadshare 范围分享、计划任务既有 Agent 目标或独立发布链路等价的能力；本轮没有下线 fork 功能。上游删除的旧测试辅助和 `text-reveal` 路径由其新的 WordFade 流程替代。

### 2026-09-15: `upstream/main` `77c5c8f17` / post-`v0.8.0`

- 合入上游 7 个提交：投影时间线在写入时收敛以避免累计工具历史 OOM、工作区与 Agent 创建幂等、移动端增长 Composer 保持在 Header 下方、Android 平板模型选择恢复、Provider 模型目录去重，以及相关 CI/E2E 和 skill 文档修正。
- 时间线存储、投影分页与 Provider 子 Agent 历史采用上游实现；fork 的客户端 canonical 100 条兼容层继续保留，用于连接尚未具备有界投影分页的旧 Host。创建流程采用上游 request receipt 与 creation snapshot，并继续保留 fork 的 Status Summary、Prompt Library、usage ledger 和 Review 投递协议。
- 上游本轮没有提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Composer 历史、选区引用、Review Comments、Threadshare 范围分享、计划任务既有 Agent 目标或独立发布链路；本轮没有下线 fork 能力。

### 2026-09-13: `upstream/main` `d1b705a0c` / post-`v0.8.0`

- 合入上游 6 个提交：归档 Codex workspace 恢复且不抢焦点、流式未闭合 Markdown 保持格式、Cursor 模型独立 thinking options、旧 daemon 工作流与可选 Timeline 恢复、拒绝计划保持对话顺序折叠，以及 Android 剪贴板图片粘贴恢复。
- Timeline 兼容采用上游连接与恢复策略，同时继续由 fork 的 directory sync 将 canonical 首屏请求限制为最近 100 条；流式 Markdown 与 Assistant 末条消息时间共同生效。Agent 关闭采用上游的 session 成功关闭后再发布快照，并保留 fork 的 usage fallback 缓存清理。
- 上游本轮没有提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Composer 历史、选区引用、Review Comments、Threadshare 范围分享、计划任务既有 Agent 目标或独立发布链路；本轮没有下线 fork 能力。

### 2026-09-12: `upstream/main` `fa93c4290` / post-`v0.8.0`

- 合入上游 9 个提交：macOS 版本要求与生成 changelog 更新、移动端触控工作区标题宽度、Linux desktop sandbox 保留、选中 daemon 实例的生命周期操作、应用错误后返回项目选择器、订阅 observer 隔离、冷 diff/换行测量优化，以及隐藏浏览器截图节流。
- 选中实例生命周期、订阅隔离、移动端标题布局、Linux sandbox 和桌面浏览器节流采用上游实现；本地 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Composer 历史、选区引用、Review Comments、Threadshare 范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web+Server tar、Android APK、Haseo TestFlight 身份和同步 runbook 均继续保留。
- 上游本轮没有提供上述 fork 能力的等价实现，不删除本地数据模型、协议扩展或发布脚本。

### 2026-09-11: `upstream/main` `d7c7044df` / `v0.8.0`

- 合入上游 0.8.0 稳定版、插件 Provider 重载后 stale session 自动恢复、Codex Fast 支持模型收窄、Linux desktop launcher identity 修复，以及 Hub startup timeout、dashboard navigation、scoped credentials 和 release 分支文档。
- Plugin Provider 会话退休、从持久化重载和 prompt 单次重试采用上游实现；Agent Manager 测试同时保留 fork 的 usage ledger recorder。版本、lockfile 与 Nix hash 跟随上游升级为 `0.8.0`。
- 上游仍未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标或 canonical `limit: 100`；固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份继续使用 fork 发布链路，本轮没有下线 fork 能力。

### 2026-09-10: `upstream/main` `726067b43` / post-`v0.8.0-beta.1`

- 合入上游 Codex workspace 归档后续聊、Hub 组织级 triggers 初始化、已完成 workspace 标记未读、恢复终端标题加载态、大 Diff 打开性能、文件 source Find、插件共享 Header 按钮与 Composer 控件、App 内 changelog、插件 provider 图标、工作区创建延迟完成时不抢焦点、Codex 执行中提问，以及 Claude compaction marker 去重。
- Workspace 移动端面板同时保留 fork 的 `RetainedPanel.localActive` 生命周期并采用上游触摸聚焦保护；设置页同时保留 fork 的 Status Bar bottom inset 并采用上游 App 内 changelog。插件按钮与 Composer 控件采用上游 v0.8 SDK 边界，旧 composer pill 实现随上游删除。
- 上游仍未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标或 canonical `limit: 100`；固定签名 DMG、Web Server tar、独立 Android APK和 Haseo TestFlight 身份继续使用 fork 发布链路，本轮没有下线 fork 能力。

### 2026-09-09: `upstream/main` `da8c1b5c9` / `v0.8.0-beta.1`

- 合入上游 0.8 beta 的编排 setup/profile/Agent 通信可发现性、默认精简 daemon connection、ACP vendor configuration 原子通知、Windows release runner 修复、插件 prerelease requirements/docs、移动端终端输入时保持键盘，以及 lockfile/release changelog 更新。
- 上游删除了若干此前未合入上游的 fork 专属实现与发布脚本；本 fork 按既有变更清单恢复 Prompt Library、Review Comments、Status Summary/usage ledger、Composer 历史、选区引用、Threadshare 范围分享、canonical `limit: 100`、固定签名 DMG、Web+Server tar、Android APK 和同步 runbook。上游新增的 client connection、插件协议和移动端键盘行为采用上游实现；fork 的数据与 UI 扩展继续接入，不改变异步子 Agent 生命周期约束。
- 本轮没有下线 fork 功能；后续若上游为上述能力提供等价实现，再按单能力迁移并删除重复路径。

### 2026-09-08: `upstream/main` `1f5b6143d` / post-`v0.7.2`

- 合入上游 Pi 扩展触发的 autonomous turn 收敛、缓存会话恢复后续修正、App 退到后台后持续 daemon 重连、插件 Paseo 版本要求与生命周期 hooks、插件 shared/client/server SDK 边界、App 底部 sheet 手势协调、Provider usage SDK、OpenCode 2 terminal activity、0.7.2 App 到 0.8 daemon 的兼容、插件 React peer 放宽，以及 Explorer 菜单中的 workspace plugin panels。
- Pi turn 生命周期、后台重连、plugin requirements/lifecycle、provider usage、workspace/plugin navigation、OpenCode hook 和 0.7.2/0.8 wire compatibility 采用上游实现；插件版本不满足 `requirements.paseo` 时由 daemon/app 拒绝加载并给出升级提示。插件编译使用上游的原生规范路径与运行时边界检查，继续保留打包桌面端的 asar esbuild 解析。上游缓存恢复最终采用窄化后的修复，不改变 fork 的实时会话和增量 directory replica 归属。
- 本轮 upstream 未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标或 canonical `limit: 100`；Hub continuation 的标准 daemon API、幂等 request receipts 和 `hub.execute` 权限仍保留。固定签名 DMG、Web Server tar、独立 Android APK、Haseo TestFlight 身份也继续使用 fork 发布链路，本轮没有下线 fork 能力。

### 2026-09-07: `upstream/main` `b403dea32` / post-`v0.7.2`

- 合入上游 App 恢复后的实时会话重建与增量 directory replica、provider snapshot 重构、workspace 维度终端 SDK/CLI、Hub 标准续聊、模型选择记忆、插件设置页与弹窗能力、项目订阅 API，以及 macOS Dock 图标修复。
- Directory cache、session liveness、provider catalog、插件设置和终端 API 采用上游实现；公开 SDK 同时保留 fork 的 `status` 与上游的 `terminals`，客户端有界 Timeline 兼容继续在重构后的 `DirectorySync.fetchTimeline` 统一改写 projected 请求为 canonical 100 条。
- upstream 仍未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-09-06: `upstream/main` `78b285059` / post-`v0.7.2`

- 合入上游 provider 配置热重载状态保留、嵌套 provider 子 Agent 归属、ACP 空会话过滤、公开 SDK 权限响应，以及 active session writer 阻塞恢复。
- Provider snapshot、嵌套子 Agent 数据模型和 session reload 串行化采用上游实现；上游新增的生命周期测试明确保留父 turn 结束后仍异步运行的 provider 子 Agent，符合 fork 既有约束。
- fork 的 replacement 失败状态恢复与完成监听去重仍处理不同故障路径，继续保留；Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100` 和独立发布身份也没有上游等价实现，本轮没有下线 fork 能力。

### 2026-09-05: `upstream/main` `9e90b86af` / post-`v0.7.2`

- 合入上游插件 Coding Agent provider，包括 direct/ACP provider、动态 SVG 图标、provider 注册生命周期与示例；同时合入 autonomous turn 内工具调用 identity 隔离、Codex app-server dispose 时拒绝挂起请求，以及 Electron 44 和 macOS updater 诊断/manifest 校验。
- 插件 provider、provider snapshot、长时间线 reducer 和桌面 updater 采用上游实现；固定本地签名、entitlements、标准 APFS DMG、Web Server 七包归档、独立 Android/iOS 身份继续使用 fork 发布链路。
- upstream 仍未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-09-04: `upstream/main` `75eb9d44a` / post-`v0.7.2`

- 合入上游 provider 通知时间线、按 provider 控制 Paseo 工具、插件 client/server 入口拆分与客户端 slash commands、移动端键盘平滑过渡、Diff 文件头滚动同步、Mermaid 全屏预览、导入会话入口、全局 CLI Host 选择和 fork workspace 显式 setup gate。
- Timeline、插件协议、键盘位移、working diff comparison 和 workspace lifecycle 采用上游实现；同时保留 fork 的 Assistant 时间与 Threadshare 操作、Host bottom chrome inset、跨 File/Changes Review Comments、Status Summary、Prompt Library、orchestration skills、usage ledger 和独立发布身份。
- upstream 仍未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-09-02: `upstream/main` `78f7796eb` / `v0.7.2`

- 合入上游 `v0.7.2`，包括大 Diff 的可视区文字塑形与 Canvas 文件头、移动端面板在 JS 卡顿下的 UI-thread 稳定性、流式历史行的精确 revision、replica cache 行字节缓存、Android replacement input 聚焦恢复，以及隐藏系统 Prompt turn 的真实完成时间。
- Timeline、移动面板、Diff 模型和文件头采用上游实现；Assistant footer 继续保留 fork 的 Threadshare 入口并兼容上游未知 duration 的完成时间，Diff Review Comments 继续使用既有选区和评论数据模型，侧边栏与聊天 Tab 继续使用共享 `StatusRing`。
- upstream 未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-09-02: `upstream/main` `3e59adb4d` / `v0.7.1`

- 合入上游 `v0.7.1`，包括 Claude Fable 5.1 模型目录、超长 Assistant 消息安全截断、Codex 分页会话 rewind、Git 插件显式准备命令、OMP ready timeout、图片查看器 Escape 路由、Windows daemon 优雅退出，以及跨平台测试稳定性修复。
- Provider、插件安装协议和时间线渲染采用上游实现；Assistant 消息继续保留 fork 的轻量时间展示与 Threadshare 分享入口，协议继续保留 Status Summary、Host Prompt Library、Composer 历史和聊天分享字段。项目版本随上游从 `0.7.0` 升至 `0.7.1`。
- upstream 未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-09-01: `upstream/main` `ecec33265` / `v0.7.0`

- 合入上游 `v0.7.0` 稳定版，包括 Pi active-turn native steer、失败 turn 后 Agent 恢复、JSONL RPC stdin `EPIPE` 容错、OpenCode 子会话 prompt、Android 文字点击保持 timeline、移动端正文 16px、设置迁移，以及官网产品叙事和响应式 mockup 更新。
- Provider 生命周期与 Pi steer 采用上游实现；Android text selection 采用上游 React Native patch，同时继续保留 fork 的原生引用/评论动作与独立 Android 包名。项目版本随上游从 `0.7.0-beta.1` 升至 `0.7.0`。
- upstream 未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-31: `upstream/main` `adf80a9fe` / post-`v0.7.0-beta.1`

- 合入上游 Hub daemon 显式权限、Hub 登录与导出命令、Paseo tool call 可读详情、Composer 键盘约束与 Web 发送后聚焦、Android 听写路由释放与残留 partial 收敛、图片 lightbox 手势，以及 iPad 桌面模式滚动等 11 个提交。
- Composer 采用上游可收缩布局和 Web 聚焦行为，同时保留 fork 的完整用户消息历史、选区引用、Host Prompt Library、Review Comments 投递与 Status Bar bottom inset；权限映射继续覆盖 fork 的 Status Summary 和 Prompt Library RPC。
- upstream 未提供与 fork 等价的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-30: `upstream/main` `63587a9c0` / post-`v0.7.0-beta.1`

- 合入上游 semantic session permissions、Grok unified-billing 周窗口、可缩放图片预览、OpenCode helper 复用、归档 Agent 导航恢复、插件 Host navigation、键盘同步、冷启动 PR 状态批量轮询、网站条款与隐私页、Pi/OMP 慢启动容错和 safe-area commit 保持等 11 个提交。
- 文件面板保留 upstream 的 `ZoomableImage` 与 markdown/source 预览；fork 的跨 File/Changes Review Comments、选区评论、删除全部、关联 Agent 投递和 workspace 隔离继续接入 File pane。Agent panel 使用 upstream `KeyboardDock` 处理键盘位移，同时保留 fork 的 Composer 引用插入、Host bottom chrome inset、Status Bar 和 review attachment 行为。
- upstream 未提供与 fork 等价的 Host Prompt Library、Status Bar/usage ledger、多 Host 汇总、完整 Composer 消息历史、选区引用、跨文件 Review Comments、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 或 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-29: `upstream/main` `3c6e4e39e` / post-`v0.7.0-beta.1`

- 合入上游 SSH 连接远端 daemon、Command Center 工作区操作与 PR/MR 编号搜索、插件 Composer pill 和 Host Modal/Icon/Toast、Astro 高亮，以及公开 SDK Agent snapshot/commands 等 14 个提交。
- Git 调度、GitHub PR 状态轮询、workspace replica cache、Markdown 原文渲染和 dictation 尾部提交采用上游实现；Sidebar 工作区操作采用上游共享 clipboard/rename 组件，同时保留 fork 的运行状态分组与跳转语义。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-28: `upstream/main` `1fc525054` / `v0.7.0-beta.1`

- 合入上游插件 Git source 安装与更新、插件自定义 timeline 转换和渲染、Host 渲染图标与语义主题 token、公开 SDK 项目列表，以及把子目录直接作为项目打开等 21 个提交；项目版本升级为 `0.7.0-beta.1`，许可证切换为 Apache-2.0。
- Composer 采用上游 Native TextInput replacement 和 iOS rewind prompt 即时恢复，同时保留 fork 的 Host Prompt Library、完整消息历史和选区引用；桌面设置前向兼容、窗口 owner、浏览器 capture、Changes 顺序和 Provider JSONL 解码采用上游实现。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、canonical `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-27: `upstream/main` `4de913fb8` / post-`v0.6.1`

- 合入上游长时间线 rewind 原子替换、Assistant 文本平滑呈现、行级 replica cache 与冷启动即时绘制、Forge checks/GitLab/Gitea 语义、移动端 Changes/PR Explorer 路由、取消权限请求收敛、桌面更新保留和插件 daemon provider 可见性等 22 个提交。
- Session Context 采用上游新的 timeline owner 和目录缓存归属，继续保留 fork 的 Status Summary 首次加载、恢复刷新与 push 更新；Directory Sync 同时保留 fork 的 canonical `limit: 100` 兼容策略和上游 agent row cache revision 持久化。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-26: `upstream/main` `996d4ec52` / `v0.6.1`

- 合入上游 `v0.6.0`、`v0.6.1`，包括 Explorer 一等 pane host、桌面窗口控件、Command Center 分词搜索排序、持久化 Explorer 布局一次性迁移、当前 Pull Request 防误归档，以及 Playwright 反馈时间优化等 15 个提交。
- File/Changes 采用上游新的 Explorer sidebar、panel registry 和双行 Changes toolbar；删除上游已替代的 File `TreeRail` 与 `FileTreeToggle` 路径，同时继续向 File preview 传递 `workspaceId`，并在 File toolbar 及 Changes tree/diff/combined 三种展示中保留 fork 的 Review Comments 汇总入口。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线其他 fork 能力。

### 2026-08-25: `upstream/main` `54299a2e6` / `v0.5.2`

- 合入上游 `v0.5.2`，包括 Android 平板 workspace retained panel 崩溃修复、跨应用版本的设置持久化与旧字体 fallback、OpenCode event-stream 启动单次恢复，以及 Windows Playwright harness 进程启动兼容等 10 个提交；Claude bypass permission 改动已由上游自行回滚，最终行为不变。
- Workspace panel、设置存储和 OpenCode provider 采用上游实现；本轮未触及 fork 的 Status Bar、Prompt Library、Review Comments、Threadshare 或发布身份实现。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-24: `upstream/main` `4f796181b` / `v0.5.1`

- 合入上游 `v0.5.0`、`v0.5.1` 发布，以及 Native Composer 高度生命周期、已完成 interrupt 恢复、Codex App Server 进程退出、时间线重试退避、配对权限提示、紧凑 Git 操作和 React Native SVG 崩溃修复等 18 个提交。
- Composer 采用上游新的跨平台高度实现，继续保留 fork 的 Host Prompt、选区引用和完整消息历史；Changes 移动端操作采用上游 menu-only 入口，并继续展示 fork 的 Review Comments 汇总按钮。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-23: `upstream/main` `28df3f259` / post-`v0.5.0-beta.4`

- 合入上游浏览器式 New Tab、紧凑稳定的聊天时间线、工作区面板与 Changes 快捷操作、原生 Composer 自动增高、大文件 Source 响应式预览、Relay 握手密钥校验、Provider 启动预算和 Hub 引导式初始化等 19 个提交。
- Source 预览采用上游 CodeMirror/虚拟化实现，并继续包裹 fork 的 Review Selection Surface；Web 源码行保留可定位的评论行号。Agent 面板同时采用上游 workspace diff stat、底部控件避让和 fork 的选区引用插入、Threadshare 起止范围分享。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-22: `upstream/main` `956f6ea7a` / `v0.5.0-beta.4`

- 合入上游侧边栏项目筛选、插件主题、移动端工具调用摘要面板、默认发送行为菜单、MiniMax Code ACP、OpenCode/Pi 恢复、Changes/Setup 修复、Claude macOS Keychain 配额和内存时间线等 21 个提交。
- Agent timeline 采用上游内存与 Provider history hydration，移除主动写盘的 `FileAgentTimelineStore` 和 durable buffer；fork 的 usage ledger 独立保留，不依赖时间线持久化。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 起止范围分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-21: `upstream/main` `28a963795` / `v0.5.0-beta.3`

- 合入上游用户主导 Side Panel、长聊天移动端 bounded history window、steer 权限死锁修复、Codex 外部归档恢复、OpenCode event stream 启动超时、Git 合法 worktree 分支名和项目图标缓存修复等 14 个提交。
- Agent stream 同时采用上游 `useStreamHistoryWindow` 与 `openSidePanelView`，并保留 fork 的完整 Threadshare 历史、分享起点、Assistant 时间和选区引用。File toolbar 采用上游 `PaneContentToolbar` 与 `FileTreeToggle`，并继续承载 fork 的选区评论和 Review Comments 汇总入口。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-20: `upstream/main` `bed5d2b1b` / `v0.5.0-beta.2`

- 合入上游 Explorer 单一表面与 pane/tab 路由、模型选择器创建 Agent Profile、插件 SDK 发布名迁移、vendored Highlight parsers、Diff 文本测量性能、Pi 实时 usage、Android Studio 打开目标、PR checkout fallback 和移动端 Composer 清空修复等 33 个提交。
- Agent stream 使用上游 `openExplorerSurface` 打开文件，同时保留 fork 的 Threadshare 完整历史、起点选择、producer 侧脱敏和任务字段协议投影。Web + Server 七包归档随插件 SDK 改名迁移到 `@getpaseo/plugin`，不再引用无法发布的 `@paseo/plugin` workspace。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-19: `upstream/main` `f1eeef32a` / post-`v0.4.0`

- 合入上游 workspace labels、Host 级 orchestration skills、Composer/计划与系统通知默认 steer、统一 IME-safe 文本输入、timeline 同步重试、工作区 pane/tab 稳定性、Claude interrupt/steer 修复和 Composer track pills 等 39 个提交。
- 计划表单采用上游平台原生编辑权威和 composition 提交模型，继续保留 fork 的既有 Agent 目标、名称/Prompt/最大运行次数编辑语义。Agent 面板采用上游 track tail clearance 与 timeline retry，同时保留对话选区引用到 Composer。Session dispatcher 同时保留 fork 的 Status Summary/Prompt Library 和上游 orchestration skills；侧边栏 meta row 同时展示 fork 的脱组项目名与上游 workspace labels。
- 完成通知采用上游 `activeTurnBehavior: "steer"`，并继续保留 fork 的同一 `child → caller` 监听去重和 replacement 失败状态恢复。上游新增 autonomous turn steering 不替代这两个保护；provider 仍持有 turn 时继续要求中断确认。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-18: `upstream/main` `75ccae13b` / post-`v0.4.0`

- 合入上游 Canvas Diff/Explorer 工作区、Changes 工具栏、工作区 tab 稳定性、插件 workspace panels、保留终端流、字体基线与 Android clean-prebuild 等 34 个提交；`packages/app/src/git/diff-pane.tsx` 采用上游 `ChangesToolbar`，并将 fork 的 Review Comments 汇总入口接入新工具栏。
- 上游删除了旧的 `workspace-pins` 重复实现；Status Bar 继续直接消费共享 workspace 的 `pinnedAt` 与列表投影，因此无需恢复已删除目录。上游任务轨道、任务清单和 composer pill 布局采用上游实现，fork 的选区引用仍通过 `AgentStreamView` 回调接入 Composer。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、完整 Composer 消息历史、选区引用、跨 File/Changes Review Comments、Assistant 时间、Threadshare 分享、计划任务既有 Agent 目标、bounded canonical timeline `limit: 100`、固定签名 DMG、Web Server tar、独立 Android APK 和 Haseo TestFlight 身份；本轮没有下线 fork 能力。

### 2026-08-17: `upstream/main` `ac4331456` / post-`v0.4.0`

- 合入上游 active-turn steering、持久化 Agent timeline、OpenCode 事件流恢复、无关 PR 合并归档保护、本地插件管理、项目 CLI，以及大型 Diff、Composer 输入和工作区切换性能改进。
- 工作区右侧采用上游一等 tab host、TreeRail 文件浏览和可配置分支/项目元信息；文件预览继续传递 `workspaceId`，保留 fork 的跨 File/Changes Review Comments、关联 Agent 和 workspace 隔离。Composer 采用上游 after-paint 光标发布，同时保留 fork 的 Prompt Library、选区引用和完整消息历史。
- Agent Manager 同时启用上游 durable timeline buffer 与 fork usage ledger；active-turn steering 沿用上游协议和 Provider 分发，评论投递继续交给 Composer 的 interrupt/steer/queue 行为，不另加运行状态拦截。
- 上游仍未提供 fork 的 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、Host Prompt Library、完整 Composer 消息历史、Assistant 时间、跨文件 Review Comments、固定签名 DMG、Web Server tar 或独立 Android APK 分发。本轮没有下线 fork 能力。

### 2026-08-15: `upstream/main` `4748aad10` / post-`v0.4.0`

- 合入上游 managed local plugin 生命周期与 `@paseo/plugin` SDK、daemon 配置热重载、缓存时间线无尾部重放续传、Host 目录即时恢复、Composer IME/粘贴安全重构、Pinned workspace 排序、完成子 Agent 跨 track 手动归档，以及桌面 element selector 和 Relay 稳定性修复。
- Composer 采用上游 native-owned text/IME 与 paste 链路，同时保留 fork 的 Host Prompt、选区引用和完整消息历史；Session dispatcher 同时保留 fork 的 Status Summary/Prompt Library 与上游 Plugin RPC。完成子 Agent 的归档仅覆盖已终态条目，不会随父 turn 结束处理仍在运行的异步子 Agent。
- Web + Server 归档跟随官方 Docker pack 链路增加 `@paseo/plugin`，由六包升级为七包。保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、跨 File/Changes Review Comments、固定签名 DMG、独立 Android APK、Haseo TestFlight 身份和 bounded canonical timeline `limit: 100`；本轮没有上游等价能力可下线。

### 2026-08-14: `upstream/main` `b5610928a` / `v0.4.0`

- 合入上游持久化 JSON 校验与 replica cache 失效修复、跨 Provider 的 Agent Profile 偏好约束、Hub 引导式初始化、Provider catalog 可配置刷新期限、Hub 不可达时本地断开、空闲 workspace Git 刷新限流、worktree setup 脏状态隔离、项目图标可移植路径，以及任务列表、模型选择和桌面/Provider 稳定性修复。
- Review Draft Store 采用上游 `createValidatedPersistStorage` 和严格 schema，同时保留 fork 的跨 File/Changes 评论、关联 Agent、已发送/新增状态、workspace 隔离与投递语义。服务配置同时保留 fork 的 Threadshare 默认地址和上游 Provider catalog refresh timeout。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Threadshare 分享、完整 Composer 消息历史、Assistant 时间/分享入口、对话选区引用、固定签名 DMG、Web Server tar、独立 Android APK、Haseo TestFlight 发布身份，以及 `DirectorySync.fetchTimeline` 的 bounded canonical `limit: 100` 兼容策略；本轮没有上游等价能力可下线。

### 2026-08-13: `upstream/main` `4426a6b11` / `v0.4.0-beta.1`

- 合入上游 Markdown 文件预览阅读布局、YAML front matter、Mermaid/Markdown 渲染、Provider 诊断命令、终端停滞恢复、桌面正常退出、Cursor 新 token key、Codex 已完成子 Agent 状态收敛、打开中的子 Agent 保留，以及文件树、模型默认值和侧栏交互修复。
- 文件面板采用上游新的 `FileMarkdownPreview` 文档模型；fork 的跨 File/Changes Review Comments 已重新接到该预览、Source 行号和文件面板汇总入口，保留评论删除全部、关联 Agent 投递和 workspace 隔离语义。
- 保留 fork 的 Status Bar/usage ledger、多 Host 汇总、Host Prompt Library、Threadshare 分享、完整 Composer 消息历史、Assistant 时间/分享入口、对话选区引用、固定本地签名 DMG、Web Server tar、独立 Android APK 构建链，以及 `DirectorySync.fetchTimeline` 的 bounded canonical `limit: 100` 兼容策略。
- 上游本次 release 清理了若干 fork 专属文件和构建脚本；这些删除不代表能力已被上游替代，本轮按 fork 变更清单恢复并继续维护。上游新增的 `0.4.0-beta.1` 版本号和 lockfile 以 upstream 为准。

### 2026-08-12: `upstream/main` `7b167784d` / `v0.3.1`

- 合入上游可复用 Agent Profiles、聊天 Mermaid 图、实时任务进度、Command Center 侧边栏分组、元数据生成模型选择、大型 Diff 单表面渲染、工作区重命名 CLI、Android Provider Snapshot 存储上限，以及 daemon/Provider 稳定性修复。
- Assistant 消息表面同时保留 fork 的分享入口与弱化时间，并采用上游任务进度及 Mermaid 渲染；Session Context 采用上游 push notification 生命周期，同时保留 fork 的 `status.summary` 刷新与推送订阅。
- 上游仍没有提供 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、Host 常用 Prompt、跨 File/Changes Review Comments、完整 Composer 消息历史、固定签名分发或独立 Android APK 构建的等价能力；本轮没有下线 fork 功能。

### 2026-08-11: `upstream/main` `29ae25d7a` / `v0.3.1`

- 合入上游原生 SVG 项目图标、Hub 多文件 workflow 与 TypeScript SDK、自定义文件监听器、Command Center 工作区文件搜索、文件管理器上下文操作、语音输入重试恢复、Hub daemon hostname 和 Composer 控件 tooltip。
- 随上游下线已经退役的 Chat rooms 与 Agent loops，包括对应 CLI、协议服务和持久化模型；普通 Agent 会话、计划任务与 fork 的完整 Composer 消息历史继续保留。
- 上游仍没有提供 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、Host 常用 Prompt、跨 File/Changes Review Comments、Assistant 时间、固定签名分发或独立 Android APK 构建的等价能力；这些 fork 功能继续保留。

### 2026-08-10: `upstream/main` `02c4bc76a` / `v0.3.1`

- 合入上游运行状态环与轻量状态点、可取消快捷键与快捷键搜索、Pure black 主题、移动端会话重命名、Host 切换时保留当前项目、Hub execution 独立 workspace 生命周期、共享 worktree 增量 Git fetch、文件监听与 daemon worker 抗停滞、macOS 本机 LAN 直连恢复，以及 Add Project 入口收敛。
- 侧边栏项目/工作区与工作区聊天 Tab 的运行状态采用上游 `StatusRing`；它已提供清晰的动态运行反馈和统一的 surface knockout，因此下线 fork 在这些位置重复维护的 `SyncedLoader` 路径。脱离项目分组的项目次级文字、加载状态无障碍语义和 needs-input 强调继续保留。
- 上游仍没有提供 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、Host 常用 Prompt、跨 File/Changes Review Comments、Assistant 时间、固定签名分发或独立 Android APK 构建的等价能力；这些 fork 功能继续保留。

### 2026-08-09: `upstream/main` `1e0ce69c5` / `v0.3.0`

- 合入上游跨 Host 会话历史搜索、Provider 原生运行选项与精确 MCP 授权、持久化 Hub CLI 登录、Kimi usage 与推理等级修复、Claude 权限通知摘要、桌面通知声音恢复、崩溃页可读性和触屏侧栏调整。
- 会话历史同时保留 fork 的显式 Host 集合筛选与上游不可达 Host 反馈；协议及服务端同时发布 fork 的 `composerMessageHistory` 与上游 `agentHistorySearch` capability。Codex provider 采用上游 sandbox/MCP 配置传递，并保留 fork 的跨进程唯一 foreground turn id 和 usage accounting。
- 上游没有提供 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、Host 常用 Prompt、跨 File/Changes Review Comments、Assistant 时间、固定签名分发或独立 Android APK 构建的等价能力；这些 fork 功能继续保留。

### 2026-08-08: `upstream/main` `dc19b45f2` / `v0.3.0-beta.3`

- 合入上游新工作区直接启动终端、Hub CLI 配置部署、Git 刷新调度与归档自愈、嵌套列表及选区边界复制保真、Pi 增量流式输出、Windows PTY 延迟失败处理、时间线图片尺寸稳定和桌面浏览器交互修复。
- Composer 同时保留 fork 的 Host Prompt、对话引用和完整消息历史，并采用上游统一的 chat/terminal input mode；terminal 模式不显示 Prompt 库或 Agent 控件。server 构造链同时保留 fork 的 `PromptLibraryStore` 和上游 `WorkspaceSetupRuntime`。
- 侧边栏与工作区聊天 Tab 的运行中状态继续使用 fork 的 `SyncedLoader`。本轮上游没有提供 Status Bar/usage ledger、多 Host 汇总、Threadshare 分享、跨 File/Changes Review Comments、Assistant 时间、固定签名分发或独立 Android APK 构建的等价能力，因此没有 fork 功能下线。

### 2026-08-07: `upstream/main` `292a9c4c8` / `v0.3.0-beta.2`

- 合入上游 Claude Opus 5 Fast toggle 支持和韩语 README；模型能力沿用上游 manifest，不维护 fork 重复判断。
- 本轮上游改动没有触及 fork 的 Status Bar、usage ledger、计划任务、消息时间、Review Comments、固定签名桌面/Web Server 分发或 Android APK 构建链路，现有能力全部保留。
- 本轮没有上游等价能力需要下线。

### 2026-08-07: `upstream/main` `ef6d7b3b9` / `v0.3.0-beta.2`

- 合入上游 Claude 模型与 thinking 偏好持久化、直连自定义 Header、重连状态反馈、Composer 工具栏切换稳定性、代码复制换行/缩进保真、可见选区裁剪、Provider 子 Agent/Workflow 展示、OpenCode 子 Agent 信息、Claude runtime 退出处理、终端活动终态清理、桌面浏览器稳定性及 Hub 文档更新。
- 侧边栏采用上游 needs-input 强调样式、统一状态尺寸和无障碍标签；运行中继续保留 fork 的 `SyncedLoader`，不采用上游静态圆点。采用上游仅针对 Claude replay 来源残留记录的修复；实时 Provider 子 Agent 可以跨越父 turn 异步运行，不随父 Agent 终态统一清理。
- 能力决策：继续保留 fork 的 Status Bar/usage ledger/多 Host 汇总、计划任务选择既有 Agent、Codex 定价与 usage accounting、Threadshare 分享、Host 常用 Prompt、对话选区引用、跨 File/Changes Review Comments、工作区聊天跟随最新消息、固定签名桌面/Web Server 分发，以及独立 Android 安装身份与本地 APK 构建。本轮没有上游等价能力可下线。

### 2026-08-06: `upstream/main` `fb5cfb9fb` / `v0.3.0-beta.2`

- 合入上游终端失焦后保持输出订阅、Host 连接选择持久化、忽略 Git ignored workspace 建议、Pi 委派任务生命周期、语音空闲时释放 audio session、韩语本地化和网站 beta 下载入口。
- 侧边栏采用上游 checks 显示偏好、运行中 Service 摘要、统一状态色与 `SyncedLoader` 尺寸修正；脱离项目分组的 Pinned/状态行继续在 Meta Row 首项显示项目名，运行中继续使用 fork 的 `SyncedLoader` 形态而非呼吸圆点。loader 颜色改为消费上游统一的 running 状态色。
- 能力决策：继续保留 fork 的 Status Bar/usage ledger/多 Host 汇总、计划任务选择既有 Agent、Codex 定价与 usage accounting、Threadshare 分享、Host 常用 Prompt、对话选区引用、跨 File/Changes Review Comments、工作区内聊天标签切回跟随最新消息、固定签名桌面/Web Server 分发，以及独立 Android 安装身份与本地 APK 构建。本轮没有上游等价能力可下线。

### 2026-08-05: `upstream/main` `0b624b558` / `v0.3.0-beta.1`

- 合入上游新 worktree 默认跟随 upstream branch、Android 键盘与 Composer 修复、原生 IME composition 修复、移动端菜单与终端交互修复、Git watcher 防停滞、assistant 时间线顺序修复、Provider 快照条件缓存和 WebSocket 启动性能优化，以及桌面包排除开发产物。
- 侧边栏采用上游集中式 `HostBadge`、菜单 sheet 和 press highlight；状态分组与 Pinned 行继续把项目名作为 Meta Row 首项，运行中继续使用 fork 的 `SyncedLoader`。Provider 快照采用上游 hash/cache 链路，Session Context 不再主动预取快照，但保留独立的 `status.summary` 刷新和推送订阅。
- 能力决策：保留 fork 的 Status Bar/usage ledger/多 Host 汇总、计划任务选择既有 Agent、Codex 定价与 usage accounting、Threadshare 聊天分享、Host 常用 Prompt、对话选区引用和跨 File/Changes 的 Review Comments；桌面端在上游包体排除规则上继续保留固定本地签名、entitlements 和标准 APFS DMG；Task Agent workspace 继承与 Markdown Preview/Source 继续使用上游实现。本轮没有重复能力下线。

### 2026-08-04: `upstream/main` `74dea3845` / `v0.2.5`

- 合入上游原生移动终端重构、Android 键盘与终端尺寸归属修复、assistant 选区语义化复制、聊天滚动位置恢复与最近会话保活、Hub execution MCP、OpenCode 活跃回合 context usage 更新，以及网站 Hub/连接文档。
- 侧边栏采用上游的显示偏好、共享菜单、Meta Row、check/script 摘要和行背景模型。脱离项目分组的 fork 行仍显示项目名，但项目名迁入 Meta Row 的首项，与 Host、PR、checks 和 scripts 共用第二行；运行中状态继续使用 `SyncedLoader`，创建/归档继续使用普通加载指示器。
- 聊天分享接入上游的 retained turn presentation 和 assistant 选区复制表面，仍在分享前加载权威完整历史、选择起点、脱敏并执行 5 MiB 约束。上游仍未实现 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务创建时选择既有 Agent、Codex 定价与 usage accounting、Threadshare 分享或常用 Prompt 集合；上述 fork 能力全部保留，本轮没有重复能力下线。

### 2026-08-03: `upstream/main` `5d15e40a2` / `v0.2.5`

- 合入上游原生子 Agent 工作区活跃状态、跨平台 Git 观察与 daemon 级 Git 进程限流、旧 daemon 时间线去重、聊天大纲、全局路由工作区保活、移动端粘贴图片、侧边栏 Host 标识和 Nix 桌面图标修复。
- 聊天分享与上游聊天大纲、时间线 detached/tail 导航组合；分享继续加载权威完整历史并在客户端上传前执行脱敏和体积约束。桌面端采用上游图标资源路径，同时保留 fork 的 macOS entitlements、本地签名和标准 APFS DMG 约束。
- 上游仍未实现 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务创建时选择既有 Agent、Codex 定价与 usage accounting 或 Threadshare 分享。上述 fork 能力全部保留，本轮没有重复能力下线。

### 2026-08-02: `upstream/main` `048b82f2a` / `v0.2.5`

- 合入上游时间线提交、分页、resume 和图片稳定性重构，完整原生子 Agent 对话、运行中 Agent 分叉、ACP 权限选择与共享 auto-accept、Provider 进程退出恢复、Command Center 稳定性、折叠项目状态徽标及 HTML 文件预览；浏览器与桌面 E2E 目录同时采用上游的新分层。
- 文件面板完全采用上游统一的 Markdown/HTML Preview/Source 状态模型；删除 fork 已无调用的 Markdown 专用 render-mode helper。上游实现本身在带行号定位时进入 Source，因此不再保留重复状态路径。
- 聊天分享接入上游新的 `TurnPresentation`、运行中分叉和时间线 reducer 输入；已完成 turn 继续显示分享入口，Provider 子 Agent 继续通过专用 timeline API 加载完整历史。分享分页明确传入空的 sending client-message 集合，避免把本地 composer 状态混入只读导出。
- 上游仍未实现 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务选择既有 Agent、Codex 定价与 usage accounting 或 Threadshare 分享。上述 fork 能力全部保留；没有其他重复能力下线。

### 2026-08-01: `upstream/main` `70ed70d36` / `v0.2.5`

- 合入上游 Command Center Agent 控制、项目自定义图标、按需 Relay、Claude SDK 子 Agent、技能选择安装、OpenCode 稳定性、移动侧栏手势和 Darwin Nix 桌面包支持。
- `chatShare` 与上游新增的 `projectCustomIcon` 是相互独立的协议 capability；本轮在协议 schema 和服务端 feature advertisement 中同时保留，客户端继续按各自 capability gate 使用。
- 跟随上游删除已淘汰的 `workspaceGithubClone` 和 `agentWorkspaceInheritance` feature gate；workspace clone 使用项目创建链路，Agent 内 CLI workspace 继承继续使用上游 caller context，不恢复 fork 的旧客户端解析路径。
- 上游没有实现 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务选择既有 Agent、Codex 定价与 usage accounting 或 Threadshare 分享。上述 fork 能力全部保留，没有下线重复实现；provider subagent 仍通过只读 Agent stream 加载完整历史后分享。

### 2026-07-31: `upstream/main` `b6f1274f4` / `v0.2.5`

- 合入上游文件查看器冲突状态修复：区分磁盘内容变化与文件删除，统一文件订阅和读取顺序，避免陈旧读取覆盖删除状态；清理已恢复的冲突，并允许重试初始读取或只读预览错误。同步采用上游新增的 live-file/editor 状态模型、文件冲突 E2E 和多语言文案。
- 同步上游重写后的贡献指南、QA 与协议兼容文档，以及 issue/discussion 引导调整。
- 上游未触及 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务选择既有 Agent、Codex 定价或 Threadshare 分享。本轮全部 fork 能力继续保留，没有下线重复实现；Paseo producer 侧的工具凭据脱敏保持在上传边界。

### 2026-07-30: `upstream/main` `4e6f759da` / `v0.2.5`

- 合入上游 Linux 桌面包启动修复：AppImage 运行时直接启用 `--no-sandbox`，删除会误判 `.deb` / `.rpm` sandbox helper 的通用检测层；同时同步全 workspace `0.2.5` 版本、lockfile 签名与 Nix hash。
- 上游没有触及 macOS entitlements、本地 DMG 标准布局或 React DevTools 下载容错；fork 桌面打包兼容继续保留，并以当前 `0.2.5` 主进程、daemon 和 app bundle 构建 arm64 DMG。
- 上游没有新增 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin、计划任务选择既有 Agent 或只读聊天分享的等价能力。本轮没有下线 fork 功能。

### 2026-07-30: `upstream/main` `d1ce2b77f` / `v0.2.4`

- 合入上游跨 Host 项目分组恢复、`project.list` 协议与项目级设置路由、旧 GitHub CLI 仓库搜索兼容、Agent cwd 注入、idle Agent 后台任务保活、completion 缺失 usage 时保留 context window，以及文件树恢复/checkout diff 稳定性修复。
- 上游时间线 optimistic/pagination rework 已回滚；采用其当前的虚拟化 DOM 结构和 `processTimelineResponse` 本地用户消息 reconciliation，不保留 fork 的 `data-history-row-id` 包装层或已移除的 `sendingClientMessageIds` / `hasAuthoritativeBaseline` 参数。聊天分享继续以 captured tail/head 加载全部 older 页面，并复用该 reducer 产出完整导出历史。
- 上游的 schedule 改动只修复项目 target 名称 hydration，没有创建计划时选择既有 Agent 的表单、跨 Host Agent 选择或 `target: { type: "agent", agentId }` 创建语义；fork 现有 Agent 目标能力继续保留。
- 上游未实现 Status Bar/`status.summary`、usage ledger、多 Host 汇总、共享侧边栏 Pin 或只读聊天分享的等价功能。本轮没有下线 fork 能力；Agent turn completion 同时采用上游 usage 合并以保留 context window，并保留 fork 的非历史 usage ledger 入队。

### 2026-07-29: `upstream/main` `504b687f8`

- 合入上游聊天历史起点分页与图片预览稳定性、Codex 最新计划审批、CLI Agent/schedule thinking 配置、上滑收起键盘、Grok quota 和 Claude 1M context 修复，以及 Linux AppImage/CI 改进。
- 上游的计划 `--thinking` 已与 fork 的创建目标并存；它没有提供创建计划时选择已有 Agent 的表单、跨 Host 选择或 `target: { type: "agent", agentId }` 语义，故保留 fork 现有 Agent 目标能力。
- 上游没有新增 Status Bar/`status.summary`、usage ledger、多 Host 聚合、共享侧边栏 Pin 或聊天分享的等价实现；这些 fork 能力继续保留。本轮没有需要下线的 fork 功能。
- 聊天分享导出已接入上游时间线页的 `hasAuthoritativeBaseline` 协议字段：导出的首个 tail 页面不假定本地快照权威，后续同一历史 epoch 的 older 页面沿用已建立基线，保持完整历史导出的分页行为。

### 2026-07-28: `upstream/main` `cbbf6c168` / `v0.2.3`

- 合入上游工作区创建时携带本地文件与共享状态、项目/工作区目录打开、完整聊天历史分页、父 Agent 生命周期、Codex 项目 skills 发现、Relay 性能与多项 UI/稳定性修复。
- 上游计划表单的 `targetKind: "agent"` 仍只覆盖现有 Agent 目标的编辑/heartbeat 路径；创建计划时没有选择已有 Agent 的入口、跨 Host 选择 UI 或同等提交语义。因此保留 fork 的创建目标分段控件、Agent 选择和 `target: { type: "agent", agentId }` 创建路径。
- 上游没有新增 Status Bar/`status.summary`、usage ledger、多 Host 聚合或共享侧边栏 Pin 的等价实现；这些 fork 能力继续保留。

### 2026-07-27: `upstream/main` `1a1ff882` / `v0.2.2`

- 合入上游 Markdown 长行换行、并排编辑文件的焦点修复、Android 流式对话位置稳定性、桌面退出时停止 daemon，以及 Claude 5 上下文窗口选择修正。
- 上游没有新增 Status Bar/`status.summary`、usage ledger、多 Host 聚合或计划任务选择已有 Agent 的等价实现；fork 对应能力继续保留。
- Status Bar Pin 仍只消费侧边栏 workspace 的 `pinnedAt`、列表投影和 `setWorkspacePinned` API；不恢复独立 Pin 协议或数据结构。
- 2026-07-28 例行同步确认上游端点没有新提交，无需再次 merge 或重新构建。

### 2026-07-22: `upstream/main` `4a4556f49`

- 合入上游 Markdown 行渲染与聊天文件链接行定位修复、侧边栏初始渲染优化、时间线 catch-up 稳定性、工作区服务控制、最近提交历史与桌面终端 hooks 恢复。
- Composer 容器采用上游动画静态样式，同时保留 fork Status Bar 的底部 inset；计划任务已有 Agent、Status Bar 汇总、usage ledger 和 Codex usage 归一化继续保留。

### 2026-07-21: `upstream/main` `aa6384bab`

- 合入上游 workspace 级跨 Provider 会话导入、完整 workspace/Agent 历史同步、网页端直接编辑 workspace 文件、项目首次 workspace 前重命名、服务端端口分配以及 Pi/Codex/OpenCode 修复。
- 上游文件面板已提供 Markdown Preview/Source 分段切换，并与实时文件刷新、网页编辑、保存冲突处理和 Vim 键位集成；采用其实现并删除 fork 旧的独立切换 UI/文案，保留带行号定位时默认 Source 的行为。
- 上游仍未提供计划任务选择已有 Agent 的等价入口，继续保留 fork 的表单、CLI 和持久化语义。
- Status Bar、usage ledger、多 Host 聚合和 Codex usage 归一化仍保留；Codex turn 结束时同时清理上游 client-message 状态和 fork turn usage 状态。

### 2026-07-19: `upstream/main` `c9bcfa763`

- 合入上游的安全自动审批默认值、闲置 Agent runtime 回收、重连恢复、会话时间线同步、Command Center 模型切换和 workspace/CLI 语义更新。
- 上游已通过 `callerAgentId` 将受管 `paseo run` 的调用上下文交给 daemon，由服务端统一解析 workspace 与父子关系；采用该模型，删除 fork 旧的客户端 workspace 查询与 `agentWorkspaceInheritance` capability gate。
- 上游计划任务表单仍未提供选择已有 Agent 作为执行目标的等价入口，保留 fork 的表单、CLI 与持久化语义，并合并上游 cron cadence 校验。
- Status Bar、usage ledger、多 Host 聚合和 Codex 使用量修正仍为 fork 能力，继续保留并与上游的会话恢复、Pin 可见性和 timeline 同步组合。

### 2026-07-18: `upstream/main` `a1de743ef`

- 合入上游 `v0.2.0-beta.1`、Hub、Forge、多 Host 同步流量优化、侧边栏及桌面更新改进。
- 采用上游“每个新增目录独立项目”的 workspace provisioning 模型；保留 fork 的活跃 workspace 优先于已归档同路径记录的回归测试。
- 上游计划表单没有等价的“创建计划时选择已有 Agent”入口，保留 fork 的表单、CLI 与持久化语义。
- Status Bar、usage ledger、多 Host 聚合和 Task Agent workspace 继承均保留；Session context 以新的上游目录/时间线同步为底座，重新接入 Status Summary 刷新与推送。

### 2026-07-17: `upstream/main` `9f5f5fce6`

- `git fetch upstream --prune` 后，上游端点仍是当前 fork 已合入的祖先，没有新增提交需要 merge，也没有需要以下游实现替代的同等功能。
- 计划任务选择已有 Agent 仍没有上游等价实现，保留 fork 的表单、CLI 与持久化语义。
- Status Bar 不再维护独立 session Pin：已改为直接复用侧边栏 workspace 的 `pinnedAt`、列表投影与 `setWorkspacePinned` API；旧 `status.session_pins` 协议、client API、server store 和 capability gate 已删除（`a2c93f414`）。Pin 列表进一步复用侧边栏 workspace entry 与行内容，标题、状态、分支和项目元数据保持一致（`54c6ebf04`）。

### 2026-07-16: `upstream/main` `04e893417`

- 合入上游的桌面 stale daemon lock 恢复、子 Agent 可见性、工具调用展示、desktop/sidebar 布局和项目打开流程修复。
- 上游没有实现 Status Bar 汇总与多 Host pin、既有 Agent 计划任务、GPT-5.5/GPT-5.6 usage 定价、Markdown 预览/原始内容切换或 Task Agent workspace 继承，fork 对应实现全部保留。
- 冲突处理采用上游的 `NavigateToWorkspaceInput` draft target API，删除 fork 旧的 `openDraftTab` 路径；保留 Markdown 切换、Status Bar 底部 inset、usage ledger 终态清理，并与上游 agent run settle 逻辑组合。

## 变更清单

### 1. 全局 Status Bar 与状态汇总

**状态**：fork 核心能力，持续演进中。主要提交：`0319c4a4f`、`242ba12b2`、`c6b9dca11`、`a01e9f27a`、`73ab4efa7`、`74438fc8`、`d8b5e63c8`、`611d1b093`、`51798b7ff`、`a2c93f414`、`54c6ebf04`。

**用户可见行为**：

- 底部全局 Status Bar 展示 token、费用、运行/需要注意/最近会话，并提供会话导航。
- 按 host 获取 `status.summary`；客户端可合并多个已连接 host 的信息，并在会话/历史项显示 host。状态栏的 Pin 直接复用侧边栏 workspace 的 `pinnedAt`、列表投影、完整 workspace entry 和 `setWorkspacePinned` API，因此两处展示信息及置顶/取消置顶行为一致。
- 会话以一级 Agent 聚合；子 Agent 的运行或等待状态汇总到根 Agent，避免大量子 Agent 淹没列表。需要注意的聚合行仍展示根 Agent，但点击后进入真正持有提醒的子 Agent 及其 workspace。
- Provider 子 Agent 可以跨越父 Agent 的 turn 继续异步运行；父 Agent 进入 `idle`、`error` 或 turn canceled 时不得据此终止子项。子项只由 Provider 的真实终态事件或显式 runtime closure（close、reload、archive）路径收敛，并在运行期间继续贡献 workspace activity。
- 清除“需要注意”成功后，客户端会重新拉取该 Host 的权威 `status.summary`；即使增量推送丢失，Status Bar 也不会长期停留在旧的“需要注意”状态。
- 历史只显示当前已加载集合中的一级、非 `closed` Agent；支持刷新、workspace Pin 和紧凑/桌面布局。
- 手机端状态项保持单行并可横向滚动，Android 以末端渐隐提示后续内容；窄屏不能再用 `overflow: hidden` 截掉会话、历史、Pin 或工作区入口。
- 空闲与运行中使用同一状态栏结构；`错误 0` 不展示，有失败 Agent 时显示可点击的错误入口，复用会话列表只展示失败项并导航到真正失败的 Agent。普通会话入口仍展示完整聚合列表，不新增协议字段或旧 RPC fallback。

**关键边界与冲突热点**：

- 协议/SDK：`packages/protocol/src/messages.ts`、`packages/client/src/daemon-client.ts`、`packages/client/src/index.ts`。
- 服务端：`packages/server/src/server/usage-ledger/`、`packages/server/src/server/status-summary/`、`packages/server/src/server/session.ts`、`packages/server/src/server/websocket-server.ts`、`packages/server/src/server/agent/agent-manager.ts`。
- 客户端：`packages/app/src/status-summary/`、`packages/app/src/app/h/[serverId]/_layout.tsx`、`packages/app/src/contexts/session-context.tsx`。

**同步规则**：

- 若上游实现 `status.summary` 或 Status Bar，先比较协议名称、feature gate、payload 和持久化边界。上游协议结构优先；将本 fork 的 usage ledger、root-agent 聚合、多 host 展示、pin 和导航逐项迁移过去。
- 保留 `server_info.features.statusSummary` 的单一 capability gate；不要回退为 client 对旧接口的 fan-out。
- 不新增 Status Bar 专用的 Pin 数据、RPC 或 capability gate。所有 Pin 都以侧边栏 workspace 为权威，状态栏仅消费共享列表投影，并通过同一 workspace Pin controller 写入。
- 上游若只实现 UI 而无相同的 daemon summary/usage ledger，不能直接替换服务端链路。
- 必跑：status-summary 相关 Vitest、`packages/app/e2e/browser/status-bar-running-sessions.spec.ts`、`npm run typecheck`。

**长期依据**：usage 持久化与 provider normalization 由 `docs/data-model.md` 承接；协议、服务端与 UI 行为以本节列出的代码、目标测试和主要提交为准。

### 2. 计划任务选择已有 Agent

**状态**：表单保留 fork 扩展。CLI 使用上游实现，`f33d75d38` 补齐已有 Agent 计划的 inspect 和 logs。主要提交：`231d25f9c`、`c7132c197`。

**用户可见行为**：计划任务表单可以选择已有 Agent 作为执行目标；CLI schedule 创建参数与表单行为保持一致。新建和编辑表单的名称、Prompt 与最大运行次数支持中文等 IME composition。已有 Agent 的计划不再只显示 cadence，可以编辑名称、Prompt 和最大运行次数；旧 heartbeat cadence 无法映射到当前编辑器时，保存其他字段不会强制改写 cadence。

**关键文件**：

- `packages/app/src/components/schedules/schedule-form-sheet.tsx`
- `packages/app/src/schedules/schedule-form-model.ts`
- `packages/cli/src/commands/schedule/create.ts`
- `packages/cli/src/commands/schedule/shared.ts`

**同步规则**：

- 如果上游已支持在计划中选择/复用已有 Agent，直接采用上游的数据模型、表单和 CLI 参数，删除本 fork 的同等分支，不维护两套选择语义。
- 若上游仅增加 UI、但没有等价 CLI 或持久化语义，先保持本 fork 实现并对齐字段命名，再补齐测试。
- 已有 Agent 计划必须保留 Prompt 编辑入口。更新旧 heartbeat 时 cadence 是可选字段；用户没有明确选择新 cadence 时，不得用默认 cron 覆盖原值。
- Web/Electron 的受控输入只在 composition 提交后写入表单模型，不能在中文候选过程中用父组件状态覆盖原生输入值。
- 必跑：`schedule-form-model.test.ts`、`schedules-edit-model-hydration.spec.ts`、`packages/cli/src/commands/schedule/shared.test.ts`、`npm run typecheck`。

### 3. Codex 模型价格表

**状态**：fork 维护项。主要提交：`40cc55580`（GPT-5.5）、`7bdd79b17`（GPT-5.6）、`21ac8b8fe`（Codex usage accounting）。

**行为**：Codex usage 计费使用固定版本的 LiteLLM 价格快照，覆盖 GPT-5.5、GPT-5.6 和 GPT-6；将 Codex app-server 的 thread 累计 token usage 归一化为 foreground turn 内的单调累计值，避免多模型调用、重复通知、resume 或 native counter reset 导致 Status Bar 费用少记。快照更新与历史缺失费用补算约束见 [data-model.md](docs/data-model.md#cost-estimates)。

- 2026-07-30 按 `Wei-Shaw/sub2api` 公开 model pricing catalogue 更新精确变体：`gpt-5.6-sol` 为 `$5/$0.5/$30`、`gpt-5.6-terra` 为 `$2.5/$0.25/$15`、`gpt-5.6-luna` 为 `$1/$0.1/$6`（输入/缓存输入/输出，每百万 token），并补齐 GPT-5.4/GPT-5.5 `-pro` 变体。Status Bar 仍是本地 token 估算；无法反映 sub2api 实例的组倍率、账号倍率、私有模型映射或实际扣费，且价格更新不回填既有 ledger 记录。
- 2026-09-23 将 LiteLLM 快照更新至 `bc3b5b1d5b234b527aa9e4a56e156019f6827e53`，补齐 `gpt-6-sol` 与 `gpt-6-luna`。按 [OpenAI 官方价格](https://developers.openai.com/api/docs/pricing)核对：标准短上下文输入/缓存读取/输出分别为 `$2/$0.20/$10` 与 `$0.10/$0.01/$0.50`（每百万 token）；测试覆盖缓存写入、Fast/Priority、Flex，以及单请求输入超过 272K 的加价边界。已有费用不重定价，未知变体不按家族名猜价。
- 2026-09-30 将 LiteLLM 快照更新至 `04fa760bf2a0a2d7be05302f2bb079a65593e478`，加入 `gpt-6.1-sol` 价格（标准短上下文输入/缓存读取/输出 `$2/$0.10/$10`，每百万 token），并保留其 272K 长上下文、Priority/Flex 和缓存写入档位。已有费用不重定价，未知变体不按家族名猜价。

**关键文件**：

- `packages/server/src/server/model-pricing/`
- `scripts/update-model-prices.mjs`
- `packages/server/src/server/agent/providers/codex-app-server-agent.ts`
- `packages/server/src/server/agent/providers/codex-app-server-agent.test.ts`

**同步规则**：

- 更新价格快照时保留原始内容、来源 revision、SHA-256 和许可证；对照官方价格核对新模型及各档位，不添加模型家族前缀兜底。
- 上游调整 Codex token usage payload 或 ledger 记账时，保留 turn 内累计、native turn id 校验和旧 payload 的单次快照兼容路径；修复不回填既有 ledger 数据。
- 必跑：`pricing.test.ts`；调整 usage 归一化或账本行为时，再跑 `codex-app-server-agent.test.ts`、usage ledger 与 Status Bar usage 目标测试。

### 4. 桌面端与 Web Server 本地打包兼容

**状态**：fork 打包修复，主要来自 `036d6108b`、`cafe5188a`。

**行为**：保留 macOS desktop 打包所需的 entitlements 与 daemon packaging 测试，并允许 desktop 开发环境在 React DevTools 下载失败时继续运行。同步发布两个用途不同的产物：仅支持 Apple Silicon 的固定本地签名 APFS DMG，以及供非 arm64 主机和浏览器用户升级的 Web + Paseo Server tar.gz。承载用户会话的构建机上只做离线产物校验；发布流程不启动打包后的 Paseo 或 Server，也不控制当前运行的主 daemon。

Web + Server 归档沿用官方 Docker 的 workspace pack 链路，包含 `highlight`、`relay`、`protocol`、`client`、`plugin`、`server` 和 `cli` 七个 fork npm 包；server 包内嵌同发布版本 Web UI。各 workspace 按自身 `package.json` 版本写入 manifest 并逐项验证，允许 plugin SDK 独立版本化。归档不携带构建机的 arm64 `node_modules`，目标主机使用 Node.js 22/npm 为自身架构安装外部依赖。

**关键文件**：

- `packages/desktop/build/entitlements.mac.plist`
- `packages/desktop/build/entitlements.mac.inherit.plist`
- `packages/desktop/src/main.ts`
- `packages/desktop/src/daemon/desktop-packaging.test.ts`
- `scripts/build-web-server-release.mjs`
- `scripts/build-daemon-web-ui.mjs`
- `shedule-synup.md`

**同步规则**：

- 上游调整 Electron 版本、签名、entitlements 或 daemon 打包时，先保留本 fork 的 macOS 打包约束，再按上游机制重写；不要只解决 TypeScript 冲突后跳过实际 arm64 DMG 验证。
- 上游 GitHub Release 的 x64 tar.gz 是 Linux Electron 桌面包，不视为 Web + Server 等价产物。若上游改变 Docker/npm 发布机制，保持七个内部 package 同批安装和 server 内嵌 Web UI，再按新机制迁移。
- 必跑：desktop packaging 目标测试、macOS arm64 DMG/签名/包内容离线校验，以及 Web + Server 归档校验和临时 npm prefix 安装。需要 daemon 或 packaged desktop 端到端冒烟时，改在不承载用户会话的独立主机或容器执行。
- 本地构建前删除同版本的 `Paseo-*.dmg`、`*.blockmap`、`*.zip` 和 `release/mac-arm64/`，防止误将旧产物当成新包上传。
- 发布流程禁止运行 packaged desktop smoke 以及 `paseo daemon start`、`stop`、`restart`。临时 `PASEO_HOME` 只隔离数据，不保证控制命令不会连接默认端口 `6767`；构建前和上传前只读核对主 daemon 的监听 PID 与 `/api/health`，状态变化时中止并报告。
- 两种产物上传到 commit 隔离的 OSS 路径；发布通知必须明确 DMG 仅支持 Apple Silicon，并单列 Web + Server 下载链接和 Node.js 22/npm 要求。
- 上传前检查 DMG 修改时间、SHA-256 和打包后的 `app-dist` 是否包含本次功能；OSS 使用 `版本/commit SHA` 的不可变路径，不能只覆盖同名 URL。

### 5. Task Agent CLI workspace 继承

**状态**：已由上游实现替代；fork 不再维护重复的客户端解析路径。

**行为**：Paseo-managed Agent 内的 `paseo run` 将 `PASEO_AGENT_ID` 作为 `callerAgentId` 发送给 daemon，由服务端复用与 agent-scoped MCP 相同的 workspace 与父子关系策略，不再为每个 Task Agent 创建侧边栏条目。外部自动化可使用显式 `--workspace` 选择现有 workspace；daemon 不会按 cwd 合并所有 workspace。

**关键文件**：

- `packages/cli/src/commands/agent/run.ts`
- `packages/client/src/daemon-client.ts`
- `packages/protocol/src/messages.ts`
- `packages/server/src/server/session.ts`
- `skills/paseo/SKILL.md`

**同步规则**：

- 同 cwd workspace 可以合法并存，不能只凭路径自动合并或在 UI 层去重。
- Agent 内 CLI 必须将 `PASEO_AGENT_ID` 传递为 `callerAgentId`，由 daemon 解析调用者 workspace；无法解析时显式失败，不能静默创建。
- 上游变更 caller context 或 workspace 创建 API 时，优先采用其协议和服务端策略，不恢复客户端查询或旧 capability gate。
- 必跑：CLI run、CLI workspace precedence 与 session 目标测试。

### 6. Markdown 预览切换原始内容

**状态**：已由上游实现替代。

**行为**：上游文件面板提供统一的 Markdown/HTML Preview/Source 分段切换，并集成网页编辑、实时文件刷新、保存冲突处理和 Vim 键位。切换状态仅作用于当前文件；带行号定位的链接直接打开 Source 视图，以保留定位高亮。

**关键文件**：

- `packages/app/src/file-pane/pane.tsx`
- `packages/app/src/file-panels/choice/`
- `packages/app/src/file-panels/source/`
- `packages/app/src/i18n/resources/*.ts`

**同步规则**：

- 采用上游文件面板的状态模型、render kind 和控件位置；带行号定位时默认 Source 的行为由上游统一模型负责。
- 不恢复 fork 的 Markdown 专用 helper、图标切换 UI、独立文案或旧文件读取路径。
- 必跑：文件面板 choice/source 目标测试、`resources.test.ts`、`npm run typecheck`。

### 7. 只读聊天分享

- 2026-09-16：Markdown 文件工具栏在“预览 / 源码”旁增加“分享”，通过 Host 的 `fs.document.share` RPC 调用 Threadshare 文档 API，分享当前编辑内容和本地图片，成功后复制链接。复用 `daemon.chatShare.baseUrl`，以可选 `documentShare` capability 隔离旧 Host；实现边界与图片规则见 [文档分享说明](docs/changes-by-me.md#markdown-document-sharing)。上游暂无等价实现，保留。

**状态**：fork 功能。主要提交：`7c9a99eb3`、`1ecfe1612`、`6f6d0f18d`、`425fda60e`。

**行为**：聊天消息菜单支持异步分享，用户依次选择起点和终点，客户端按完整对话轮次导出该范围，上传 JSON 后复制只读访问链接。Threadshare 是独立仓库 `team-harness/threadshare`，拥有 `threadshare-history@v1` 协议、受限 History API、只读 Viewer、Codex/Claude CLI 适配和云部署模板。Paseo 只是该协议的生产者，不再承载服务端、Web 或云凭证。

- 2026-07-30：新版 Paseo 与 Threadshare CLI 输出通用的 `threadshare-history@v1`；Threadshare 新服务部署在 `https://cloud-thread.team-harness.com`，服务端单向兼容旧 Paseo v1 JSON。原 `https://paseo-share.team-harness.com` 服务保持原版本，不作为新协议端点。
- 2026-07-30：Threadshare CLI 以公开 npm 包 `@team-harness/threadshare` 发布；默认服务为 `https://cloud-thread.team-harness.com`，也可通过 `--url` 或 `THREADSHARE_URL` 覆盖。独立仓库随包提供 Codex、Codex Cloud（`CODEX_HOME`）和 Claude 使用 Skill。
- 2026-07-30：Codex App Server 创建的子 Agent 使用其自身 child-thread timeline，并非独立的 Paseo Agent 持久化记录。只读子 Agent 面板复用聊天分享 UI，但通过 `fetchProviderSubagentTimeline` 分页加载完整 child-thread 历史后再导出；分叉和继续聊天仍保持不可用。
- 2026-07-31：Paseo 在生成 `threadshare-history@v1` 时脱敏会话标题、普通消息、thought、todo、activity 以及递归工具输入、输出和错误中的凭据，包括敏感字段、Basic/Bearer/Token Auth、URL 密码及常见 token。字符串化 JSON 通过语法树定位敏感值，不直接用正则改写 JSON 结构，因此不会破坏嵌套 JSON 或改变大整数、高精度数值字面量；token 计数、鉴权状态和说明性认证文本保持原样。脱敏发生在客户端上传前，不依赖 Threadshare 服务端清洗。
- 2026-08-02：上传体不超过 Threadshare 的 5 MiB 限制时保持原样；超过限制时，完整保留用户、assistant 及其他非工具记录，将同一工具调用的状态更新合并为最终状态，只保留工具名称、首次调用时间、请求参数和最终状态，删除已识别工具类型的返回值与错误详情。未来未知 detail 类型无法可靠区分请求和返回，保持原样并交给最终大小检查。压缩后仍超限时在发起网络请求前中止，并提示选择更靠后的用户消息；其他上传失败会显示服务端原因，不再被通用错误吞掉。
- 2026-08-06：Android Metro 将 `jsonc-parser` 定向到可静态分析的 ESM 入口。该包的 UMD 工厂会遮蔽 `require`，导致 release bundle 漏掉 `impl/*` 并在恢复工作区时原生崩溃；本地 APK 构建在 Gradle 前验证实际 Android Metro 图，禁止 UMD 入口并要求完整 ESM 依赖。
- 2026-08-06：Review Comments 与 Host 项目匹配排序不使用 Hermes 尚未实现的 `Array.prototype.toSorted()`；复制数组后使用 `sort()`，保留非变异语义并避免 Android 工作区恢复进入错误边界。
- 2026-08-06：普通 Agent 的分享起点直接读取 daemon 的完整 prompt index，并按 timeline `seq` 对齐已加载的权威完整历史；不再从当前客户端窗口临时枚举用户消息。Provider 子 Agent 没有普通 Agent prompt index，继续使用其专用完整 timeline。
- 2026-08-19：任务列表的内部 `id`、`status`、`activeForm` 字段不得透传到 Threadshare；导出边界固定投影为协议允许的 `text` 与 `completed`，避免上游扩展 `TodoEntry` 后触发 `Unsupported Threadshare history`。
- 2026-08-21：分享改为先选起点、再选终点；终点包含该用户消息对应的完整 assistant、thought 和工具调用，下一条用户消息及后续内容不进入导出。终点列表从已选起点开始，返回按钮可重新选择起点。

**关键文件**：

- `packages/app/src/chat-share/history.ts`
- `packages/app/src/chat-share/upload.ts`
- `packages/app/src/agent-stream/view.tsx`
- `packages/app/metro.config.cjs`
- `scripts/verify-android-metro-bundle.mjs`
- `https://github.com/team-harness/threadshare`

**同步规则**：

- 上游若提供等价聊天分享，优先采用其导出协议、上传 API 和 Viewer URL 结构；迁移时保留全量历史分页、分享起点选择和异步 UI 状态。独立 Threadshare 服务仍应作为其他 Agent 客户端的通用实现。
- 上游的 assistant 选区复制、聊天滚动恢复和最近会话保活可以作为聊天表面的基础能力，但不能替代完整历史加载、分享起点选择、producer 侧脱敏和上传体积限制。
- 导出的时间线页必须跟随上游 `TimelinePage` 协议字段，尤其是 history epoch 与权威基线语义，不能把客户端当前已加载的局部消息当作完整历史。
- Codex 子 Agent 分享不得按普通 Agent ID 读取本地持久化文件；必须使用上游 provider-subagent timeline API，并在 epoch 重置、游标过期或 timeline gap 时中止分享。
- 分享导出的所有可见文本和工具数据必须在 producer 侧完成凭据脱敏；不能假设 Threadshare API 会清洗正文。字符串化 JSON 必须结构化处理，不能用正则直接改写；同时不能误删 token usage、鉴权状态等非凭据元数据或说明性认证文本。
- 5 MiB 压缩只能损失工具返回与错误详情；用户和 assistant 消息不得截断或改写。若上游或 Threadshare 调整请求大小限制，应以服务端协议常量为准同步 producer 测试，不得通过静默丢弃消息规避限制。
- `jsonc-parser` 在 Metro 中必须使用 ESM 入口；不得恢复默认 UMD 入口或移除 Android Metro 图检查。
- 移动端共享路径不得依赖当前 Hermes 未实现的 `Array.prototype.toSorted()`；排序只读输入时先复制数组。
- 必跑：聊天分享导出/上传目标测试、时间线分页测试、`npm run typecheck`。

### 8. 脱离项目分组的侧边栏行保留项目名

**状态**：项目上下文为 fork 修复；运行状态视觉已迁移到上游实现。提交：`f548d71e0`。

**行为**：工作区标题继续遵循用户选择的 Title/Branch name 偏好。状态分组、侧边栏 Pinned 区和顶部状态栏 Pinned 面板中的工作区脱离了项目父行，因此在主标题下显示项目名；普通项目分组内的子行仍保持单行。侧边栏和工作区聊天 Tab 的运行中状态统一使用上游 `StatusRing`，不使用容易与完成状态混淆的静态圆点。

**关键文件**：

- `packages/app/src/components/sidebar/sidebar-workspace-row-content.tsx`
- `packages/app/src/components/sidebar-workspace-list.tsx`
- `packages/app/src/components/sidebar/sidebar-status-list.tsx`
- `packages/app/src/status-summary/status-bar-session-pins.tsx`
- `packages/app/src/screens/workspace/workspace-tab-presentation.tsx`

**同步规则**：

- 不要通过重置 `workspaceTitleSource` 修复项目上下文；用户选择 Branch name 时，分支仍是主标题。
- 脱离项目分组的行必须把项目名渲染为可见次级文字。项目图标和 accessibility label 不能代替可见文字。
- 次级文字保持单行截断，不能撑宽窄侧边栏或移动端布局。
- 运行中指示器在侧边栏与工作区聊天 Tab 中必须保持相同的 `StatusRing` 形态、状态色和无障碍语义；不要回退为静态圆点或重新维护 fork 专用动画路径。
- 必跑 `status-bar-running-sessions.test.tsx`、`sidebar-groups-and-ordering.spec.ts` 的状态分组场景和 `sidebar-workspace-actions.spec.ts` 的置顶快捷键场景。

**最近同步判断**：2026-08-10 合入上游 `02c4bc76a` 后，采用上游 `StatusRing` 替代侧边栏和工作区聊天 Tab 的 fork `SyncedLoader`；脱离项目分组的项目名继续位于 Meta Row 首项，加载、运行、needs-input 和其他静态状态保持各自无障碍语义。

### 9. 常用 Prompt 集合

**状态**：fork 功能。提交：`947f4cbae`、`3b1dc3e0a`。

**行为**：Composer 工具栏提供 Host 级常用 Prompt 集合，支持搜索、新建、编辑、删除，并把 Prompt 精确插入当前选区后恢复输入焦点；插入不会自动发送。集合由 daemon 持久化到 `$PASEO_HOME/prompt-library.json`，连接同一 Host 的浏览器、桌面端、移动端和终端共享，项目、工作区和 Agent 不再各自保存。首次打开时若发现旧的客户端本地集合，会询问后幂等合并到当前 Host；合并成功才删除旧 key，取消或失败时保留并可重试。Web/Electron 编辑器保留中文等 IME 的完整 composition，标题和正文不会在候选提交时重复或丢失。

**关键文件**：

- `packages/app/src/prompt-library/`
- `packages/app/src/composer/index.tsx`
- `packages/app/src/composer/input/input.tsx`
- `packages/protocol/src/messages.ts`
- `packages/client/src/daemon-client.ts`
- `packages/server/src/server/prompt-library/`
- `packages/server/src/server/session/prompt-library-session.ts`
- `docs/data-model.md`

**同步规则**：

- 上游若提供等价 Prompt 集合，采用上游 UI、数据模型和持久化边界，迁移 `$PASEO_HOME/prompt-library.json` 后删除 fork 重复入口，不保留双路径。
- 插入必须替换当前选区、恢复焦点且不自动发送。
- Host 存储写入保持原子和串行；单条损坏记录可以跳过，JSON 或根 envelope 损坏必须阻止普通 CRUD 覆盖，只有显式确认重置可以清空。
- `server_info.features.promptLibrary` 是唯一 capability gate；旧 Host 明确提示更新，不能回退到客户端本地存储。
- 旧 `@paseo:prompt-library` 只用于一次迁移。合并按规范化标题与正文精确去重，保留 Host 顺序；旧 ID 冲突时生成新 ID。损坏的旧本地数据只能在明确确认后单独删除，不能清空 Host 集合。
- `AdaptiveTextInput` 的文字由原生控件持有；Prompt 未提交 draft 不得在每次 `onChangeText` 时触发父组件重渲染，否则 Web/Electron 会提前结束 IME composition。

**验证**：`model.test.ts`、`service.test.ts`、`resources.test.ts`、`prompt-library.spec.ts`（包含 Chromium CDP 中文 IME composition）、`npm run typecheck`、`npm run lint`。

**最近同步判断**：2026-08-05 的上游 `0b624b558` 没有等价常用 Prompt 集合；保留 Host 端存储、旧客户端数据确认迁移和 IME 安全编辑实现。

### 10. 对话选区引用与文件 Review Comments

**状态**：fork 功能。提交：`044802203`。

**行为**：对话中的用户或 Assistant 文本可以按原 Markdown 引用到 Composer，替换当前选区、恢复焦点且不自动发送。每个已完成 turn 只在最后一条 Assistant 回复的最后一个 Markdown 段落末尾内联展示一次弱化的本地化时间；运行中的回复和工具调用不展示时间，时间元数据也不进入复制或引用内容。文件 Markdown 预览、代码预览和 Source 视图支持对选区留评论；代码与 Source 使用精确行号，Markdown 预览在没有可靠源码映射时只记录选中文字。评论按 workspace 隔离并持久化，File 与 Changes 共用 Review summary，汇总选区评论和 diff 行评论，支持一键复制、逐条删除，以及确认后删除当前汇总中的全部评论。用户首次把汇总交给 Agent 时选择当前 workspace 的既有 Agent 或按最近 Agent 配置新建一个；首次成功投递后，该 workspace 永久绑定同一 Agent，后续只追加新增或修改过的评论。后续投递直接使用持久化的关联 `agentId`，不以 Agent 是否运行、是否仍在当前客户端列表或是否归档作为发送按钮门槛；服务端和 Composer 负责处理真实可投递性。评论投递复用 Composer 的发送策略：`interrupt` 直接提交，`queue` 在 Agent 运行时加入同一队列；队列接收成功即更新投递记录并释放 Review 操作锁。Android 原生选择保留系统复制/翻译菜单，并在选区末字下方显示 fork 的引用或评论按钮；下方空间被键盘压缩时自动翻到上方。

**关键文件**：

- `packages/app/src/assistant-selection-copy/`
- `packages/app/src/composer/index.tsx`
- `packages/app/src/review/workspace-comments.ts`
- `packages/app/src/review/workspace-comments-store.ts`
- `packages/app/src/review/delivery.ts`
- `packages/app/src/review/delivery-store.ts`
- `packages/app/src/native-text-selection/`
- `packages/app/modules/paseo-text-selection/`
- `packages/app/src/review/selection-surface.web.tsx`
- `packages/app/src/review/summary-trigger.tsx`
- `packages/app/src/file-pane/`
- `packages/app/src/review/file-panel-review.tsx`
- `packages/app/src/file-panels/source/`

**同步规则**：

- 上游若提供等价能力，采用其交互表面和数据模型，迁移已有 workspace 评论后删除 fork 重复入口，不保留双路径。
- 引用必须生成合法 Markdown blockquote，精确替换 Composer 当前选区、恢复焦点且不自动发送。
- 评论必须按 `workspaceId` 隔离；同一 workspace 的 File、Changes、preview/source/diff 需要汇总到同一 Review summary。
- 删除全部必须同时清理 selection 和 diff 两类 store，取消确认时不能改变数据；清空后关闭 summary，并确保刷新后评论不会恢复。
- 首次成功投递后，workspace review 必须固定到同一 Agent；多个 Review summary 入口使用共享 operation token，发送副作用发生前完成原子占用，不能把同一批评论发给两个 Agent。
- 投递账本按评论 `updatedAt` 记录 revision；后续只发送新增或更新的评论。Review 不自行阻止运行中 Agent 的投递；它复用 Composer 的 `interrupt` / `queue` 设置，并在消息直接提交或成功进入队列后记录 revision。
- 已关联 Review 的发送资格只依赖连接、待发送评论和 operation lock；客户端 Agent 列表中的缺失或归档状态不能禁用发送，最终可投递性由发送请求结果决定。
- 没有 AST 级源码映射时，Markdown 预览不得猜测行号；代码预览和 Source 选区继续保留精确范围。
- Web/Electron 与 Android 的操作按钮都锚定选区最后一个可见字符，优先放在下方；可视区域不足时翻到上方并限制在屏幕横向边界内。
- Android 必须保留系统复制/翻译 ActionMode；打开评论编辑器前结束当前系统选区，避免 ActionMode、软键盘和评论面板同时争抢空间。原生无法可靠映射源码时仍只保存选中文字，不猜测行号。
- iOS 在没有等价原生选区桥接前继续保留系统复制菜单，不显示不可用入口。

**验证**：`quote.test.ts`、`workspace-comments.test.ts`、`delivery.test.ts`、`composer/actions.test.ts`、`store.test.ts`、`resources.test.ts`、`assistant-selection-copy.spec.ts`、`file-review-comments.spec.ts`、`npm run typecheck`、`npm run lint`。

**最近同步判断**：2026-08-26 的上游 `996d4ec52` 仍没有直接引用到 Composer、文件选区 Review Comments、Android 原生选区操作或跨 File/Changes 的 Review summary；保留 fork 实现，并接入上游 Explorer sidebar 与 Changes toolbar。

### 11. 工作区内聊天标签切回跟随最新消息

**状态**：fork 修复。

**行为**：同一工作区内从一个 Agent 标签切到另一个标签再切回时，重新选中的聊天回到对话底部并继续跟随最新输出。切换到其他工作区再返回时仍保留用户主动停留的历史阅读位置，不把工作区级隐藏误判为 Agent 标签切换。

**关键文件**：

- `packages/app/src/components/retained-panel.tsx`
- `packages/app/src/agent-stream/strategy-web.tsx`
- `packages/app/src/screens/workspace/workspace-screen.tsx`

**同步规则**：

- Retained panel 必须区分最近一层标签自身的 `localActive` 与包含祖先可见性的 `active`。聊天只在本工作区内由未选中变为选中时回到底部。
- 工作区路由失焦/恢复继续走阅读位置恢复链路；不能因为祖先重新可见就覆盖用户保留的历史位置。
- 回到底部时恢复 follow-output，并在虚拟列表布局稳定后补一次 settle；用户随后的滚轮或滚动条意图仍必须停止跟随。

**验证**：`strategy-web.test.tsx`、`agent-scroll-return.spec.ts`、`npm run typecheck`、`npm run lint`。

**最近同步判断**：2026-08-05 的上游 `0b624b558` 支持 retained chat 阅读位置恢复，但没有区分工作区祖先可见性和同一工作区内 Agent 标签的本地激活语义；保留 fork 修复。

### 12. Fork Android 独立安装与本地 APK 构建

**状态**：fork 分发能力。

**行为**：Android production 使用 `com.teamharness.paseo`，与上游
`sh.paseo` 独立安装；iOS bundle identifier 保持 `sh.paseo`。仓库根目录的
`npm run build:android-apk` 在不启动模拟器、不控制 Paseo daemon 的前提下，
构建包含四种 Android ABI 的 production APK，并校验包名、固定本地签名和
SHA-256。首次联网构建会使用本机代理并填充 SDK、Gradle 与本地 Maven 缓存，
后续支持 `--offline` 冷构建和 `--reuse-native-project` 增量重试。定时同步发布
必须把 APK 与 DMG、Web + Server 包一起上传 OSS，并通过固定群的 bot 通知分发。

**关键文件**：

- `packages/app/app.config.js`
- `scripts/build-android-apk.mjs`
- `scripts/android-local-maven.init.gradle`
- `docs/android.md`
- `shedule-synup.md`

**同步规则**：

- 上游 production Android package id 变化时，继续保留
  `com.teamharness.paseo`；不要连带修改 iOS bundle identifier。
- `packages/app/.secrets/` 下的 release keystore 是本 fork Android 升级身份；
  不得提交、替换或在每次构建时重新生成。构建脚本只能在文件缺失时创建。
- 本地构建必须保持主 daemon 只读，不运行 emulator、`adb install` 或任何
  daemon start/stop/restart 命令。
- 依赖或工具链升级后先联网补齐缓存，再以 `--offline` 验证当前依赖闭包；
  不把构建机的缓存、generated Android project 或 APK 提交进 Git。
- 发布 APK 必须对应当前已提交版本且文件名不能带 `-dirty`。只有逐项确认未跟踪
  文件与 Android 构建无关时才能使用 `--ignore-untracked`；该选项不得隐藏已跟踪改动。
- 每次有上游更新的定时发布都必须构建、校验、上传 APK，并在群通知中同时给出
  DMG、Web + Server 和 APK 三个下载链接。
- APK 的 `versionName` / `versionCode` 必须按 `native-release-version.js` 校验；beta
  后缀保留在发布文件名中，原生 `versionName` 使用三段数字版本。
- APK 公网下载与验证必须使用 bucket CNAME `openweb.bzy.ai`；阿里云 OSS 默认域名会以
  `ApkDownloadForbidden` 拒绝 APK 分发。
- 只有 OSS 对象元数据和公网 URL 均验证成功后，才删除本轮本地 APK、checksum sidecar
  和 Gradle APK 输出。上传失败时保留重试；keystore、SDK、Gradle/Maven 缓存和 generated
  Android project 始终保留。

**验证**：`npm run build:android-apk -- --offline`、`aapt dump badging`、
`apksigner verify --print-certs`、APK ABI 列表、`npm run typecheck`、
`npm run lint`。

**最近同步判断**：2026-08-06 的上游 `fb5cfb9fb` 没有 fork 独立 Android
安装身份或固定本地签名的离线 APK 构建入口，保留本能力。

### 13. Composer 完整用户消息历史

**状态**：上游键盘交互 + fork 完整历史数据源。2026-10-29 移除 fork 重复导航状态机。

**行为**：Composer 为空时，`ArrowUp` 从最近一条用户消息开始向前遍历完整会话历史；`ArrowDown` 向后遍历并最终回到空输入。用户手动编辑历史内容后退出导航状态；多行消息优先移动光标，到首/尾行才切换历史，沿用上游 `ComposerRecall`。新 Prompt 到达时刷新完整索引；回忆斜杠消息不会打开命令菜单。

**关键边界**：daemon 的 `agent.timeline.list_prompts` 是聊天罗盘、分享起点和 Composer 历史的唯一用户消息索引。索引同时提供折叠后的 `preview` 与保留换行的完整 `text`；`text` 在 wire schema 中保持 optional，并由 `server_info.features.composerMessageHistory` 单点 gate，保证旧客户端仍可解析新 daemon、旧 daemon 仍可连接新客户端。

**关键文件**：

- `packages/app/src/composer/history.ts`
- `packages/app/src/timeline/use-agent-timeline-prompt-index.ts`
- `packages/protocol/src/messages.ts`
- `packages/server/src/server/agent/timeline-prompt-index.ts`

**同步规则**：上游若提供等价的 Composer 历史导航，采用其键盘和草稿状态模型，但必须继续由完整会话索引供数，不能退回当前已加载 timeline window。协议字段只能保持或扩宽兼容性，删除 capability gate 前须达到对应 daemon 版本下限。

### 14. 超长对话的客户端有界 Timeline 兼容

**状态**：fork 临时修复。

**行为**：App 通过 `DirectorySync` 发出的 `tail`、`before` 和 `after` timeline 请求统一把 `projection: "projected"` 改写为 `projection: "canonical"`，并使用每页 100 条 canonical timeline 行。旧 Host 的 projected 分页可能因跨区间 tool lifecycle 把有限页面扩成完整历史，并把十几 MiB 的加密响应作为单个 Relay frame 发送，最终以 WebSocket `1009 Message Too Big` 断开。canonical 分页严格遵守请求窗口，使客户端能够一次加载更多聊天内容，同时避免超长对话进入重连循环。

2026-10-29 上游改为保留 projected timeline，当前 Host 不再按请求的 `projection` 切换存储视图；100 是 projected item 目标，`wholeTurns` 可为完整回合扩展窗口。此时沿用上游回合分页语义；canonical 改写继续保护尚未升级的 Host，不将新 Host 的完整回合页面误称为严格 100 行上限。

2026-12-28 上游为支持 `bounded_timeline_pages` 的客户端统一限制每页 200 行和 512 KiB，至少保留一整行。当前 Host 可以拆分长回合。旧 Host 仍需兼容改写，遇到缺口时透传 `fresh` 选项以重新读取。

**关键文件**：

- `packages/app/src/runtime/directory-sync/index.ts`
- `packages/app/src/runtime/directory-sync/index.test.ts`

**同步规则**：这是只能更新客户端时的止血路径。必须在 `DirectorySync.fetchTimeline` 中统一覆盖三种方向，不能只改 tail plan；改写后的 canonical 页面固定为 100 条，cursor、mergeWindow、requestId 等其余请求字段保持不变。等受支持 Host 的 projected timeline 具备 canonical coverage 和响应字节上限后，删除 `COMPAT(bounded-projected-timeline)` 改写并恢复 projected 请求。

**验证**：`directory-sync/index.test.ts`、`npm run typecheck`、`npm run lint`。

### 15. Agent replacement 卡死恢复

**状态**：fork 修复。主要提交：`95f727124`。

**行为**：替换失败时，若 provider 仍持有活动 turn/run，Agent 继续保持 `running` 并要求真实中断确认；若活动身份已经全部终止，则清除 `pendingReplacement` 并恢复为 `idle` 或 `error`，后续用户消息可以正常启动新 turn。仅残留 `lifecycle: running`、但没有 `activeForegroundTurnId`、`activeTurnId` 或 tracked run 时，发送消息不会再中断一个不存在的 provider turn。同一 `child → caller` 的完成通知去重已于 2026-09-26 迁移到上游实现，不再维护 fork 重复路径。

**关键文件**：

- `packages/server/src/server/agent/agent-manager.ts`
- `packages/server/src/server/agent/agent-manager.test.ts`
- `packages/server/src/server/agent/agent-prompt.ts`
- `packages/server/src/server/agent/agent-prompt.test.ts`

**同步规则**：中断确认保护不能放宽，也不能在父 Agent 进入终态时取消仍异步运行的子 Agent。上游调整 steer/replacement admission 时，继续以真实 turn/run 身份判定活动状态，保留 replacement 失败后的条件状态恢复。完成通知去重直接采用上游机制，不恢复 fork Map 或重复测试。

**验证**：`agent-manager.test.ts`、`agent-prompt.test.ts`、`npm run typecheck`、`npm run lint`。

**最近同步判断**：2026-09-26 的上游 `8cd989529` 已处理重复完成监听，采用上游实现与 MCP 回归测试；仍未覆盖 replacement 失败后残留的伪 `running` 状态，继续保留条件状态恢复。

## 同步上游操作清单

1. 先确认工作区干净或把本地未提交改动隔离；当前待提交的变更必须单独处理，不能混入上游 merge。
2. `git fetch upstream`。GitHub 网络不通时，先检查本机代理后再配置当前命令/会话使用代理。
3. 阅读 `git log --oneline HEAD..upstream/main`，并对照本文件的“关键文件”和“同步规则”。
4. 合并 `upstream/main`。冲突优先级：协议/持久化 -> 服务端 -> client SDK -> Status Bar UI -> schedule UI/CLI -> desktop 打包 -> 测试与文档。
5. 对每个上游同等能力做明确决定：`采用上游并删除 fork 重复代码`、`上游为基础迁移 fork 扩展`、或 `保留 fork 实现`。把决定写回本文件。
6. 执行受影响区域的目标测试、`npm run format`、`npm run lint -- <changed-files>`、`npm run typecheck`；涉及桌面端时额外构建 macOS arm64 安装包。
7. 更新“比较基线”、新增/修改提交号和同步日期，再提交 merge 结果。

## 新条目模板

```markdown
### {能力名称}

**状态**：fork 功能 | fork 修复 | 待提交 | 已由上游替代。
**提交**：`{sha}`。
**行为**：{用户可见或运行时变化}。
**关键文件**：`{path}`。
**同步规则**：{上游等价时的取舍、不可破坏的兼容/数据约束}。
**验证**：`{目标测试或构建命令}`。
**最近同步判断**：{日期、上游版本、最终决定}。
```
