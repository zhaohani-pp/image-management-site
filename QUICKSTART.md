# 快速启动指南

## 功能概述

### ✅ 已实现功能

1. **用户系统**

   - 安全的用户注册（密码加密、强度验证）
   - 用户登录（JWT 认证）
   - 用户信息管理
   - 邮箱格式验证
   - 用户名唯一性检查

2. **图片上传**

   - 支持 PC 和移动设备上传
   - 支持拖拽上传
   - 批量上传（最多 10 张）
   - 文件类型验证（JPG/PNG/GIF）
   - 文件大小限制（5MB/张）

3. **智能 EXIF 信息提取**
   - 图片分辨率（宽 × 高）
   - 相机品牌和型号
   - 镜头型号
   - 拍摄时间
   - GPS 坐标（纬度、经度、海拔）
   - ISO 感光度
   - 光圈值
   - 快门速度
   - 焦距
   - 闪光灯状态

## 启动步骤

### 1. 启动后端

```bash
cd backend
node src/index.js
```

后端将运行在：`http://localhost:3001`

### 2. 启动前端

```bash
cd frontend
npm run dev
```

前端将运行在：`http://localhost:5173`

## 测试流程

### 1. 测试用户注册

- 访问：http://localhost:5173/register
- 填写信息：
  - 用户名：4-20 位（字母/数字/中文/下划线）
  - 邮箱：有效邮箱格式
  - 密码：至少 8 位，需包含字母+数字组合
- 密码强度实时显示
- 注册成功后自动登录

### 2. 测试用户登录

- 访问：http://localhost:5173/login
- 支持用户名或邮箱登录
- 可选"记住我"功能
- 登录成功跳转首页

### 3. 测试图片上传

- 登录后在首页
- 拖拽图片到上传区域，或点击选择
- 支持批量上传（最多 10 张）
- 实时显示上传进度
- 上传成功后显示 EXIF 信息

### 4. 查看图片库

- 点击"查看我的图片库"按钮
- 浏览所有已上传图片
- 点击图片查看详细 EXIF 信息

## 数据库结构

### users 表

```sql
- id: 用户ID
- username: 用户名
- email: 邮箱
- password_hash: 加密密码
- created_at: 创建时间
```

### images 表

```sql
- id: 图片ID
- user_id: 用户ID
- filename: 文件名
- path: 存储路径
- size: 文件大小
- mime_type: MIME类型
- original_name: 原始文件名
- width: 图片宽度
- height: 图片高度
- camera_make: 相机品牌
- camera_model: 相机型号
- lens_model: 镜头型号
- date_taken: 拍摄时间
- gps_latitude: GPS纬度
- gps_longitude: GPS经度
- gps_altitude: GPS海拔
- iso: ISO值
- aperture: 光圈
- shutter_speed: 快门速度
- focal_length: 焦距
- flash: 闪光灯
- orientation: 方向
- created_at: 上传时间
```

## API 接口

### 用户接口

- `POST /api/users/register` - 用户注册
- `POST /api/users/login` - 用户登录
- `GET /api/users/profile` - 获取用户信息
- `PUT /api/users/profile` - 更新用户信息

### 图片接口

- `POST /api/images/upload` - 上传图片（需认证）
- `GET /api/images/list` - 获取图片列表（需认证）
- `GET /api/images/:id` - 获取图片详情（需认证）

### 静态文件

- `GET /uploads/{path}` - 访问上传的图片

## 安全特性

1. **密码安全**

   - bcrypt 加密存储
   - 密码强度验证（至少 8 位，需字母+数字）
   - 防止弱密码

2. **认证安全**

   - JWT Token 认证
   - Token 有效期：7 天
   - 路由守卫保护

3. **输入验证**
   - 邮箱格式验证
   - 用户名长度和格式验证
   - 文件类型和大小验证
   - SQL 注入防护（使用参数化查询）

## 技术栈

### 后端

- Node.js + Express
- MySQL2（数据库）
- bcryptjs（密码加密）
- jsonwebtoken（JWT 认证）
- multer（文件上传）
- exif-parser（EXIF 解析）
- sharp（图片处理）

### 前端

- Vue 3 + Vite
- Element Plus（UI 组件）
- Vue Router（路由）
- Pinia（状态管理）
- Axios（HTTP 请求）
