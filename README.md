# TaskPulse

**给 DSH 的任务装上实时进度：输入框上方的原生卡片、一个共享看板，以及 `/tp` 命令。**

TaskPulse 让“任务做到哪一步、谁在做、下一步是什么”始终可见，而不是藏在日志里。

![DSH 输入框上方的 TaskPulse 卡片](https://raw.githubusercontent.com/QuYue/dsh-task-pulse/main/docs/screenshots/dsh-card.png)

- 适用于 DSH **0.2.2+**，已验证 **DSH 0.2.2**、**DSH 0.3.0-rc.4** 与 **DSH 0.4.0-rc.1**；
- npm：**`@quyue1541/dsh-task-pulse`**；
- 技能：`/task-pulse`；
- 命令：`/tp`；
- 数据只保存在本机，看板默认只监听 `127.0.0.1:8770`。

## 它解决什么问题

长任务、多步骤任务和多 agent 任务，通常只能靠翻聊天记录来确认进度。TaskPulse 用一份版本化计划 + 只追加事件，自动推导出当前状态：

```text
Session（DSH 会话 / 工作区）
└── Project（一个 session 下可以有多个逻辑项目）
    └── Task（一次请求）
        └── Step（可并行、带进度、可依赖）
```

- **计划**（`plan.json`）：要做什么、谁负责、依赖关系；
- **事件**（`events/<agent>.jsonl`）：每个 agent 只追加自己做了什么；
- **看板**（`state.json` / `BOARD.md`）：从计划与事件推导，只读；
- **DSH 卡片**：把当前 session 的最新任务直接放在 composer 上方。

## 界面

### DSH 原生卡片

卡片位于 `conversation.input.dock`，在输入框上方显示当前 session 的最新任务。折叠时显示任务状态、进度条和进行中的步骤；点击标题展开完整步骤表（状态、步骤、执行者、开始/结束时间、耗时）。

- 只显示当前 session 的最近任务，不会混入其他会话；
- 与 DSH 原生 Todo 共用插槽（Todo order 0，TaskPulse order 1）；
- 任务完成后仍会保留在历史记录中；
- 右侧栏「开始」页的 **更多工具 → 任务查看** 可在 DSH 内置浏览器打开 8770 看板。

### 实时网页看板

浏览器打开 `http://127.0.0.1:8770/`，可以查看所有项目、任务与执行者。

![TaskPulse 看板总览](https://raw.githubusercontent.com/QuYue/dsh-task-pulse/main/docs/screenshots/board-overview.png)

单个任务页面包含：

- Agent 泳道：每个 agent 的状态、当前步骤、最后心跳；
- 任务进度表：状态、步骤、执行者、时间、耗时、依赖阻塞、证据；
- 事件流：所有 agent 的追加事件，支持与步骤互相跳转；
- 计划变更历史：每次 `revise` 的版本、原因与增删改步骤；
- SSE 实时刷新，无需手动刷新页面。

![TaskPulse 任务详情看板](https://raw.githubusercontent.com/QuYue/dsh-task-pulse/main/docs/screenshots/board-run.png)

## 语言与时区

TaskPulse 的界面支持 **简体中文 / English** 和可配置的 **IANA 时区**。这是 Hub 级全局设置，同一 Hub 下的看板、DSH 卡片和 `/tp` 设置命令共用。

看板右上角的 **Settings / 设置** 可以直接切换：

- 语言：`zh-CN` / `en`；
- 时区：第一项和默认值是 **跟随系统（system）**；也可选择常见时区或任意 IANA 时区；
- 默认语言：`zh-CN`；默认时区：`system`。

![TaskPulse 设置弹窗](https://raw.githubusercontent.com/QuYue/dsh-task-pulse/main/docs/screenshots/settings-dialog.png)

![English interface with Asia/Tokyo timezone](https://raw.githubusercontent.com/QuYue/dsh-task-pulse/main/docs/screenshots/dsh-card-en.png)

也可以通过命令修改：

```text
/tp settings
/tp language zh-CN
/tp language en
/tp timezone Asia/Shanghai
/tp timezone America/New_York
/tp timezone system
```

设置保存在 Hub 的 `settings.json`（默认 `~/.dsh/progress/settings.json`），不是任务计划或事件数据。任务标题、备注、步骤名称和证据等历史内容不会被翻译；已有任务标题中的 `HH:MM` 不会被重写，之后新建的任务使用当前时区的时间。已有时间戳保持原值，只是按所选时区显示。

## 安装

### DSH 插件市场 / Plugin Manager（推荐）

1. 打开 **Settings → Plugins**，在插件市场搜索 **TaskPulse**，或打开 **Add plugin**；
2. 输入包名：

   ```text
   @quyue1541/dsh-task-pulse
   ```

3. 安装后重启 DSH Desktop（client bundle 需要重新加载）。

也可以直接使用 npm 包名查看最新版本：

```bash
npm view @quyue1541/dsh-task-pulse version
```

### 本地开发安装

```bash
git clone https://github.com/QuYue/dsh-task-pulse.git
cd dsh-task-pulse
```

然后在 **Settings → Plugins → Add plugin** 输入本仓库的绝对路径，重启 DSH Desktop。  
在 `package.json` 中使用 `link:` 依赖时，修改插件代码后需要重启 DSH 才能加载新的 client bundle。

### 运行要求

- DSH **0.2.2+**；当前版本验证到 **DSH 0.4.0-rc.1**；
- 看板脚本使用 Python 3 标准库（`python3`，也可以用环境变量 `PYTHON` 指定）；
- 看板只绑定本机回环地址，不需要公网访问。

## 使用

### 给用户

```text
/task-pulse                       # skill 入口，由模型判断新建或继续任务
/tp server status                 # 查看 hub 与当前任务
/tp task new "实现 CSV 导出" 给 wordcount 增加 --csv 参数
/tp task update 补充测试要求
/tp task auto 说明当前请求          # 有进行中的任务则继续，否则新建
/tp task list
/tp task rename "新名称"
/tp project new "LOT v7"
/tp project use "LOT v7"
/tp project list
/tp settings
/tp language zh-CN
/tp language en
/tp timezone Asia/Shanghai
/tp help
```

`/tp` 是 Host 侧原生命令，不经过模型；`/task-pulse` 是给模型使用的 skill 入口。

### 给 Agent / 脚本

skill 正文会注入 `BOARD` 与 `ASSETS` 的绝对路径。直接使用时：

```bash
BOARD="python3 /path/to/dsh-task-pulse/assets/task-pulse/scripts/board.py"

$BOARD ensure
$BOARD auto --title "实现 CSV 导出"
$BOARD status
$BOARD start s1 --agent lead
$BOARD report s1 --percent 60 --agent lead --current "补 CSV 测试"
$BOARD done s1 --agent lead --evidence tests/test_csv.py --note "测试通过"
$BOARD exec s2 --agent bg-1 --heartbeat 30 -- pytest -q
$BOARD revise --plan-file plan.v2.json --reason "需求变更"
$BOARD close --by lead
```

- 长任务/后台任务用 `exec` 自动写 start、心跳和最终状态；
- 每一步同一时间只有一个 owner；无依赖的步骤可以并行；
- 失败、阻塞、跳过分别用 `fail` / `block` / `skip`，不会伪装成完成；
- 计划结构变更只能通过 `revise`，不要手改 `plan.json`。

## 数据与安全

```text
<root>/sessions/<sessionId>/
├── current_project.json
└── projects/<projectId>/
    ├── project.json
    ├── current_task.json
    └── tasks/<taskId>/
        ├── plan.json
        ├── events/<agent>.jsonl
        ├── state.json
        └── BOARD.md
```

默认 root：`<cwd>/.dsh/progress`。  
共享 hub：`http://127.0.0.1:8770/`。

- 看板默认只绑定 `127.0.0.1`，不要随意加 `--allow-remote`；
- 看板没有身份认证，数据可能包含任务描述与证据路径，不要暴露到公网；
- 多个逻辑项目可注册到同一个 hub；
- 旧 `live-progress` 数据会迁移到 `projects/default/tasks/`，`sessions/<sid>/tasks/` 结构保持兼容。

## 兼容性与更新

- **DSH 0.4.0-rc.1**：已验证插件加载、skill、卡片与看板相关接口；
- **DSH 0.3.0-rc.4**：客户端菜单组件优先使用 `@deepseek-ai/dsh-client-ui-primitives/client`（同时兼容旧的包根入口）；
- `engines.dsh` 当前范围：`>=0.2.2-rc.1 <0.5.0`；
- TaskPulse 只通过 DSH 的插件接口注册 skill、命令和 client 卡片，**不修改 DSH 本体代码**；
- 升级 DSH 主要版本后，先在 **Settings → Plugins** 确认插件启用且无 `incompatible-version` 提示。

## 开发与测试

```bash
python3 -m unittest discover -s tests -v
node tests/smoke-test.cjs
npm pack --dry-run
```

项目结构：

```text
lib/index.js        Host 插件：skill provider + /tp 命令
lib/client.js       Client 卡片与更多工具菜单
assets/task-pulse/  skill 正文、board.py、board.html 模板
docs/               设计与验证记录
tests/              43 个 board 测试 + client smoke test
```

## License

[MIT](LICENSE)
