// src/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const userRoutes = require('./routes/userRoutes');
const imageRoutes = require('./routes/imageRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors()); // 允许跨域
app.use(express.json()); // 解析 JSON 请求体

// 静态文件服务 - 提供上传的图片访问
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 路由
app.use('/api/users', userRoutes); // 将所有 /api/users 开头的请求都交给 userRoutes 处理
app.use('/api/images', imageRoutes); // 将所有 /api/users 开头的请求都交给 userRoutes 处理

app.listen(PORT, () => {
  console.log(`后端服务已启动，运行在 http://localhost:${PORT}`);
});