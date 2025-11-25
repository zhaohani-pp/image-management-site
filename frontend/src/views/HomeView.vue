<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import ImageUploader from '@/components/ImageUploader.vue'
import api from '@/utils/api'

const authStore = useAuthStore()
const router = useRouter()

// 根据登录状态显示不同内容
const isLoggedIn = computed(() => !!authStore.user)

// 已登录用户的数据
const time = ref('latest')
const type = ref('all')
const tag = ref('')
const hotTags = ['旅行', '风景', '人像', '宠物', '建筑']
const userImages = ref([])
const loading = ref(false)

// 获取用户图片
const loadUserImages = async () => {
  if (!authStore.token) return
  try {
    loading.value = true
    const res = await api.get('/images/list', {
      params: { page: 1, limit: 20 }
    })
    userImages.value = res.data.images || []
  } catch (error) {
    console.error('加载图片失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取图片URL
const getImageUrl = (path) => {
  return `http://localhost:3001/uploads/${path}`
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-CN')
}

onMounted(() => {
  if (isLoggedIn.value) {
    loadUserImages()
  }
})
</script>

<template>
  <div class="home">
    <!-- 未登录状态：网站介绍 -->
    <div v-if="!isLoggedIn" class="hero-container">
      <div class="hero-content">
        <div class="hero-logo">
          <img src="/logo.png" alt="PawPic" class="logo-img" />
          <h1>PawPic</h1>
        </div>
        <h2>轻松管理你的每一张图片</h2>
        <p class="hero-desc">专业的图片管理平台，支持批量上传、自动分类、智能标签、EXIF元数据提取等功能，让你的图片井井有条。</p>
        <div class="hero-actions">
          <el-button type="primary" size="large" @click="router.push('/login')">
            立即登录
          </el-button>
          <el-button size="large" @click="router.push('/register')">
            免费注册
          </el-button>
        </div>
        <div class="hero-features">
          <div class="feature-item">
            <div class="feature-icon">📂</div>
            <div class="feature-text">批量管理</div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">🔍</div>
            <div class="feature-text">智能搜索</div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">🏷️</div>
            <div class="feature-text">标签系统</div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">📊</div>
            <div class="feature-text">EXIF分析</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 已登录状态：图片展示 -->
    <div v-else class="content">
      <!-- 顶部操作栏 -->
      <section class="top-actions">
        <h1>欢迎回来，{{ authStore.user?.username }}</h1>
        <div class="action-buttons">
          <el-button type="primary" @click="router.push('/gallery')">
            查看我的图片库
          </el-button>
        </div>
      </section>

      <!-- 上传组件 -->
      <section class="upload-section">
        <ImageUploader @upload-success="loadUserImages" />
      </section>

      <!-- 顶部筛选栏 -->
      <section class="filters">
        <div class="filters-left">
          <el-select v-model="time" placeholder="时间" size="small" style="width: 160px">
            <el-option label="最新" value="latest" />
            <el-option label="最热" value="hot" />
            <el-option label="按年份" value="year" />
          </el-select>

          <el-select v-model="type" placeholder="图片类型" size="small" style="width: 160px">
            <el-option label="全部" value="all" />
            <el-option label="照片" value="photo" />
            <el-option label="插画" value="illustration" />
          </el-select>

          <el-select v-model="tag" placeholder="热门标签" size="small" style="width: 180px">
            <el-option v-for="t in hotTags" :key="t" :label="t" :value="t" />
          </el-select>
        </div>
      </section>

      <!-- 图片展示区（瀑布流） -->
      <section v-if="userImages.length > 0" class="gallery masonry">
        <div v-for="img in userImages" :key="img.id" class="card" @click="router.push('/gallery')">
          <div class="thumb-wrapper">
            <img :src="getImageUrl(img.path)" :alt="img.original_name" class="thumb-img" />
          </div>
          <div class="meta">
            <span v-if="img.date_taken">拍摄时间：{{ formatDate(img.date_taken) }}</span>
            <span v-else>上传时间：{{ formatDate(img.created_at) }}</span>
            <span v-if="img.width && img.height">{{ img.width }} × {{ img.height }}</span>
          </div>
          <div class="actions">
            <el-button text size="small">查看详情</el-button>
            <el-button text size="small" v-if="img.camera_model">{{ img.camera_model }}</el-button>
          </div>
        </div>
      </section>

      <!-- 空状态 -->
      <section v-else-if="!loading" class="empty-state">
        <p>还没有上传任何图片，快去上传吧！</p>
      </section>

      <!-- AI 智能分类推荐（示例占位） -->
      <section class="ai-recommend">
        <h2>AI 智能分类推荐</h2>
        <div class="ai-grid">
          <div class="ai-card" v-for="cat in ['风景','人像','宠物','建筑']" :key="cat">
            <div class="cover"></div>
            <div class="info">
              <span class="name">{{ cat }}</span>
              <span class="count">共 {{ (Math.random()*50+5|0) }} 张</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.home { min-height: calc(100vh - 60px); }

/* 未登录状态样式 */
.hero-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 60px);
  background: transparent;
  padding: 60px 40px;
}

.hero-content {
  max-width: 1000px;
  text-align: center;
}

.hero-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
  gap: 16px;
}

.logo-img {
  width: 72px;
  height: 72px;
  object-fit: contain;
  filter: drop-shadow(0 0 20px rgba(217, 70, 239, 0.8));
}

.hero-logo h1 {
  font-size: 56px;
  font-weight: 800;
  background: linear-gradient(135deg, #f0abfc 0%, #e879f9 50%, #d946ef 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
  letter-spacing: 1px;
  text-shadow: 0 0 40px rgba(217, 70, 239, 0.6);
}

.hero-content h2 {
  font-size: 40px;
  color: #e2e8f0;
  margin-bottom: 24px;
  font-weight: 700;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.hero-desc {
  font-size: 20px;
  color: #cbd5e1;
  line-height: 1.8;
  margin-bottom: 48px;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.hero-actions {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-bottom: 80px;
}

.hero-actions :deep(.el-button) {
  padding: 16px 48px;
  font-size: 18px;
  border-radius: 12px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.hero-actions :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  box-shadow: 0 8px 24px rgba(232, 121, 249, 0.6);
}

.hero-actions :deep(.el-button--primary:hover) {
  transform: translateY(-3px);
  box-shadow: 0 12px 32px rgba(232, 121, 249, 0.8);
}

.hero-actions :deep(.el-button--default) {
  background: rgba(76, 29, 149, 0.6);
  border: 2px solid rgba(217, 70, 239, 0.4);
  color: #f0abfc;
  backdrop-filter: blur(8px);
}

.hero-actions :deep(.el-button--default:hover) {
  background: rgba(217, 70, 239, 0.2);
  border-color: #d946ef;
  color: #e879f9;
  transform: translateY(-3px);
}

.hero-features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 32px;
  max-width: 900px;
  margin: 0 auto;
}

.feature-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px;
  background: rgba(76, 29, 149, 0.4);
  border: 1px solid rgba(217, 70, 239, 0.2);
  border-radius: 16px;
  transition: all 0.3s ease;
  backdrop-filter: blur(8px);
}

.feature-item:hover {
  transform: translateY(-8px);
  background: rgba(76, 29, 149, 0.6);
  border-color: rgba(217, 70, 239, 0.5);
  box-shadow: 0 12px 32px rgba(217, 70, 239, 0.3);
}

.feature-icon {
  font-size: 42px;
  filter: drop-shadow(0 0 12px rgba(217, 70, 239, 0.6));
}

.feature-text {
  font-size: 17px;
  color: #e2e8f0;
  font-weight: 500;
}

/* 已登录状态样式 */
.content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 32px 24px;
}

.top-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
  flex-wrap: wrap;
  gap: 24px;
}

.top-actions h1 {
  font-size: 36px;
  font-weight: 800;
  background: linear-gradient(135deg, #f0abfc 0%, #e879f9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
  text-shadow: 0 0 30px rgba(217, 70, 239, 0.5);
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.action-buttons :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  border-radius: 10px;
  padding: 12px 32px;
  font-weight: 600;
  box-shadow: 0 4px 16px rgba(232, 121, 249, 0.5);
  transition: all 0.3s ease;
}

.action-buttons :deep(.el-button--primary:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(232, 121, 249, 0.7);
}

.upload-section {
  margin-bottom: 48px;
  padding: 32px;
  background: rgba(76, 29, 149, 0.4);
  border: 1px solid rgba(217, 70, 239, 0.2);
  border-radius: 20px;
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.filters {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 24px;
  padding: 16px 20px;
  background: #FFFFFF;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
}

.filters-left { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }

.gallery.masonry {
  column-count: 5;
  column-gap: 20px;
}

.card {
  break-inside: avoid;
  border: 1px solid rgba(217, 70, 239, 0.2);
  border-radius: 16px;
  background: rgba(76, 29, 149, 0.4);
  overflow: hidden;
  margin-bottom: 20px;
  backdrop-filter: blur(8px);
  transition: all 0.3s ease;
  cursor: pointer;
}

.card:hover { 
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(217, 70, 239, 0.4);
  border-color: rgba(217, 70, 239, 0.5);
}

.thumb-wrapper {
  width: 100%;
  overflow: hidden;
  background: rgba(30, 27, 75, 0.6);
}

.thumb-img {
  width: 100%;
  height: auto;
  display: block;
  object-fit: cover;
}

.thumb { background: linear-gradient(135deg, rgba(76, 29, 149, 0.8), rgba(112, 26, 117, 0.8)); }

.meta { 
  display: flex; 
  justify-content: space-between; 
  padding: 12px 16px; 
  color: #cbd5e1;
  font-size: 13px; 
  flex-wrap: wrap;
  gap: 6px;
}

.actions { 
  display: flex; 
  gap: 12px; 
  padding: 12px 16px;
  flex-wrap: wrap;
}

.actions :deep(.el-button) {
  color: #f0abfc;
}

.actions :deep(.el-button:hover) {
  color: #e879f9;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: #e9d5ff;
  font-size: 16px;
}

.ai-recommend { margin-top: 32px; }

.ai-recommend h2 { font-size: 28px; font-weight: 600; margin-bottom: 16px; }

.ai-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; }

.ai-card { 
  border: 1px solid #e5e7eb; 
  border-radius: 12px; 
  background: #FFFFFF; 
  overflow: hidden; 
  box-shadow: 0 6px 20px rgba(0,0,0,0.06);
  transition: transform 0.2s ease;
}

.ai-card:hover { transform: translateY(-3px); }

.cover { height: 160px; background: linear-gradient(135deg, #eef2ff, #eaf1ff); }

.info { display: flex; justify-content: space-between; padding: 12px 16px; }

.name { font-weight: 600; font-size: 14px; }

.count { color: #6b7280; font-size: 13px; }

/* 响应式 */
@media (max-width: 1600px) {
  .gallery.masonry { column-count: 4; }
  .ai-grid { grid-template-columns: repeat(4, 1fr); }
}

@media (max-width: 1200px) {
  .gallery.masonry { column-count: 3; }
  .ai-grid { grid-template-columns: repeat(3, 1fr); }
}

@media (max-width: 900px) {
  .gallery.masonry { column-count: 2; }
  .ai-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 768px) {
  .hero-logo h1 { font-size: 32px; }
  .hero-content h2 { font-size: 24px; }
  .hero-desc { font-size: 16px; }
  .hero-actions {
    flex-direction: column;
    align-items: center;
  }
  .hero-actions .el-button {
    width: 200px;
  }
  
  .gallery.masonry { column-count: 2; }
  .ai-grid { grid-template-columns: repeat(2, 1fr); }
  
  .filters {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filters-left {
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .gallery.masonry { column-count: 1; }
  .ai-grid { grid-template-columns: 1fr; }
}
</style>
