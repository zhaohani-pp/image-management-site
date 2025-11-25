// src/routes/imageRoutes.js
const express = require('express')
const router = express.Router()
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const verifyToken = require('../middleware/authMiddleware')
const { handleUpload, getUserImages, getImageDetail } = require('../controllers/imageController')

// 允许的图片类型
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/gif']

// 生成日期层级目录 uploads/YYYY/MM/DD
function ensureDateDir() {
  const base = path.join(__dirname, '..', '..', 'uploads')
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const dir = path.join(base, year, month, day)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const dir = ensureDateDir()
      cb(null, dir)
    } catch (err) {
      cb(err)
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const ts = Date.now()
    const rand = Math.floor(Math.random() * 1e6)
    cb(null, `files-${ts}-${rand}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error('仅支持 JPG/PNG/GIF 格式'))
    }
    cb(null, true)
  }
})

// 上传接口：多文件，最多10个
router.post('/upload', verifyToken, (req, res, next) => {
  upload.array('files', 10)(req, res, (err) => {
    if (err) {
      console.error('Multer错误:', err)
      const msg = err.message || '上传失败'
      return res.status(400).json({ message: msg })
    }
    next()
  })
}, handleUpload)

// 获取用户图片列表
router.get('/list', verifyToken, getUserImages)

// 获取单张图片详情（含EXIF）
router.get('/:id', verifyToken, getImageDetail)

module.exports = router