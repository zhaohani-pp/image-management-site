<template>
  <div class="profile-page">
    <!-- 左侧：用户概要 -->
    <aside class="profile-aside">
      <div class="avatar">
        <img src="/logo.png" alt="avatar" />
      </div>
      <div class="user-meta">
        <div class="name">{{ authStore.user?.username || '未登录' }}</div>
        <div class="email">{{ authStore.user?.email || '' }}</div>
      </div>
      <div class="quick-actions">
        <el-button type="primary" @click="$router.push('/')">返回首页</el-button>
        <el-button text @click="$router.push('/privacy')">隐私政策</el-button>
      </div>
    </aside>

    <!-- 右侧：内容区 -->
    <main class="profile-main">
      <!-- 基本信息 -->
      <el-card class="card">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
          </div>
        </template>
        <el-form :model="form" :rules="rules" ref="profileForm" label-width="100px">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="onSubmit">保存修改</el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 安全设置：修改密码 -->
      <el-card class="card">
        <template #header>
          <div class="card-header">
            <span>安全设置</span>
            <small class="desc">修改密码前需验证当前密码</small>
          </div>
        </template>
        <el-form :model="pwd" :rules="pwdRules" ref="passwordForm" label-width="110px">
          <el-form-item label="当前密码" prop="current">
            <el-input v-model="pwd.current" type="password" placeholder="请输入当前密码" />
          </el-form-item>
          <el-form-item label="新密码" prop="next">
            <el-input v-model="pwd.next" type="password" placeholder="至少6位，建议字母+数字" />
          </el-form-item>
          <el-form-item label="确认新密码" prop="confirm">
            <el-input v-model="pwd.confirm" type="password" placeholder="与新密码一致" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="onChangePassword">更新密码</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </main>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/authStore'
import api from '@/utils/api'

const authStore = useAuthStore()
const profileForm = ref(null)
const passwordForm = ref(null)

const form = reactive({
  username: authStore.user?.username || '',
  email: authStore.user?.email || '',
})

const rules = reactive({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: ['blur', 'change'] },
  ],
})

// 修改密码用的表单与规则
const pwd = reactive({
  current: '',
  next: '',
  confirm: '',
})

const pwdRules = reactive({
  current: [{ required: true, message: '请输入当前密码', trigger: ['blur', 'change'] }],
  next: [
    { required: true, message: '请输入新密码', trigger: ['blur', 'change'] },
    { min: 6, message: '新密码长度不能少于6位', trigger: ['blur', 'change'] },
  ],
  confirm: [{ validator: (_, v, cb) => { v !== pwd.next ? cb(new Error('两次输入的密码不一致')) : cb() }, trigger: ['blur', 'change'] }],
})

onMounted(async () => {
  try {
    const res = await api.get('/users/me')
    if (res.data?.user) {
      form.username = res.data.user.username
      form.email = res.data.user.email
    }
  } catch (error) {
    // 忽略未登录/错误状态
  }
})

const onSubmit = async () => {
  if (!profileForm.value) return
  await profileForm.value.validate(async (valid) => {
    if (!valid) {
      ElMessage.error('请检查输入项！')
      return
    }
    try {
      const payload = { username: form.username, email: form.email }
      const res = await api.put('/users/me', payload)
      if (res.data?.user) {
        authStore.setAuth(authStore.token, res.data.user)
      }
      ElMessage.success(res.data?.message || '资料已更新')
    } catch (error) {
      ElMessage.error(error?.response?.data?.message || '更新失败')
    }
  })
}

// 前端验证当前密码是否正确：调用登录接口校验，再更新密码
const onChangePassword = async () => {
  if (!passwordForm.value) return
  const valid = await new Promise((resolve) => passwordForm.value.validate((v) => resolve(v)))
  if (!valid) {
    ElMessage.error('请填写完整并检查校验')
    return
  }
  try {
    // 用当前邮箱或用户名进行一次登录校验
    const identifier = authStore.user?.email || authStore.user?.username
    const loginRes = await api.post('/users/login', { identifier, password: pwd.current })
    if (!loginRes?.data?.token) {
      throw new Error('当前密码验证失败')
    }
    // 通过验证后，更新密码
    const updateRes = await api.put('/users/me', { password: pwd.next })
    ElMessage.success(updateRes.data?.message || '密码已更新')
    pwd.current = ''
    pwd.next = ''
    pwd.confirm = ''
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || '当前密码不正确或更新失败')
  }
}
</script>

<style scoped>
.profile-page {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 24px;
  max-width: 1000px;
  margin: 80px auto;
  padding: 0 16px 32px;
}

.profile-aside {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.06);
}
.avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 auto 12px;
  border: 1px solid #e5e7eb;
}
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.user-meta { text-align: center; }
.user-meta .name { font-size: 18px; font-weight: 600; }
.user-meta .email { color: #6b7280; font-size: 14px; margin-top: 4px; }
.quick-actions { display: grid; gap: 8px; margin-top: 16px; }

.profile-main { display: grid; gap: 24px; }
.card { border-radius: 12px; }
.card-header { display: flex; align-items: baseline; gap: 8px; }
.card-header .desc { color: #6b7280; font-size: 12px; }
</style>