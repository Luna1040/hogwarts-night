# 霍格沃茨夜话 · 随行世界书

SillyTavern 中文场景扩展。城堡里从寝室、课堂到密室，校外从霍格莫德、对角巷到《霍格沃茨之遗》的苏格兰高地。每处都有自己的用途、进入条件或可以接话的小事。

**[下载角色卡 PNG](https://raw.githubusercontent.com/Luna1040/hogwarts-night/cards/hogwarts.png)** · [同卡 JSON](https://raw.githubusercontent.com/Luna1040/hogwarts-night/main/hogwarts-night-card.json) · [卡片、手册与独立版 ZIP](https://github.com/Luna1040/hogwarts-night/archive/refs/heads/cards.zip)

本分支仅提供下载文件。扩展代码在 [main 分支](https://github.com/Luna1040/hogwarts-night/tree/main)。

## 安装

1. 打开酒馆的「扩展 → 安装扩展」，粘贴下方仓库地址，分支留空，安装后刷新。

   ```text
   https://github.com/Luna1040/hogwarts-night
   ```

2. 在角色管理里导入上面的 PNG 原文件或 JSON，二选一。以前导入的「霍格沃茨夜话·灯火与回廊」1.0 卡也能识别，无需重导。配套卡不用导入世界书，也不用手动导入 catalog.json。
3. 在这张卡的普通聊天里说「我走进三把扫帚，要了一杯热巧克力。」首次成功调用会提示「霍格沃茨夜话」。下一轮说「再来一杯。」可以在完整提示词中搜索「三把扫帚酒吧·现场」和「热巧克力」。

## 和原神一起用

**两个扩展可以同时启用，按当前卡自动选择。** 只想玩霍格沃茨时，单独安装本扩展即可。要同时保留[提瓦特夜话](https://github.com/Luna1040/teyvat-night)，请将它更新到 3.4.0 或更新版本后刷新。提瓦特 3.3.0 曾兼管两张卡。

本扩展检查卡片内部的 `hogwarts_night` 标记，旧版配套卡按随卡资料识别。改卡名不会影响匹配。聊天中提到其他世界的名字不会切换资料库。未匹配的卡、酒馆原生群聊和免扩展独立版均不激活。切换角色或聊天后，未完成的旧请求会丢弃。

## 内容与用法

- 160 处城堡内部地点和 181 处校园场地与校外地点。每处都有互动线索。地点间的关联可能是剧情联系，不能一律当成直达路线。
- 275 组宴席、饮食、糖果、学用品、书刊、魔药及其他物品。想买根魔杖时，试试分别从对角巷和十九世纪的霍格莫德出发。
- 可以直接设定学院、身份、学年和地点。比如「1890 年，我在霍格莫德的街口」或「原著时期，我拿着教授的签字来到图书馆」。不明确的年份可能影响掌柜、教职和地点判断。
- 世界书预算建议从 1,800 词元起试，其他世界书也会占用预算。若另用免扩展独立版，只把内嵌世界书绑定到那张卡，别设为全局。

## 离线手册与免扩展版

[查看全部下载文件](https://github.com/Luna1040/hogwarts-night/tree/cards)。下载 ZIP 并解压后，用浏览器打开 `handbook.html` 可按地点、别称、活动和年代搜索，并查阅参考来源。手册和卡片包含剧情剧透。

不安装扩展时，可另选[免扩展独立版 PNG](https://raw.githubusercontent.com/Luna1040/hogwarts-night/cards/standalone/hogwarts-standalone.png) 或[独立版 JSON](https://raw.githubusercontent.com/Luna1040/hogwarts-night/cards/standalone/hogwarts-standalone.json)。导入时接受其内嵌的 616 条世界书资料。独立版使用酒馆原生关键词匹配，缺少扩展版的多轮地点判断和年代筛选。

## 数据与隐私

扩展匹配到卡片后才读取最近最多 24 条有效消息。后台线程只从本机酒馆加载随附资料，不监听按键或草稿，不另存聊天，不向 GitHub 发送聊天。酒馆生成回复时仍会把提示词交给你配置的模型服务。

非官方中文同人作品。原作人物、名称和相关设定归相应权利人所有。地点和物品参考原著、电影及游戏资料，日常互动含原创演绎。
