// src/controllers/userController.js
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 密码强度验证
function validatePasswordStrength(password) {
  if (password.length < 8) {
    return { valid: false, message: '密码长度至少8位。' }
  }
  
  let strength = 0
  if (/[a-z]/.test(password)) strength++
  if (/[A-Z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^A-Za-z0-9]/.test(password)) strength++
  
  if (strength < 2) {
    return { valid: false, message: '密码强度过弱，请使用字母、数字和特殊字符的组合。' }
  }
  
  return { valid: true }
}

// 用户注册逻辑
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // 1. 基础验证
    if (!username || !email || !password) {
      return res.status(400).json({ message: '用户名、邮箱和密码不能为空。' })
    }
        
    // 用户名验证
    if (username.length < 4 || username.length > 20) {
      return res.status(400).json({ message: '用户名长度应在 4-20 位之间。' })
    }
        
    // 邮箱格式验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: '邮箱格式不正确。' })
    }
        
    // 密码强度验证
    const passwordCheck = validatePasswordStrength(password)
    if (!passwordCheck.valid) {
      return res.status(400).json({ message: passwordCheck.message })
    }

    // 2. 检查用户名或邮箱是否已存在
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existingUsers.length > 0) {
      return res.status(409).json({ message: '用户名或邮箱已被注册。' });
    }

    // 3. 密码加盐哈希处理
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 4. 将新用户存入数据库
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );

    // 5. 查询新创建的用户信息
    const [newUsers] = await pool.query('SELECT id, username, email FROM users WHERE id = ?', [result.insertId]);
    const newUser = newUsers[0];
    
    // 6. 生成 JWT token
    const payload = { user: { id: newUser.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ 
      message: '用户注册成功！', 
      userId: result.insertId,
      token,
      user: newUser
    });

  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({ message: '服务器内部错误' });
  }
};

// 用户登录逻辑
exports.login = async (req, res) => {
  try {
    console.log('登录请求:', req.body)
    const { identifier, email, username, password } = req.body;

    // 1. 基础验证：必须提供密码，以及用户名/邮箱/identifier 其一
    if (!password || (!identifier && !email && !username)) {
      return res.status(400).json({ message: '请提供用户名或邮箱，以及密码。' });
    }

    const loginId = identifier || email || username;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    // 2. 在数据库中查找用户（支持用户名或邮箱）
    let querySql = ''
    let params = []
    if (emailRegex.test(loginId)) {
      querySql = 'SELECT * FROM users WHERE email = ?'
      params = [loginId]
    } else {
      querySql = 'SELECT * FROM users WHERE username = ?'
      params = [loginId]
    }
    console.log('查询SQL:', querySql, '参数:', params)
    const [users] = await pool.query(querySql, params)
    const user = users[0]
    console.log('查询到用户:', user ? '是' : '否')

    if (!user) {
      return res.status(401).json({ message: '认证失败：用户不存在。' })
    }

    // 3. 验证哈希密码
    console.log('开始验证密码...')
    const isMatch = await bcrypt.compare(password, user.password_hash)
    console.log('密码匹配:', isMatch)
    if (!isMatch) {
      return res.status(401).json({ message: '认证失败：密码错误。' })
    }

    // 4. 生成 JWT
    const payload = { user: { id: user.id } }
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' })

    console.log('登录成功')
    res.json({
      message: '登录成功！',
      token,
      user: { id: user.id, username: user.username, email: user.email },
    })
  } catch (error) {
    console.error('登录失败:', error)
    console.error('错误堆栈:', error.stack)
    res.status(500).json({ message: '服务器内部错误' })
  }
}

// 新增：获取当前用户信息
exports.getProfile = async (req, res) => {
  try {
    const userId = req.userId
    const [rows] = await pool.query('SELECT id, username, email FROM users WHERE id = ?', [userId])
    const user = rows[0]
    if (!user) {
      return res.status(404).json({ message: '用户不存在。' })
    }
    res.json({ user })
  } catch (error) {
    console.error('获取用户信息失败:', error)
    res.status(500).json({ message: '服务器内部错误' })
  }
}

// 新增：更新当前用户信息（用户名/邮箱/密码）
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.userId
    const { username, email, password } = req.body

    // 校验 email 格式（如传入）
    if (email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: '邮箱格式不正确。' })
      }
    }

    // 校验密码长度（如传入）
    let passwordHash
    if (password !== undefined) {
      if (password.length < 6) {
        return res.status(400).json({ message: '密码长度不能低于6位。' })
      }
      const salt = await bcrypt.genSalt(10)
      passwordHash = await bcrypt.hash(password, salt)
    }

    // 唯一性检查（排除自己）
    if (username !== undefined) {
      const [uRows] = await pool.query('SELECT id FROM users WHERE username = ? AND id != ?', [username, userId])
      if (uRows.length > 0) {
        return res.status(409).json({ message: '用户名已被占用。' })
      }
    }
    if (email !== undefined) {
      const [eRows] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId])
      if (eRows.length > 0) {
        return res.status(409).json({ message: '邮箱已被占用。' })
      }
    }

    // 动态构造更新语句
    const fields = []
    const values = []
    if (username !== undefined) { fields.push('username = ?'); values.push(username) }
    if (email !== undefined) { fields.push('email = ?'); values.push(email) }
    if (passwordHash !== undefined) { fields.push('password_hash = ?'); values.push(passwordHash) }

    if (fields.length === 0) {
      return res.status(400).json({ message: '未提供需要更新的字段。' })
    }

    values.push(userId)
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`
    await pool.query(sql, values)

    const [rows] = await pool.query('SELECT id, username, email FROM users WHERE id = ?', [userId])
    const user = rows[0]

    res.json({ message: '用户信息更新成功！', user })
  } catch (error) {
    console.error('更新用户信息失败:', error)
    res.status(500).json({ message: '服务器内部错误' })
  }
}