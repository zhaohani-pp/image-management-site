// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken')

module.exports = function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization']
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: '未提供有效的认证信息。' })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // 在登录时的 payload 为 { user: { id } }
    req.userId = decoded?.user?.id
    if (!req.userId) {
      return res.status(401).json({ message: 'Token 无效。' })
    }

    next()
  } catch (error) {
    console.error('认证失败:', error)
    return res.status(401).json({ message: '认证失败或Token已过期。' })
  }
}