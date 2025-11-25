import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import AboutView from '../views/AboutView.vue'
import ProfileView from '../views/ProfileView.vue'
import GalleryView from '../views/GalleryView.vue'
import { useAuthStore } from '@/stores/authStore'
import PrivacyPolicy from '../views/PrivacyPolicy.vue'
import UserAgreement from '../views/UserAgreement.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/about',
      name: 'about',
      component: AboutView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView
    },
    {
      path: '/profile',
      name: 'profile',
      component: ProfileView,
      meta: { requiresAuth: true },
    },
    {
      path: '/gallery',
      name: 'gallery',
      component: GalleryView,
      meta: { requiresAuth: true },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: PrivacyPolicy
    },
    {
      path: '/agreement',
      name: 'agreement',
      component: UserAgreement
    }
  ]
})

// 路由守卫：未登录不可访问需要认证的页面；已登录访问登录/注册跳首页
router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.token) {
    next({ name: 'login' })
  } else if ((to.name === 'login' || to.name === 'register') && auth.token) {
    next({ name: 'home' })
  } else {
    next()
  }
})

// 在首页时给 body 添加全局背景类
router.afterEach((to) => {
  const immersive = ['home', 'login', 'register'].includes(to.name)
  if (typeof document !== 'undefined') {
    document.body.classList.toggle('home-bg', immersive)
  }
})

export default router