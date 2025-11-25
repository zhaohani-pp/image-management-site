<template>
  <div class="gallery-page">
    <div class="header">
      <h1>我的图片</h1>
      <div class="header-actions">
        <el-button type="primary" @click="uploadVisible = true">上传图片</el-button>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <el-icon class="is-loading"><Loading /></el-icon>
      <p>加载中...</p>
    </div>

    <div v-else-if="images.length === 0" class="empty">
      <p>还没有上传任何图片</p>
      <el-button type="primary" @click="$router.push('/')">立即上传</el-button>
    </div>

    <div v-else class="gallery-grid">
      <div v-for="img in images" :key="img.id" class="image-card" @click="openDetail(img)">
        <div class="image-wrapper">
          <img :src="getImageUrl(img.path)" :alt="img.original_name" />
        </div>
        <div class="image-info">
          <div class="name">{{ img.original_name }}</div>
          <div class="meta">
            <span v-if="img.width && img.height">{{ img.width }} × {{ img.height }}</span>
            <span>{{ formatSize(img.size) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > limit" class="pagination">
      <el-pagination
        :current-page="page"
        :page-size="limit"
        :total="total"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </div>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="图片详情" width="800px">
      <div v-if="currentImage" class="detail-content">
        <div class="detail-image">
          <img :src="getImageUrl(currentImage.path)" :alt="currentImage.original_name" />
        </div>
        <div class="detail-info">
          <h3>基本信息</h3>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="文件名">{{ currentImage.original_name }}</el-descriptions-item>
            <el-descriptions-item label="文件大小">{{ formatSize(currentImage.size) }}</el-descriptions-item>
            <el-descriptions-item label="分辨率" v-if="currentImage.width">
              {{ currentImage.width }} × {{ currentImage.height }}
            </el-descriptions-item>
            <el-descriptions-item label="上传时间">
              {{ formatDateTime(currentImage.created_at) }}
            </el-descriptions-item>
          </el-descriptions>

          <h3 v-if="hasExif(currentImage)">EXIF 信息</h3>
          <el-descriptions v-if="hasExif(currentImage)" :column="2" border>
            <el-descriptions-item label="相机品牌" v-if="currentImage.camera_make">
              {{ currentImage.camera_make }}
            </el-descriptions-item>
            <el-descriptions-item label="相机型号" v-if="currentImage.camera_model">
              {{ currentImage.camera_model }}
            </el-descriptions-item>
            <el-descriptions-item label="镜头型号" v-if="currentImage.lens_model">
              {{ currentImage.lens_model }}
            </el-descriptions-item>
            <el-descriptions-item label="拍摄时间" v-if="currentImage.date_taken">
              {{ formatDateTime(currentImage.date_taken) }}
            </el-descriptions-item>
            <el-descriptions-item label="ISO" v-if="currentImage.iso">
              {{ currentImage.iso }}
            </el-descriptions-item>
            <el-descriptions-item label="光圈" v-if="currentImage.aperture">
              {{ currentImage.aperture }}
            </el-descriptions-item>
            <el-descriptions-item label="快门速度" v-if="currentImage.shutter_speed">
              {{ currentImage.shutter_speed }}
            </el-descriptions-item>
            <el-descriptions-item label="焦距" v-if="currentImage.focal_length">
              {{ currentImage.focal_length }}
            </el-descriptions-item>
            <el-descriptions-item label="闪光灯" v-if="currentImage.flash">
              {{ currentImage.flash }}
            </el-descriptions-item>
            <el-descriptions-item label="GPS坐标" v-if="currentImage.gps_latitude" :span="2">
              {{ currentImage.gps_latitude }}, {{ currentImage.gps_longitude }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>
    </el-dialog>
    <!-- 上传对话框 -->
    <el-dialog v-model="uploadVisible" title="上传图片" width="820px" destroy-on-close>
      <ImageUploader @upload-success="handleUploadSuccess" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import api from '@/utils/api'
import ImageUploader from '@/components/ImageUploader.vue'

const uploadVisible = ref(false)

const images = ref([])
const loading = ref(false)
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const detailVisible = ref(false)
const currentImage = ref(null)

onMounted(() => {
  loadImages()
})

async function loadImages() {
  try {
    loading.value = true
    const res = await api.get('/images/list', {
      params: { page: page.value, limit: limit.value }
    })
    images.value = res.data.images || []
    total.value = res.data.total || 0
  } catch (error) {
    ElMessage.error('加载图片失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

function handlePageChange(newPage) {
  page.value = newPage
  loadImages()
}

function getImageUrl(path) {
  return `http://localhost:3001/uploads/${path}`
}

function formatSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleString('zh-CN')
}

function hasExif(img) {
  return img.camera_make || img.camera_model || img.date_taken || img.iso || img.aperture
}

function openDetail(img) {
  currentImage.value = img
  detailVisible.value = true
}

function handleUploadSuccess() {
  uploadVisible.value = false
  loadImages() // 重新加载图片列表
  ElMessage.success('上传成功！')
}
</script>

<style scoped>
.gallery-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 80px 24px 24px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header h1 {
  font-size: 28px;
  font-weight: 700;
  color: #1D2129;
  margin: 0;
}

.header-actions :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(232, 121, 249, 0.5);
}

.header-actions :deep(.el-button--primary:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(232, 121, 249, 0.7);
}

.loading, .empty {
  text-align: center;
  padding: 80px 20px;
  color: var(--el-text-color-secondary);
}

.loading .el-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty p {
  font-size: 16px;
  margin-bottom: 20px;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.image-card {
  border: 1px solid var(--el-border-color);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
}

.image-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
}

.image-wrapper {
  width: 100%;
  height: 240px;
  overflow: hidden;
  background: #f5f7fa;
}

.image-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-info {
  padding: 12px;
}

.name {
  font-weight: 600;
  font-size: 14px;
  color: #1D2129;
  margin-bottom: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.detail-image {
  width: 100%;
  max-height: 400px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
}

.detail-image img {
  max-width: 100%;
  max-height: 400px;
  object-fit: contain;
}

.detail-info h3 {
  margin: 16px 0 12px 0;
  font-size: 16px;
  font-weight: 600;
}

@media (max-width: 768px) {
  .gallery-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
  }
  
  .image-wrapper {
    height: 160px;
  }
}
</style>
