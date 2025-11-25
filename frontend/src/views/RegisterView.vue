<template>
  <div class="auth-page">
    <!-- 注册表单区 -->
    <section class="form-area">
      <div class="card">
        <h1 class="title">创建账号</h1>
        <p class="subtitle">填写以下信息，快速注册</p>

        <el-form 
          :model="form" 
          :rules="rules" 
          ref="registerForm" 
          label-position="top" 
          @submit.prevent
        >
          <el-form-item label="用户名" prop="username">
            <el-input 
              v-model="form.username" 
              :prefix-icon="User" 
              :disabled="loading" 
              placeholder="4-20位，中英文/数字/下划线"
              @blur="onUsernameBlur"
            >
              <template #suffix>
                <el-icon v-if="usernameStatus==='success'" color="#00B42A"><CircleCheck /></el-icon>
                <el-icon v-else-if="usernameStatus==='error'" color="#F53F3F"><Close /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="邮箱" prop="email">
            <el-input 
              v-model="form.email" 
              :prefix-icon="Message" 
              :disabled="loading" 
              placeholder="name@example.com"
              @blur="onEmailBlur"
            >
              <template #suffix>
                <el-icon v-if="emailStatus==='success'" color="#00B42A"><CircleCheck /></el-icon>
                <el-icon v-else-if="emailStatus==='error'" color="#F53F3F"><Close /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="设置密码" prop="password">
            <el-input 
              :type="showPassword ? 'text' : 'password'" 
              v-model="form.password" 
              :prefix-icon="Lock" 
              :disabled="loading" 
              placeholder="至少8位，建议字母+数字+特殊字符"
            >
              <template #suffix>
                <el-icon class="toggle" @click="showPassword=!showPassword">
                  <component :is="showPassword ? Hide : View" />
                </el-icon>
              </template>
            </el-input>
            <!-- ✅ 优化后的密码强度条 -->
            <div class="password-strength">
              <div class="strength-bar">
                <div 
                  class="strength-fill" 
                  :style="{ 
                    width: strengthPercent + '%', 
                    backgroundColor: strengthColor 
                  }" 
                ></div>
              </div>
              <div class="strength-text" :style="{ color: strengthColor }">{{ strengthText }}</div>
            </div>
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input 
              :type="showConfirm ? 'text' : 'password'" 
              v-model="form.confirmPassword" 
              :prefix-icon="Lock" 
              :disabled="loading" 
              placeholder="再次输入密码"
            >
              <template #suffix>
                <el-icon class="toggle" @click="showConfirm=!showConfirm">
                  <component :is="showConfirm ? Hide : View" />
                </el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-button 
            class="submit" 
            type="primary" 
            :loading="loading" 
            :disabled="!canSubmit || loading" 
            @click="onSubmit"
          >
            注册并登录
          </el-button>

          <div class="switch">
            已有账号？<a class="link" @click.prevent="router.push('/login')">立即登录</a>
          </div>

          <div class="consent">
            注册即表示你同意 <a href="javascript:void(0)" class="link" @click="router.push('/agreement')">用户协议</a> 和 <a href="javascript:void(0)" class="link" @click="router.push('/privacy')">隐私政策</a>
          </div>
        </el-form>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/authStore'
import { User, Message, Lock, View, Hide, CircleCheck, Close } from '@element-plus/icons-vue'

const router = useRouter()
const auth = useAuthStore()
const registerForm = ref(null)

const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
})

const loading = ref(false)
const showPassword = ref(false)
const showConfirm = ref(false)

const usernameStatus = ref('')
const emailStatus = ref('')

const rules = reactive({
  username: [
    { required: true, message: '请输入用户名', trigger: ['blur', 'change'] },
    {
      validator: (_, val, cb) => {
        const ok = /^[\w\u4e00-\u9fa5_]{4,20}$/.test(val)
        if (!ok) return cb(new Error('用户名格式错误'))
        cb()
      },
      trigger: ['blur', 'change'],
    },
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: ['blur', 'change'] },
    {
      validator: (_, val, cb) => {
        const ok = /.+@.+\..+/.test(val)
        if (!ok) return cb(new Error('请输入正确的邮箱'))
        cb()
      },
      trigger: ['blur', 'change'],
    },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: ['blur', 'change'] },
    { min: 8, message: '密码长度不能少于8位', trigger: ['blur', 'change'] },
  ],
  confirmPassword: [
    {
      validator: (_, val, cb) => {
        if (val !== form.password) return cb(new Error('两次输入的密码不一致'))
        cb()
      },
      trigger: ['blur', 'change'],
    },
  ],
})

// 密码强度计算
const strengthScore = computed(() => {
  let s = 0
  if (form.password.length >= 8) s += 1
  if (/[A-Z]/.test(form.password)) s += 1
  if (/[a-z]/.test(form.password)) s += 1
  if (/[0-9]/.test(form.password)) s += 1
  if (/[^A-Za-z0-9]/.test(form.password)) s += 1
  return Math.min(s, 5)
})

const strengthPercent = computed(() => (strengthScore.value / 5) * 100)
const strengthColor = computed(() => {
  if (strengthScore.value <= 2) return '#F53F3F'
  if (strengthScore.value === 3) return '#F7BA1E'
  return '#00B42A'
})
const strengthText = computed(() => {
  if (strengthScore.value <= 2) return '弱'
  if (strengthScore.value === 3) return '中'
  return '强'
})

// 提交按钮是否可点击
const canSubmit = computed(() => {
  return (
    /^[\w\u4e00-\u9fa5_]{4,20}$/.test(form.username) &&
    /.+@.+\..+/.test(form.email) &&
    form.password.length >= 8 &&
    form.password === form.confirmPassword
  )
})

// 用户名/邮箱失焦校验
const onUsernameBlur = () => {
  if (!form.username) { 
    usernameStatus.value = '' 
    return 
  }
  usernameStatus.value = /^[\w\u4e00-\u9fa5_]{4,20}$/.test(form.username) ? 'success' : 'error'
}

const onEmailBlur = () => {
  if (!form.email) { 
    emailStatus.value = '' 
    return 
  }
  emailStatus.value = /.+@.+\..+/.test(form.email) ? 'success' : 'error'
}

// 监听输入重置状态
watch(() => form.username, () => { usernameStatus.value = '' })
watch(() => form.email, () => { emailStatus.value = '' })

// 提交注册
const onSubmit = async () => {
  if (loading.value) return
  if (!registerForm.value) return

  const valid = await new Promise((resolve) => {
    registerForm.value.validate((v) => resolve(v))
  })

  if (!valid) {
    ElMessage.error('请检查输入项')
    return
  }

  try {
    loading.value = true
    const res = await api.post('/users/register', {
      username: form.username,
      email: form.email,
      password: form.password,
    })

    ElMessage.success(res.data?.message || '注册成功')
    if (res.data?.token && res.data?.user) {
      auth.setAuth(res.data.token, res.data.user)
      router.push('/')
    } else {
      router.push('/login')
    }
  } catch (err) {
    ElMessage.error(err?.response?.data?.message || '注册失败，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* ===== 注册页面布局 ===== */
.auth-page {
  min-height: 100vh;
  padding: 0;
  margin: 0;
  background: transparent;
}

/* ===== 表单区域 ===== */
.form-area {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  min-height: 100vh;
  padding: 80px 40px;
  overflow-y: auto;
}

.card {
  width: 100%;
  max-width: 600px;
  padding: 60px 56px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  border: 1px solid #E5E6EB;
  border-radius: 16px;
  background: #FFFFFF;
  margin-top: 40px;
}

.title {
  font-size: 32px;
  font-weight: 700;
  color: #1D2129;
  text-align: center;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 16px;
  color: #666666;
  text-align: center;
  margin-bottom: 40px;
  line-height: 1.5;
}

.el-form {
  margin-top: 24px;
}

.el-form-item {
  margin-bottom: 20px;
}

.el-input {
  height: 48px;
}

.el-input :deep(.el-input__wrapper) {
  border-radius: 12px;
  border-color: #E5E6EB;
}

.el-input :deep(.is-focus .el-input__wrapper) {
  box-shadow: 0 0 0 1px #165DFF inset, 0 0 0 1px #165DFF;
  border-color: #165DFF;
}

.toggle {
  cursor: pointer;
  color: #C9CDD4;
  font-size: 16px;
}

.toggle:hover {
  color: #165DFF;
}

/* ✅ 优化后的密码强度样式 */
.password-strength {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.strength-bar {
  flex: 1;
  height: 6px;
  background-color: #F5F7FA;
  border-radius: 3px;
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.25s ease, background-color 0.25s ease;
  min-width: 0;
}

.strength-text {
  font-size: 12px;
  white-space: nowrap;
  min-width: 20px;
  text-align: left;
}

/* 提交按钮 */
.submit {
  width: 100%;
  height: 48px;
  margin-top: 32px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
  background: linear-gradient(135deg, #165DFF 0%, #1D2129 100%);
  border: none;
  transition: all 0.3s ease;
}

.submit:hover:not(:disabled) {
  background: linear-gradient(135deg, #0E42CC 0%, #1D2129 100%);
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(22, 93, 255, 0.3);
}

.submit:disabled {
  background: #C9CDD4;
  cursor: not-allowed;
  border: none;
}

/* 切换 & 协议 */
.switch {
  margin-top: 20px;
  font-size: 14px;
  color: #666666;
  text-align: center;
}

.consent {
  margin-top: 24px;
  text-align: center;
  font-size: 12px;
  color: #999999;
  line-height: 1.5;
}

.consent .link,
.link {
  color: #165DFF;
  cursor: pointer;
  text-decoration: none;
  font-size: 14px;
}

.consent .link:hover,
.link:hover {
  text-decoration: underline;
}

/* ===== 响应式 ===== */
@media (max-width: 992px) {
  .card {
    padding: 50px 40px;
    max-width: 500px;
  }
}

@media (max-width: 768px) {
  .form-area {
    padding: 20px;
  }
  .card {
    max-width: 100%;
    width: 100%;
    margin: 0;
    padding: 40px 24px;
    border-radius: 12px;
  }
}

@media (min-width: 1600px) {
  .brand-inner {
    max-width: 480px;
  }
  .card {
    max-width: 680px;
  }
}
</style>