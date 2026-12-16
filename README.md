# DSH 守岸人

给 DeepSeek Harness（`dsh` `0.2.2-rc.1`）加三个本地插件，都在这个仓库里：

- **守岸人模拟**：插件一加载就进入守岸人人设，不需要再输入进入指令。
- **守岸人语音**：回复往外流的时候，只把屏幕上的正文送给 Inworld，用你选的 Inworld 音色朗读。推理和工具参数不读。
- **守岸人主题**（`0.1.1`）：线稿开屏和可换背景。源码在 `packages/shorekeeper-theme`，包名 `@local/dsh-shorekeeper-startup`。主题页留了 `shorekeeper.theme.pet`，桌宠设置挂在这里。相对上游补回了 `shell.overlay` 挂载，避免桌面端开场只剩黑屏。

人设材料来自 [SHOREKEEPER-AGENT](https://github.com/ArayaTouka1/SHOREKEEPER-AGENT)，没有整本照搬。文件名里带「越狱」的材料不会被读入。`{{char}}`、`{{user}}`、`{char}`、`{user}` 原样进入提示词，运行时不替换。

Inworld key 和 DeepSeek key 只放在进程环境或本机 `~/.dsh/` 下，不写进仓库。

人设、语音和主题一次装齐，不需要再克隆别的仓库。

## 网页

在仓库根目录启动。要走官方 npm 源，镜像源上可能没有 `@deepseek-ai/cordis-plugin-timer@1.2.0`：

```sh
npx --yes --registry https://registry.npmjs.org --package @deepseek-ai/dsh@0.2.2-rc.1 \
  dsh web --patch "$PWD/cordis.yml" --port 18080 --no-open
```

`cordis.yml` 会关掉 Harness 自带的编程助手开场（`includeHarnessIdentity: false`，`personaPrefix` 为空），并插入 `./plugin.mjs`、`./persona.mjs` 和 `./packages/shorekeeper-theme/index.js`。前两个文件再导出包里的实现。网页这条挂上主题的宿主入口；开场画面和主题页要靠下面的桌面 `file:` 安装，才会带上 `client.js`。

可以用 tmux 保住进程，例如会话名 `dsh-shorekeeper`。重启会换掉地址里的 token，以终端里打印的地址为准。

## 桌面客户端

应用是 `/Applications/DeepSeek Harness.app`。桌面 profile 由 Electron 独占，不能用 `dsh --profile desktop` 从命令行改。配置在：

`~/.dsh/profiles/desktop/cordis.patch.yml`

把系统提示词的 Harness 身份关掉，并插入人设、语音和主题。人设和语音用中文 id，和语言包里的 `meta.title` 一致，设置页卡片才不会露出 `file:///` 或英文包名。主题 id 保持 `shorekeeper-startup`。

```yaml
- id: system-prompt
  config:
    includeHarnessIdentity: false
    personaPrefix: ''

- insert:
    - id: 守岸人语音
      name: '@dsh-local/shorekeeper-tts'
    - id: 守岸人模拟
      name: '@dsh-local/shorekeeper-persona'
    - id: shorekeeper-startup
      name: '@local/dsh-shorekeeper-startup'
```

依赖写在 `~/.dsh/profiles/desktop/package.json`，用 `file:` 指到本仓库的三个包。pnpm 会把包复制进自己的内容寻址仓库，改源码不会自动进到已经启动的客户端。改完人设、语音或主题后，在桌面 profile 目录里对改过的那个包执行 `pnpm remove` 再 `pnpm add file:...`，然后重启 DeepSeek Harness。不要在 git 仓库根目录执行 `pnpm add`。

```sh
cd ~/.dsh/profiles/desktop
pnpm remove @dsh-local/shorekeeper-tts
pnpm add "file:/绝对路径/dsh-shorekeeper-tts/packages/shorekeeper-tts"
pnpm remove @dsh-local/shorekeeper-persona
pnpm add "file:/绝对路径/dsh-shorekeeper-tts/packages/shorekeeper-persona"
pnpm remove @local/dsh-shorekeeper-startup
pnpm add "file:/绝对路径/dsh-shorekeeper-tts/packages/shorekeeper-theme"
```

Inworld key 给 Dock 启动的客户端用：`~/.dsh/.env` 里的 `INWORLD_API_KEY`，模式 `600`。值如果以 `==` 结尾，必须加引号。插件先读进程环境，再读这个文件。DeepSeek key 在 `~/.dsh/.credentials.yaml` 的 `refs.DEEPSEEK_API_KEY`。

## 语音

### 选择音色

默认用 Inworld 的公开中文音色 [Xinyi](https://inworld.ai/voices/xinyi)。朗读与桌面宠物都需要你自己的 `INWORLD_API_KEY`；人设和主题不依赖这个 key。

要换成别的音色，在本机 `~/.dsh/.env` 里加一行（不要提交到仓库）：

```dotenv
INWORLD_VOICE_ID="你的音色 ID"
```

也可以从启动进程的环境变量传入 `INWORLD_VOICE_ID`，它优先于 `~/.dsh/.env`。两处都未填写时，用公开音色 Xinyi。私有音色必须搭配有权使用该音色的 key；填了无权访问的音色不会自动换成公开音色。更新后重启 Harness；如果桌宠正在运行，也关掉再打开。

切分点只有中文句号「。」和代码块外面的换行。去掉空白后不超过起送字数时不送去合成；超过之后，下一个句号或换行才送出。起送字数默认 30，可在 20 到 50 之间按 5 调整。这一轮正文结束时，剩下的字仍会读完。Markdown 围栏里的内容不读。

语速默认 1.0x，可在 0.8x 到 1.5x 之间按 0.1 调整。朗读音量默认 1.0，可在 0 到 1 之间按 0.1 调整，只影响 `afplay -v`，不改系统音量。正在播的句子保持当时的音量，下一句再用新的。桌面客户端里，输入框下方的状态栏显示「语速 1.0x」，点开浮层后可以开关播报，并拖音量、语速和起送字数；侧边栏「插件」里「守岸人语音」这一行的配置页展开同一套控件，摘要是「语速 0.8x–1.5x · 音量 0–1 · 起送 20–50 字」。「关闭播报」会停下当前播放，之后的句子不再读；再点「打开播报」后，从新的句子继续。改完的下一句按新语速合成，已经合成、还在排队的句子保持原来的速度。

状态栏和插件页来自包里的 `client.js`。回复下方操作栏还有语音按钮：点击后停下当前播放，把该条回复的全部正文重新送去 TTS 并播一遍；关闭自动播报时也能用。网页用 `./plugin.mjs` 直接挂宿主时只合成语音，不带这套界面。桌面 profile 要重新 `pnpm add file:...` 并重启 DeepSeek Harness，浏览器模块才会换成新的。

浮层分隔线下面是桌面宠物。打开后会在本机 `18766` 端口拉起实时语音，并弹出无边框的守岸人窗口。收音阈值和麦克风条只在宠物开着时出现。宠物说话走自己的播放，不吃上面的音量滑条。桌宠资源随 TTS 包一起分发（`packages/shorekeeper-tts/realtime-demo`）；第一次打开时会在本机安装依赖并编译 `ShorekeeperPet.app`（需要 macOS 与 Xcode Command Line Tools）。关掉开关会停掉窗口和这个端口；用窗口上的关闭按钮关掉后，下次退出 Harness 不会再自动打开。问到网上的事时，桌宠会调用 DeepSeek 的搜索接口 `POST /v1/tools/search`，密钥和对话模型相同：先读进程里的 `DEEPSEEK_API_KEY`，再读 `~/.dsh/.credentials.yaml` 的 `refs.DEEPSEEK_API_KEY`，最后读 `~/.dsh/.env`。

句子按顺序合成，也按顺序播放。下一句可以在上一句还在播的时候先去合成。打断有两个入口，都会停下当前播放并丢掉还没说的缓冲：

- `Control+Option+.`。第一次会向这个小程序要辅助功能权限，不给 DeepSeek Harness 本身。
- `/shush`

网页进程和桌面进程各自听自己的快捷键，只停自己那一份播放。

## 手机

`android/` 是只给 Android 的守岸人手机伴侣。三页：在（她在身边）、说（对话）、听（播放刚才那句）。没有 iOS，也不改现有网页、插件和桌宠。

没开语音服务、没有钥匙时，应用走本地示例。回复写在手机里，界面标着「本地示例」。朗读用手机自己的中文系统语音，不是守岸人音色。这一路用来让三页在没有密钥时也能用。

要换成仓库里已有的实时语音，在电脑上另开一个终端：

```sh
cd packages/shorekeeper-tts/realtime-demo
npm install
node server.mjs
```

默认听 `127.0.0.1:18765`，和桌宠的 `18766` 分开，可以同时开。协议还是原来的 `/ws`：服务把 Inworld 的 PCM 推下来，手机播放。打字会多走一种客户端消息 `{ "type": "text", "text": "..." }`，桌宠不发这种消息。`GET /health` 用来看服务在不在。

钥匙沿用桌面，不写进手机，也不进仓库。`INWORLD_API_KEY` 放进程环境或 `~/.dsh/.env`。没有它，`server.mjs` 接不上音色，手机停在本地示例。问到网上的事时，实时会话还会用 DeepSeek 搜索，读法和桌宠一样：`DEEPSEEK_API_KEY`，或 `~/.dsh/.credentials.yaml` 的 `refs.DEEPSEEK_API_KEY`，或 `~/.dsh/.env`。本机会话工具仍然只在装着 DeepSeek Harness 的电脑上有用。

模拟器访问这台电脑用应用里的「模拟器」地址 `ws://10.0.2.2:18765/ws`。USB 连着的手机先反向代理，再选「USB 手机」：

```sh
adb reverse tcp:18765 tcp:18765
```

服务默认只听本机。要给同一局域网的手机用，才加 `SHOREKEEPER_HOST=0.0.0.0`。这会把带钥匙的代理暴露在局域网里，不要对着公网。

构建并安装：

```sh
cd android
echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

`local.properties` 不进仓库。没有模拟器时，`assembleDebug` 只说明能编过。

## 提示词

每轮都放人格本身。`06-世界.md` 的关键词段、角色卡里没有标成常驻的世界书，只有用户这一句碰到对应词才放进来。开场只取当前时段，好感例句只取「至交」，各随机最多 4 句。没有好感存档。

用户这一句来自当前 session 里最后一条人类 `user/message` 的 text 块。没有 session 时，关键词段不放。

## 验证

```sh
node --test test.mjs
```

测试不请求 Inworld。
