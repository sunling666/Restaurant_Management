# 包间管理模块交付件

## 1. 模块范围

本次交付包含包间管理核心功能与配套测试资产，覆盖创建、查询、编辑、删除及前端居中弹窗交互。

## 2. 交付清单

### 2.1 数据库

| 文件 | 变更说明 |
| --- | --- |
| backend/prisma/schema.prisma | Room 表新增 type 字段，name 唯一约束 |

### 2.2 后端

| 文件 | 变更说明 |
| --- | --- |
| backend/src/routes/rooms.ts | 包间 CRUD 接口，包含名称唯一校验、类型参数处理 |
| backend/src/__tests__/rooms.test.ts | 后端单元测试 9 条 |
| backend/jest.config.cjs | Jest 配置文件 |
| backend/package.json | 补充 test 脚本 |

### 2.3 前端

| 文件 | 变更说明 |
| --- | --- |
| frontend/src/pages/Rooms.tsx | 包间管理页面，包含类型下拉、弹窗居中、移动端卡片 |
| frontend/src/pages/__tests__/Rooms.test.tsx | 前端单元测试 6 条 |
| frontend/jest.config.cjs | Jest 配置文件 |
| frontend/src/test/setup.ts | 测试环境初始化 |
| frontend/package.json | 补充 test 脚本 |

### 2.4 文档

| 文件 | 说明 |
| --- | --- |
| docs/rooms-test-report.md | 测试报告 |
| docs/rooms-test-cases.md | 测试用例 |
| docs/rooms-deliverables.md | 交付件说明 |

## 3. 验收标准

- 包间名称不可重复
- 包间类型支持：小包、中包、大包
- 容量为整数
- 弹窗在页面上下左右正中间
- 后端 9 条单元测试全部通过
- 前端 6 条单元测试全部通过

## 4. 后续建议

- 增加 bookings、customers 模块单测
- 提升后端分支覆盖率
- 增加 E2E 测试覆盖弹窗交互流程
