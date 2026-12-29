# 可验证电力碳排放因子核算体系（Verifiable Carbon）

> **在线交互演示与相关仓库**
> - **交互式研究方案演示网页（GitHub Pages）**：https://hunterchan-sr.github.io/verifiable-carbon/
> - **项目总仓库（本仓库）**：https://github.com/HunterChan-SR/verifiable-carbon
> - **研究方案与汇报文档仓库**：https://github.com/HunterChan-SR/verifiable-carbon-docs（整理中，定稿后公开）
> - **实验代码与基准测试仓库**：https://github.com/HunterChan-SR/verifiable-carbon-experiments（整理中，定稿后公开）

本仓库为硕士学位论文课题**“年度电力二氧化碳排放因子的可验证核算体系”**（西安电子科技大学网络与信息安全学院）的总入口仓库，提供**在线交互式研究方案演示**，并以 Git 子模块形式统一组织研究方案文档与实验代码。全套仓库统一采用 Git **SHA-256** 对象格式（需 Git ≥ 2.30）。

---

## 在线交互式方案演示（[`docs/`](docs/)）

直接访问 **[https://hunterchan-sr.github.io/verifiable-carbon/](https://hunterchan-sr.github.io/verifiable-carbon/)**（或离线双击本地 [`docs/index.html`](docs/index.html)）即可浏览，包含四个联动板块：

1. **01 数据传递与机构交换沙盘**：11 类参与机构、4 阶段 12 步数据流转动画，支持三色信道过滤（公开承诺 / 授权明文 / 零知识证明与回执）及按角色切换可见边界。
2. **02 明文计算 $F_1\text{–}F_6$ 贯通沙盘**：基于 A 厂 1 号机组（11 月实测煤槽）+ 甲/乙/丙三省双向环路 + 分组披露细表的实时联动计算器，并 1 对 1 挂接 21 组零知识约束（M1–M6 / A1–A7 / D1–D5 / S1–S3）。
3. **03 纯 Pedersen 聚合与攻防实演**：在浏览器内基于 254 位 Pallas 标量阶演示多槽单挑战幂次聚合、$+0.01\text{ t}$ 篡改拦截、开闭 Phase 1 对比后挑战线性抵消攻击以及 12 期跨月加法同态。
4. **04 实验与基准（待开发）**：保留 2021 合成年度评测口径与 Halo2/Pasta 实测指标框架，后续接入端到端实验数据。

---

## 仓库组成

| 目录 | 对应仓库 | 当前状态 / 策略 | 内容说明 |
|---|---|---|---|
| `docs/` | 本仓库目录（GitHub Pages） | **已公开** | 零构建纯静态交互式方案演示网页（支持离线打开与在线访问） |
| `verifiable-carbon-docs/` | [`verifiable-carbon-docs`](https://github.com/HunterChan-SR/verifiable-carbon-docs) | 整理中（暂私有，后续公开） | 汇报与学位论文文档库：`slides/`（蓝版主汇报、红版 Diff 速览、架构矢量图与 Pallas + Merlin 复核程序）、`thesis/`（自 `v4` 起重构的硕士学位论文）及 `archive/`，自 `v3.1` 起通过 Releases 发布编译版 PDF |
| `verifiable-carbon-experiments/` | [`verifiable-carbon-experiments`](https://github.com/HunterChan-SR/verifiable-carbon-experiments) | 整理中（暂私有，后续公开） | 官方电力排放因子复现、合成数据生成、零知识证明电路与工具链性能基准 |
| `verifiable-carbon-agents-skill/` | `verifiable-carbon-agents-skill` | **长期私有 / 按需拉取** | 课题私有 AI 协作规范、学术写作体例与科研技能库（`.gitmodules` 设为 `update = none`，普通克隆自动跳过） |

> 根目录下的 `AGENTS.md` 与 `CLAUDE.md` 为指向 `verifiable-carbon-agents-skill/AGENTS.md` 的软链接，仅在已授权并检出该私有子仓的协作环境中生效；普通用户可直接忽略，不影响网页演示与项目运行。

---

## 本地运行与克隆

### 1. 本地打开交互演示网页（无需子仓授权）

```bash
git clone https://github.com/HunterChan-SR/verifiable-carbon.git
cd verifiable-carbon
# 直接双击 docs/index.html，或启动本地静态服务：
python3 -m http.server 8080 --directory docs
```

### 2. 已授权成员拉取完整子仓

```bash
git clone --recurse-submodules https://github.com/HunterChan-SR/verifiable-carbon.git
# 如已获私有 AI 技能仓授权，按需检出：
git submodule update --init --checkout verifiable-carbon-agents-skill
```
