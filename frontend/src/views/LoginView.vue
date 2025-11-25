<template>
  <div class="auth-page">
    <!-- 登录表单区 -->
    <section class="form-area">
      <div class="card">
        <h1 class="title">欢迎回来</h1>
        <p class="subtitle">请登录你的账号，继续管理图片</p>

        <el-form 
          :model="form" 
          :rules="rules" 
          ref="loginForm" 
          label-position="top" 
          @submit.prevent
        >
          <el-form-item label="用户名 / 邮箱" prop="identifier">
            <el-input 
              v-model="form.identifier" 
              :disabled="loading" 
              :placeholder="'请输入用户名或邮箱'" 
              :prefix-icon="User" 
              @blur="onIdentifierBlur"
            >
              <template #suffix>
                <el-icon v-if="identifierStatus==='success'" color="#00B42A"><CircleCheck /></el-icon>
                <el-icon v-else-if="identifierStatus==='error'" color="#F53F3F"><Close /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input 
              :type="showPassword ? 'text' : 'password'" 
              v-model="form.password" 
              :disabled="loading" 
              placeholder="请输入密码" 
              :prefix-icon="Lock"
            >
              <template #suffix>
                <el-icon class="toggle" @click="showPassword=!showPassword">
                  <component :is="showPassword ? Hide : View" />
                </el-icon>
              </template>
            </el-input>
          </el-form-item>

          <div class="assist">
            <el-checkbox v-model="form.remember" :disabled="loading">记住我</el-checkbox>
            <a href="javascript:void(0)" class="link" @click="onForgot">忘记密码？</a>
          </div>

          <el-button 
            class="submit" 
            type="primary" 
            :loading="loading" 
            :disabled="!canSubmit || loading" 
            @click="onSubmit"
          >
            登录
          </el-button>

          <div class="switch">
            还没有账号？<a class="link" @click.prevent="router.push('/register')">立即注册</a>
          </div>

          <!-- 🔒 已删除：其他登录方式（.other 区块） -->
        </el-form>

        <div class="consent">
          登录即表示你同意 <a href="javascript:void(0)" class="link" @click="router.push('/agreement')">用户协议</a> 和 <a href="javascript:void(0)" class="link" @click="router.push('/privacy')">隐私政策</a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/authStore'
import { User, Lock, View, Hide, CircleCheck, Close } from '@element-plus/icons-vue'

const router = useRouter()
const auth = useAuthStore()
const loginForm = ref(null)

const form = reactive({
  identifier: '',
  password: '',
  remember: true,
})

const identifierStatus = ref('')
const showPassword = ref(false)
const loading = ref(false)

const rules = reactive({
  identifier: [
    { required: true, message: '请输入用户名或邮箱', trigger: ['blur', 'change'] },
    {
      validator: (_, val, cb) => {
        const isEmail = /.+@.+\..+/.test(val)
        const isUser = /^[\w\u4e00-\u9fa5-]{2,}$/.test(val)
        if (!val) return cb(new Error('请输入用户名或邮箱'))
        if (!isEmail && !isUser) return cb(new Error('请输入正确的用户名或邮箱'))
        cb()
      },
      trigger: ['blur', 'change'],
    },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: ['blur', 'change'] },
    { min: 6, message: '密码长度不能少于6位', trigger: ['blur', 'change'] },
  ],
})

const canSubmit = computed(() => {
  return !!form.identifier && form.password?.length >= 6
})

onMounted(() => {
  const remembered = localStorage.getItem('remember_identifier')
  if (remembered) form.identifier = remembered
})

const onIdentifierBlur = () => {
  if (!form.identifier) {
    identifierStatus.value = ''
    return
  }
  const isEmail = /.+@.+\..+/.test(form.identifier)
  const isUser = /^[\w\u4e00-\u9fa5-]{2,}$/.test(form.identifier)
  identifierStatus.value = (isEmail || isUser) ? 'success' : 'error'
}

const onForgot = () => {
  ElMessage.info('密码重置功能待接入')
}

const onSubmit = async () => {
  if (loading.value) return
  if (!loginForm.value) return
  const valid = await new Promise((resolve) => loginForm.value.validate((v) => resolve(v)))
  if (!valid) {
    ElMessage.error('请检查输入项')
    return
  }

  try {
    loading.value = true
    const res = await api.post('/users/login', {
      identifier: form.identifier,
      password: form.password,
    })
    auth.setAuth(res.data.token, res.data.user)
    if (form.remember) {
      localStorage.setItem('remember_identifier', form.identifier)
    } else {
      localStorage.removeItem('remember_identifier')
    }
    ElMessage.success('登录成功！')
    router.push('/')
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || '登录失败，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* ===== 登录页面布局 ===== */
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

.assist {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
}

.link {
  color: #165DFF;
  cursor: pointer;
  text-decoration: none;
  font-size: 14px;
}

.link:hover {
  text-decoration: underline;
}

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
}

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

.consent .link {
  font-size: 12px;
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
</style>