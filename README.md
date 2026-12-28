# 可验证电力碳排放因子核算体系（Verifiable Carbon）

> **相关仓库**
> - **项目总仓库（本仓库）**：https://github.com/HunterChan-SR/verifiable-carbon
> - **研究方案与汇报文档仓库**：https://github.com/HunterChan-SR/verifiable-carbon-docs（[编译版 PDF Releases](https://github.com/HunterChan-SR/verifiable-carbon-docs/releases)）
> - **实验代码与基准测试仓库**：https://github.com/HunterChan-SR/verifiable-carbon-experiments

本仓库为硕士学位论文课题**“年度电力二氧化碳排放因子的可验证核算体系”**（西安电子科技大学网络与信息安全学院）的总入口仓库，以 Git 子模块形式统一组织研究方案文档与实验代码。全套仓库统一采用 Git **SHA-256** 对象格式（需 Git ≥ 2.30）。

---

## 仓库组成

| 目录 | 对应仓库 | 可见性 / 拉取策略 | 内容说明 |
|---|---|---|---|
| `verifiable-carbon-docs/` | [`verifiable-carbon-docs`](https://github.com/HunterChan-SR/verifiable-carbon-docs) | 公开 / 默认拉取 | 研究方案汇报源码（LaTeX / TikZ）、架构矢量图、公式与纯 Pedersen 承诺校验程序（Pallas + Merlin），自 `v3.1` 起通过 Releases 发布编译版 PDF |
| `verifiable-carbon-experiments/` | [`verifiable-carbon-experiments`](https://github.com/HunterChan-SR/verifiable-carbon-experiments) | 公开 / 默认拉取 | 官方电力排放因子复现、合成数据生成、零知识证明电路（Plonky2 / Halo2 / Arkworks / Gnark）与工具链性能基准 |
| `verifiable-carbon-agents-skill/` | `verifiable-carbon-agents-skill` | **私有 / 按需拉取** | 课题私有 AI 协作规范、学术写作体例与科研技能库（`.gitmodules` 设为 `update = none`，普通用户克隆时自动跳过，不报错） |

> 根目录下的 `AGENTS.md` 与 `CLAUDE.md` 为指向 `verifiable-carbon-agents-skill/AGENTS.md` 的软链接，仅在已授权并检出该私有子仓的协作环境中生效；普通用户可直接忽略，不影响代码运行与文档编译。

---

## 快速获取

### 1. 标准克隆（自动拉取文档与实验子仓，跳过私有子仓）

```bash
git clone --recurse-submodules https://github.com/HunterChan-SR/verifiable-carbon.git
cd verifiable-carbon
```

若此前已不带 `--recurse-submodules` 克隆，可补拉公开子仓：

```bash
git submodule update --init --recursive
```

### 2. 已授权成员按需拉取私有 AI 技能仓

获得 `verifiable-carbon-agents-skill` 仓库访问授权后，执行以下命令即可按需检出（检出后根目录 `AGENTS.md` / `CLAUDE.md` 软链接自动生效）：

```bash
git submodule update --init --checkout verifiable-carbon-agents-skill
```

---

## 常用入口

- **阅读最新研究方案 PDF**：前往 [verifiable-carbon-docs Releases](https://github.com/HunterChan-SR/verifiable-carbon-docs/releases) 直接下载，或在 `verifiable-carbon-docs/` 中运行 `latexmk -xelatex report_plan.tex`。
- **运行方案密码学校验（v3.1）**：在 `verifiable-carbon-docs/` 中运行 `python3 report_plan/check/run.py`。
- **运行实验与基准测试**：详见 [`verifiable-carbon-experiments/README.md`](verifiable-carbon-experiments/README.md)。
