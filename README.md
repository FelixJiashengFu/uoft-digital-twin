# U of T Digital Twin · 多伦多大学数字孪生

Explore the St. George campus in 3D. Pick a student, meet friends by King’s College Circle and follow a guide to class. The original map, path previews, time controls and building comparisons are still available.

**[Walk together](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1) · [中文联机入口](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1&lang=zh) · [跟向导去化学楼](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1&lang=zh&to=w1466900017)**

[![Two browser sessions walking to Lash Miller with the campus guide](docs/walk-together.jpg)](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1)

## Meet a friend · 一起走

1. Open **Walk together**, pick one of four Blender characters and enter a nickname. Join the public **Plaza**, choose **Create room** for a friend group or select **Walk solo**.
2. In a room, use **Invite** to copy a link. Friends can open it or enter the ten-character code. Open the player count to **Meet** someone where they are, **Follow** them as they move or **Mute** their messages. The guide is visible to a follower too.
3. Press **Enter** for text chat and **G** to wave. Use **WASD** or arrows to move, **Shift** to run and **Q/E** or a drag to turn. On touchscreens, move the thumbstick and drag anywhere on the scenery to look around. Tap open ground for point-and-click walking.
4. Ask a student marked **NPC** for directions, tap a campus building or search by name, address or a supported course code. Press **M** or tap the minimap to plan a walk without leaving your friends. Moving manually pauses the guide. Resume to replan from your new position.

| [房间聊天与挥手](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1&lang=zh) | [选楼与带路](https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1&lang=zh&to=w1466900017) |
| --- | --- |
| ![Two people chatting before a walk](docs/walk-chat.jpg) | ![Selecting a campus building and previewing the outdoor route](docs/walk-map.jpg) |
| 点「创建房间」后用「邀请」复制链接。朋友加入后，点在线人数，选择「去身边」或「跟随」。回车发文字，G 挥手。 | 点小地图或按 M 选楼，也可在搜索框输入「带我去化学楼」、LM 162 或 Robarts。向导带你走到楼外。自己移动可接管方向，继续时会重新规划路线。 |

多人模式支持每个房间最多 24 名玩家。公共广场里的人都能看到你的昵称、角色、游戏位置和文字。好友房间凭链接或房间码加入，分享时请留意接收人。昵称未经认证，请别发送个人敏感信息。向导和标有 NPC 的路人不计入在线人数。单人漫游和地图浏览无需联网。

### Rooms, privacy and routing

Multiplayer is opt-in. Each room has up to 24 live guest connections. Nicknames are unverified. Anyone with a room code or link can join it. Everyone in that room can see new messages, game coordinates, gestures, profile and shared destination. No microphone, camera or device location is needed. The room service stores no chat history. Each browser keeps at most 80 session lines in memory. The invitation code is in the URL fragment. Closing a room removes its active participants as their sockets disconnect.

The room relay uses [WebSockets with Durable Object hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/). Idle connections carry their last game state in socket attachments. The relay validates message shape, room capacity, movement bounds and rate, but is designed for casual exploration with guests. This is not a verified identity service. The game keeps ambient pedestrians local and lights the shared scene as an October afternoon. Exiting restores your map settings.

The guide favours mapped paths and can cross open ground. It checks ground-level building outlines, courtyards, water and tree trunks on a one-metre grid. The endpoint is an outdoor approach. Room numbers help identify a building only. The guide makes no claim about doors, indoor directions, accessibility, legal access or current closures. Shortcuts draw on the [U of T campus code map](https://hcp2010.physics.utoronto.ca/Map_of_Campus.pdf) and existing project aliases. The route is for the virtual campus only.

## Explore the map

**[Open the map](https://felixjiashengfu.github.io/uoft-digital-twin/) · [中文地图](https://felixjiashengfu.github.io/uoft-digital-twin/?lang=zh) · [Download the offline HTML](https://github.com/FelixJiashengFu/uoft-digital-twin/raw/refs/heads/main/dist/index.html)**

[![October afternoon at King’s College Circle, with the simulation panel and Toronto time controls](docs/overview.jpg)](https://felixjiashengfu.github.io/uoft-digital-twin/?at=2026-10-06T20:00:00Z)

**309** campus buildings · **3,578** footprint and building-part records · **1,802** mapped trees · **92** street objects · **7** subway stations

## Try a saved view

| [Robarts Library to Convocation Hall](https://felixjiashengfu.github.io/uoft-digital-twin/?tool=paths&a=w7991747&b=w330718925&at=2026-10-06T20:00:00Z) | [化学实验楼与 Robarts 图书馆对比](https://felixjiashengfu.github.io/uoft-digital-twin/?lang=zh&tool=compare&a=w1466900017&b=w7991747&at=2026-10-06T20:00:00Z) |
| --- | --- |
| ![Path through campus with A and B markers and a north-up plan](docs/paths.jpg) | ![Two simulated occupancy and electric load curves in Chinese](docs/compare.jpg) |
| Choose **Paths**, swap the endpoints, then press **Preview** or drag the distance slider. The moving dot follows the same path in both views. | Choose **Compare** and pick any two campus buildings. Drag either chart to change the time. Export the day's half-hour samples with **Export day as CSV**. |

### 中文快速上手

- [从圣乔治地铁站到 Robarts 图书馆](https://felixjiashengfu.github.io/uoft-digital-twin/?lang=zh&tool=paths&a=station-St.+George&b=w7991747&at=2026-10-06T20:00:00Z) · 点「预览」或拖动距离滑块。手机上点「查看完整步道」可收起面板，点右侧面板图标可重新打开。支持[手机界面预览](docs/mobile.jpg)。
- [查看化学实验楼](https://felixjiashengfu.github.io/uoft-digital-twin/?lang=zh&place=w1466900017&at=2026-10-06T20:00:00Z) · 也可以按 `/` 搜索「化学」「会议厅」或英文名。选中建筑后可从这里出发，或加入双楼对比。
- [秋日黄昏](https://felixjiashengfu.github.io/uoft-digital-twin/?lang=zh&at=2026-10-06T23:10:00Z&panel=hide&show=1110&view=20,0,170,847,0.59,0.55) · 点太阳图标跳转到日出、太阳正午、日落或夜景。点顶部链接图标可复制当前视角、图层、时间和所选地点。
- 离线使用请下载 `dist/index.html` 并用支持 WebGL 的浏览器打开。可以在「一起走」里选「单人漫游」。实时联机请打开在线版。首屏默认英文，语言切换不会写入浏览器存储。
- **数据范围** · 地图采用 2026 年 12 月 7 日的 OpenStreetMap 快照。步道长度不含建筑中心到路径的偏移，门禁、施工和无障碍通行条件未经核验。人流、用电和室内环境来自模拟，不能当作学校实测数据。

## Explore the model

[![Blue hour over the St. George campus with illuminated windows and roads](docs/night.jpg)](https://felixjiashengfu.github.io/uoft-digital-twin/?at=2026-10-06T23:10:00Z&panel=hide&show=1110&view=20,0,170,847,0.59,0.55)

- **Architecture and landscape** · Footprints, detailed building parts, roof forms, materials and heights come from the map where available. Gable slopes follow the building outline and leave mapped courtyards open. Window bays, masonry, roof seams, street lighting and tree canopies are procedural. Foliage changes with the date.
- **Sun and time** · Solar position and shadows follow the chosen date and Toronto local time. The sun button jumps to sunrise, solar noon, sunset or 22:00. Play a day at 5, 30 or 60 simulated minutes per second. **Now** returns to the current Toronto clock.
- **Five layers** · Realistic, Function, Height, People and Energy. Pick a category in Function to isolate it. The layer button switches surrounding buildings, trees, transit and labels on or off.
- **Search and tour** · Look up buildings, addresses, landmarks and named artworks. Select a building for mapped attributes and any available historical notes. **Campus tour** visits 12 stops with previous, next and end controls.
- **Share** · The link icon saves a fixed time, camera, language, layer, toggles, panel and selected places in the URL. From an offline copy it generates a link to the public Pages site. No server stores a session.

| [College Street at University Avenue](https://felixjiashengfu.github.io/uoft-digital-twin/?at=2026-07-15T20:30:00Z&view=428,0,345,95,0.35,0.92&panel=hide) | [Public art in Queen’s Park](https://felixjiashengfu.github.io/uoft-digital-twin/?place=w469550708&view=266.1,5.35,-162.8,43,0.6055,0.26&at=2026-10-06T17:05:00Z) |
| --- | --- |
| ![Crosswalks, bike lanes and streetcar tracks](docs/street.jpg) | ![Mapped equestrian monument with its details panel](docs/statue.jpg) |

Zoom in for lane markings, bike lanes, crosswalks and 505, 506 and 510 streetcar tracks and stops. Road paint uses OSM tags and assumed road widths. Statues, plaques, memorials, ghost bikes and fountains use schematic shapes. The model fills fountains from May 15 through October 14.

## How to read the estimates

**Paths** uses A* on the embedded path layer. Endpoints snap to nearby segments up to 65 m from a building or station centre. The search penalizes longer gaps. The reported distance counts only the connected path. The panel lists both excluded gaps. Walking time assumes 75 m/min, rounded up. The preview runs at an accelerated speed. Step and cycleway segments may be included. Missing paths can cause detours, and access rules, entrances, accessibility and closures are unverified. Use this for exploration only.

**People and Energy** use building type, estimated floor area, a weekday or weekend schedule, term dates and an outdoor temperature profile derived from monthly climate normals. Occupancy, electric load, indoor temperature and CO₂ are simulated. The time indicator refers to the clock. There is no sensor or live transit feed.

**Comparison CSV** records the OSM snapshot, building ID, area, Toronto date, local time, zone and UTC timestamp for each interval. The daily energy estimate sums each half-hour's starting load in kW multiplied by 0.5 hours. A Toronto day has 46, 48 or 50 intervals depending on daylight saving time. Peak figures use these same samples.

## Controls

| Action | Pointer or touch | Keyboard |
| --- | --- | --- |
| Pan | Drag | Arrow keys |
| Rotate and tilt | Right-drag, Ctrl-drag or two-finger twist and vertical motion | Q / E or Shift + arrows |
| Zoom | Wheel, pinch, middle-drag, double-click or Shift + double-click | + / − |
| Search and select | Select a result or building label | / then arrows and Enter |
| Close | Panel close button | Esc |

Wheel zoom eases about the point under the cursor. Use the compass for north up, the cube for an overhead view and the home button for King’s College Circle.

## Build and verify

The standalone viewer needs only a WebGL browser. It includes the renderer, its licence, the map and the animated models. No CDN, account, local server or font download is required to explore solo. Multiplayer requires a connection to the room Worker.

With Node 20+ and npm, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run qa
npm run shots
```

`npm test` checks roof coverage, path connectivity, the simulation, Toronto clock changes, the embedded Blender models, outdoor routes from the meeting point to all 309 campus records and both standalone files. GitHub Pages deploys on pushes to `main` after the map and room checks pass and the committed distribution matches a fresh build.

`npm run qa` uses an installed Chrome in an isolated profile. Set `CHROME` to a browser executable if needed. The first suite measures pointer, wheel, pinch and camera behavior. The second loads the HTML offline and checks the new workflows, CSV downloads, view links and responsive controls. Browser screenshots and the camera report go to `qa/`. To check a deployment, pass its URL to `node tools/qa.mjs` and `node tools/workspace-test.mjs` separately.

The third browser suite walks offline, tests the joystick and the expanded map, interrupts a guide and completes a route. `npm run qa:live` opens two isolated browsers on Pages and checks a temporary friend room over the actual network. `node tools/walk-test.mjs --preview` uses the local HTML with the same live relay.

Deno users can run `deno install --node-modules-dir=auto`, then `deno run -A tools/build.mjs`. Use `deno run -A --unsafe-proto tools/qa.mjs` and `deno run -A --unsafe-proto tools/workspace-test.mjs` for browser checks.

### Blender sources and local multiplayer

Open [Campus-Cast.blend](assets/Campus-Cast.blend) in Blender 5.2 to edit the cast. The armatures are hidden in the studio view. Unhide a character’s rig to edit its poses. The [game GLB](data/students.glb) has five weighted meshes sharing one 17-bone skeleton, plus Idle, Walk, Run and Wave actions. The browser clones the skeleton per player. Regenerate the GLB and portraits from the source script only if you intend to replace the existing assets.

```sh
blender -b --factory-startup --python tools/avatars.py -- qa --render
npm run build
```

The [room service](multiplayer/) has its own Node 24 lockfile. Start it with `cd multiplayer`, `npm ci --ignore-scripts` and `npm run dev`. In another terminal at the repository root, serve `dist/` with `python -m http.server 8080 --bind 127.0.0.1 --directory dist` and open [local multiplayer](http://127.0.0.1:8080/?walk=1). Loopback pages use the local WebSocket on port 8787.

In `multiplayer/`, run `npm run check`, `npm test -- --run` and `npm run build` to verify the Worker. Pages CI never deploys the Worker. For a separate deployment, set the host, name and allowed origin in `src/walk-room.js`, `multiplayer/cloudflare.config.ts` and `multiplayer/src/index.ts` first. Review `npm run deploy -- --dry-run` before deploying under your own Cloudflare credentials.

### Source and data

| Path | Purpose |
| --- | --- |
| `src/index.html` | Main template, scene, camera, time model and bilingual UI |
| `src/scene-detail.js`, `src/monuments.js` | Procedural details, roof geometry and street objects |
| `src/workspace.*`, `src/paths.js`, `src/compare.*` | Map controls, URL state, paths and comparison |
| `src/walk*.js`, `src/walk.css` | Third-person camera, cast, collisions, route guide, live map, chat and rooms |
| `tools/avatars.py`, `assets/Campus-Cast.blend` | Blender modelling, rigs and animation sources |
| `multiplayer/` | Cloudflare room relay and runtime tests |
| `data/campus.json` | Projected and classified OSM snapshot |
| `tools/build.mjs` | Inline source modules, Three.js and data |
| `dist/index.html`, `dist/uoft-twin.html` | Standalone page and embeddable fragment |
| `tools/shots.mjs` | Reproduce the screenshots in `docs/` |

The checked-in data is sufficient for normal builds. To refresh it, run `sh tools/fetch_osm.sh` followed by `python3 -I tools/process.py data/osm data/campus.json`, then rebuild and retest. The download script accepts an `OVERPASS_API` mirror. Recheck the example links, counts and screenshot dates when replacing the dataset.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived dataset and its embedded copies are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/). The [Three.js](https://github.com/mrdoob/three.js) MIT licence is included in each build. This is an unofficial project, unaffiliated with the University of Toronto.
