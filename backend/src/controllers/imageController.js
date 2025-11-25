// src/controllers/imageController.js
const fs = require('fs')
const path = require('path')
const pool = require('../config/db')
const exifParser = require('exif-parser')
const sharp = require('sharp')

let tableEnsured = false

async function ensureImagesTable() {
  if (tableEnsured) return
  const sql = `CREATE TABLE IF NOT EXISTS images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    filename VARCHAR(255) NOT NULL,
    path VARCHAR(255) NOT NULL,
    size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    width INT,
    height INT,
    camera_make VARCHAR(100),
    camera_model VARCHAR(100),
    lens_model VARCHAR(100),
    date_taken DATETIME,
    gps_latitude DECIMAL(10, 8),
    gps_longitude DECIMAL(11, 8),
    gps_altitude DECIMAL(10, 2),
    iso INT,
    aperture VARCHAR(20),
    shutter_speed VARCHAR(50),
    focal_length VARCHAR(20),
    flash VARCHAR(50),
    orientation INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
  try {
    await pool.query(sql)
    tableEnsured = true
    console.log('images 表已存在或创建完成')
  } catch (err) {
    console.error('创建 images 表失败:', err)
  }
}

// 提取EXIF信息
async function extractExifData(filePath) {
  try {
    const buffer = await fs.promises.readFile(filePath)
    const metadata = await sharp(buffer).metadata()
    
    const exifData = {
      width: metadata.width || null,
      height: metadata.height || null,
      orientation: metadata.orientation || null
    }

    // 尝试解析EXIF
    try {
      const parser = exifParser.create(buffer)
      const result = parser.parse()
      const tags = result.tags || {}

      if (tags.Make) exifData.camera_make = tags.Make
      if (tags.Model) exifData.camera_model = tags.Model
      if (tags.LensModel) exifData.lens_model = tags.LensModel
      if (tags.DateTimeOriginal) {
        exifData.date_taken = new Date(tags.DateTimeOriginal * 1000)
      }
      if (tags.ISO) exifData.iso = tags.ISO
      if (tags.FNumber) exifData.aperture = `f/${tags.FNumber}`
      if (tags.ExposureTime) {
        exifData.shutter_speed = tags.ExposureTime < 1 
          ? `1/${Math.round(1/tags.ExposureTime)}`
          : `${tags.ExposureTime}s`
      }
      if (tags.FocalLength) exifData.focal_length = `${tags.FocalLength}mm`
      if (tags.Flash !== undefined) {
        exifData.flash = tags.Flash === 0 ? '未闪光' : '闪光'
      }
      
      // GPS信息
      if (result.tags.GPSLatitude && result.tags.GPSLongitude) {
        exifData.gps_latitude = result.tags.GPSLatitude
        exifData.gps_longitude = result.tags.GPSLongitude
      }
      if (result.tags.GPSAltitude) {
        exifData.gps_altitude = result.tags.GPSAltitude
      }
    } catch (exifErr) {
      console.log('EXIF解析失败（可能无EXIF数据）:', exifErr.message)
    }

    return exifData
  } catch (err) {
    console.error('提取元数据失败:', err)
    return { width: null, height: null, orientation: null }
  }
}

exports.handleUpload = async (req, res) => {
  try {
    await ensureImagesTable()

    const userId = req.userId
    const files = req.files || []

    if (!files.length) {
      return res.status(400).json({ message: '未接收到任何文件。' })
    }

    // 记录入库
    const results = []
    for (const f of files) {
      const relPath = path.join(
        path.relative(path.join(__dirname, '..', '..', 'uploads'), f.destination),
        f.filename
      ).replace(/\\/g, '/')

      try {
        // 提取EXIF信息
        const exifData = await extractExifData(f.path)
        
        const [r] = await pool.query(
          `INSERT INTO images (
            user_id, filename, path, size, mime_type, original_name,
            width, height, camera_make, camera_model, lens_model,
            date_taken, gps_latitude, gps_longitude, gps_altitude,
            iso, aperture, shutter_speed, focal_length, flash, orientation
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId, f.filename, relPath, f.size, f.mimetype, f.originalname,
            exifData.width, exifData.height, exifData.camera_make, exifData.camera_model,
            exifData.lens_model, exifData.date_taken, exifData.gps_latitude,
            exifData.gps_longitude, exifData.gps_altitude, exifData.iso,
            exifData.aperture, exifData.shutter_speed, exifData.focal_length,
            exifData.flash, exifData.orientation
          ]
        )
        
        results.push({
          id: r.insertId,
          filename: f.filename,
          path: relPath,
          size: f.size,
          mime_type: f.mimetype,
          original_name: f.originalname,
          exif: exifData,
          status: 'success'
        })
      } catch (err) {
        console.error('数据库写入失败:', err)
        results.push({
          filename: f.filename,
          original_name: f.originalname,
          error: '数据库写入失败',
          status: 'error'
        })
      }
    }

    return res.status(200).json({ message: '上传完成', files: results })
  } catch (error) {
    console.error('上传处理失败:', error)
    return res.status(500).json({ message: '服务器内部错误' })
  }
}

// 获取用户图片列表
exports.getUserImages = async (req, res) => {
  try {
    const userId = req.userId
    const { page = 1, limit = 20 } = req.query
    const offset = (parseInt(page) - 1) * parseInt(limit)

    const [images] = await pool.query(
      `SELECT * FROM images WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), offset]
    )

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM images WHERE user_id = ?',
      [userId]
    )

    res.json({
      images,
      total: countResult[0].total,
      page: parseInt(page),
      limit: parseInt(limit)
    })
  } catch (error) {
    console.error('获取图片列表失败:', error)
    res.status(500).json({ message: '服务器内部错误' })
  }
}

// 获取单张图片详情（含EXIF）
exports.getImageDetail = async (req, res) => {
  try {
    const userId = req.userId
    const { id } = req.params

    const [images] = await pool.query(
      'SELECT * FROM images WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (!images.length) {
      return res.status(404).json({ message: '图片不存在' })
    }

    res.json({ image: images[0] })
  } catch (error) {
    console.error('获取图片详情失败:', error)
    res.status(500).json({ message: '服务器内部错误' })
  }
}