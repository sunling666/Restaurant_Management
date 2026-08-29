# 包间管理模块测试用例

## 1. 后端测试用例

### 1.1 GET /api/rooms

| 用例ID | 场景 | 请求 | 预期结果 |
| --- | --- | --- | --- |
| BE-ROOM-001 | 鉴权通过，存在包间数据 | GET /api/rooms + valid token | 200 + 包间列表 |
| BE-ROOM-002 | 鉴权通过，无包间数据 | GET /api/rooms + valid token | 200 + [] |
| BE-ROOM-003 | 未携带 token | GET /api/rooms | 401 |

### 1.2 POST /api/rooms

| 用例ID | 场景 | 请求 | 预期结果 |
| --- | --- | --- | --- |
| BE-ROOM-004 | 合法参数创建包间 | POST /api/rooms + valid body | 201 + 创建成功 |
| BE-ROOM-005 | 包间名称重复 | POST /api/rooms + duplicate name | 409 |
| BE-ROOM-006 | 缺少必填字段 | POST /api/rooms + missing fields | 400 |

### 1.3 PUT /api/rooms/:id

| 用例ID | 场景 | 请求 | 预期结果 |
| --- | --- | --- | --- |
| BE-ROOM-007 | 更新包间信息 | PUT /api/rooms/:id + valid body | 200 + 更新成功 |
| BE-ROOM-008 | 更新为重复名称 | PUT /api/rooms/:id + duplicate name | 409 |

### 1.4 DELETE /api/rooms/:id

| 用例ID | 场景 | 请求 | 预期结果 |
| --- | --- | --- | --- |
| BE-ROOM-009 | 删除包间 | DELETE /api/rooms/:id | 200 + 删除成功 |

## 2. 前端测试用例

### 2.1 列表渲染

| 用例ID | 场景 | 预期结果 |
| --- | --- | --- |
| FE-ROOM-001 | 接口返回包间列表 | 页面展示 Room A、Room B |
| FE-ROOM-002 | 接口返回空列表 | 页面无数据项，仍可打开添加弹窗 |

### 2.2 弹窗与表单

| 用例ID | 场景 | 预期结果 |
| --- | --- | --- |
| FE-ROOM-003 | 点击“添加包间” | 弹窗打开，包含名称、类型、容量字段 |
| FE-ROOM-004 | 填写表单并保存 | 调用 POST /api/rooms，参数正确 |

### 2.3 编辑与删除

| 用例ID | 场景 | 预期结果 |
| --- | --- | --- |
| FE-ROOM-005 | 点击编辑按钮 | 进入编辑态，弹窗标题为“编辑包间” |
| FE-ROOM-006 | 点击删除按钮 | 调用 DELETE /api/rooms/:id |

### 2.4 弹窗居中

| 用例ID | 场景 | 预期结果 |
| --- | --- | --- |
| FE-ROOM-007 | 打开弹窗后检查容器 | 容器 className 包含 fixed、inset-0、items-center、justure-center |
