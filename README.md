# dsh-bible

DeepSeek Harness 的圣经助手插件：侧栏经文面板 + 十一个 `bible_*` 工具 + 两个技能（`bible-conversation`、`sermon-outline`）。

语料是和合本（简体，1919 年译本，公有领域），66 卷 / 1189 章 / 31021 节，随包分发、不联网。

![检索面板](build/screenshot-search.png)

## 有什么

**面板**（Web / 桌面 GUI 的侧栏「圣经」入口）

- **检索**：一个输入框自动判型——`约3:16`、`诗23:1-6`、`创1:1-2:3`、`约3:16,17`、`John 3:16` 按引用查；`妻子`、`知足` 这类整本检索（BM25 + 主题概念词表），带命中高亮与分页。
- **读经卡**：每日读经、上下文（前后 3 节）、整章、上下章、复制。
- **目录 / 主题 / 人物**：66 卷按新旧约分组；30 个主题概念；86 位圣经人物与分布。
- **解经与串珠**：体裁、章内位置、字数与朗读时长、段内重复词；相关经文取 OpenBible 交叉引用（CC-BY，可选数据），双向建索引后覆盖 99.8% 的经节。
- **缺节标记**：和合本有 80 个节号没有单列（69 处两节合并印刷、11 处进了「有古卷加」脚注）。查这些节会说明它去了哪里，整章视图在对应位置画一条浅色标记，而不是让节号跳号。
- 深浅色、主色、字体、纸色、密度可调，窄宽度不横向溢出。

**工具**（给模型用）

`bible_lookup`、`bible_search`、`bible_context`、`bible_daily`、`bible_study`、`bible_crossref`、`bible_echo`、`bible_exegesis`、`bible_person`、`bible_resources`、`bible_corpus_stats`。

**技能**

`bible-conversation`（按圣经视角作答，先查证原文再引用）、`sermon-outline`（把素材包写成讲章或灵修文）。

## 安装

插件随 profile 的 bundle 列表加载。把本仓库的 `dsh-bible/` 目录放进 profile 的 `node_modules`，并在 profile 的 `package.json` 里登记：

```json
{
  "dependencies": { "dsh-bible": "file:/path/to/dsh-bible/dsh-bible" },
  "dsh": { "profile": { "bundles": ["...", "dsh-bible"] } }
}
```

改完源码后同步到 profile（默认 `~/.dsh/profiles/desktop/node_modules/dsh-bible`，可用 `DSH_PROFILE_DIR` 覆盖）：

```console
node build/sync.mjs
```

## 测试

```console
node build/ref-test.mjs           # 引用解析 / 语料层  155
node build/tool-test.mjs          # 工具注册与执行     119
node build/client-render-test.mjs # 面板渲染            30
node build/schema-test.mjs        # 工具返回值 schema   52
```

前三个里的 `tool-test` / `schema-test` 从 profile 里已同步的副本导入，所以先跑 `node build/sync.mjs`。

## 语料来源与许可

- 和合本正文：https://github.com/midvash/bible-data 的 `versions/zh/cuvs`（MIT），正文本身为公有领域。
- 串珠：https://www.openbible.info/labs/cross-references/ （CC-BY，需署名）。
- 人物与资源索引：见 `dsh-bible/README.md`。

代码以 MIT 发布，见 [LICENSE](LICENSE)。

更细的设计说明、已知边界（只有和合本、80 个节号的合并/脚注说明、串珠覆盖 99.8%）见 [dsh-bible/README.md](dsh-bible/README.md)。
