<template>
  <div class="app-wrapper">
    <div class="app-container">
    <header class="app-header" :class="{ 'is-home': isHome, 'is-scrolled': isScrolled }">
      <div class="nav-inner">
        <!-- 左侧：Logo -->
        <div class="nav-left" @click="router.push('/')" style="cursor: pointer;">
          <!-- 移除 Emoji 图标，仅保留品牌 Logo 与文字 -->
          <img src="/logo.png" alt="PawPic" class="logo-img" />
          <span class="logo-text">PawPic</span>
        </div>

        <!-- 中间：搜索框 -->
        <div class="nav-center">
          <el-autocomplete
            v-model="search"
            :fetch-suggestions="(q, cb) => cb(suggestions.filter(s => s.includes(q)))"
            placeholder="搜索：关键词 / 标签 / 时间"
            clearable
            @select="handleSearchSelect"
            style="width: 100%"
          />
        </div>

        <!-- 右侧：用户与快捷入口 -->
        <div class="nav-right">
          <template v-if="authStore.token">
            <el-button type="primary" @click="onUploadClick">上传图片</el-button>
            <el-button text @click="router.push('/profile')">个人中心</el-button>
            <el-button text @click="logout">退出登录</el-button>
          </template>
          <template v-else>
            <el-button type="primary" @click="router.push('/login')">登录</el-button>
            <el-button @click="router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </header>

    <!-- 上传弹窗 -->
    <el-dialog v-model="uploadVisible" title="上传图片" width="820px" destroy-on-close>
      <ImageUploader />
    </el-dialog>

    <router-view />

    <!-- 页脚信息 -->
    <footer class="app-footer">
      <div class="footer-inner">
        <span>© 2025 PawPic · 联系方式 · <a class="link" href="javascript:void(0)" @click="router.push('/privacy')">隐私政策</a> · 技术支持</span>
      </div>
    </footer>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/authStore'
import { useRouter, useRoute } from 'vue-router'
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import ImageUploader from '@/components/ImageUploader.vue'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const isHome = computed(() => ['home', 'login', 'register'].includes(route.name))
const isScrolled = ref(false)

const search = ref('')
const suggestions = ref([
  '风景', '人像', '宠物', '旅行', '插画', '摄影', '城市', '黑白', '夜景', '美食'
])

const uploadVisible = ref(false)

const logout = () => {
  authStore.clearAuth()
  ElMessage.success('您已成功退出登录！')
  router.push('/login')
}

const handleSearchSelect = (val) => {
  ElMessage.info(`搜索：${val}`)
}

const onUploadClick = () => {
  if (!authStore.token) {
    ElMessage.warning('请先登录后再上传图片')
    router.push('/login')
    return
  }
  uploadVisible.value = true
}

const onScroll = () => {
  isScrolled.value = window.scrollY > 8
}

onMounted(() => {
  window.addEventListener('scroll', onScroll)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.app-wrapper {
  min-height: 100vh;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.5) 0%, rgba(76, 29, 149, 0.4) 50%, rgba(112, 26, 117, 0.3) 100%),
              url('/home-bg.JPG');
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
  position: relative;
  overflow-x: hidden;
}

.app-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 20px 80px;
  background: transparent;
}

.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  backdrop-filter: blur(12px);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: linear-gradient(to right, rgba(30, 27, 75, 0.85), rgba(76, 29, 149, 0.85));
  border-bottom: 1px solid rgba(217, 70, 239, 0.2);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}
.app-header.is-home {
  background: linear-gradient(to right, rgba(30, 27, 75, 0.7), rgba(76, 29, 149, 0.7));
}
.app-header.is-scrolled {
  background: linear-gradient(to right, rgba(30, 27, 75, 0.95), rgba(76, 29, 149, 0.95));
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(217, 70, 239, 0.15);
}

.nav-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 2fr 1.2fr; /* 左 中 右 */
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.logo-text {
  font-weight: 700;
  font-size: 22px;
  background: linear-gradient(135deg, #f0abfc 0%, #e879f9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 30px rgba(217, 70, 239, 0.5);
  letter-spacing: 0.5px;
}
.logo-img { 
  height: 32px; 
  width: auto; 
  display: inline-block;
  filter: drop-shadow(0 0 8px rgba(217, 70, 239, 0.6));
}

.nav-center { width: 100%; }

.nav-right {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: flex-end;
}
.nav-right :deep(.el-button) {
  border-radius: 8px;
  font-weight: 500;
  transition: all 0.3s ease;
}
.nav-right :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(232, 121, 249, 0.5);
}
.nav-right :deep(.el-button--primary:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(232, 121, 249, 0.7);
}
.nav-right :deep(.el-button.is-text) {
  color: #f0abfc;
}
.nav-right :deep(.el-button.is-text:hover) {
  color: #e879f9;
  background: rgba(217, 70, 239, 0.1);
}

/* 页脚 */
.app-footer {
  margin-top: 60px;
  color: #e9d5ff;
  text-align: center;
  border-top: 1px solid rgba(217, 70, 239, 0.1);
}
.footer-inner { 
  padding: 32px 0;
  font-size: 14px;
}
.footer-inner .link {
  color: #f0abfc;
  text-decoration: none;
  transition: color 0.3s;
}
.footer-inner .link:hover {
  color: #e879f9;
}

/* 响应式 */
@media (max-width: 1024px) {
  .nav-inner { grid-template-columns: 1fr 1.6fr 1fr; }
}
@media (max-width: 768px) {
  .nav-inner { grid-template-columns: 1fr; gap: 10px; }
  .nav-right { justify-content: center; }
  .app-container { padding-top: 90px; }
}
</style>
