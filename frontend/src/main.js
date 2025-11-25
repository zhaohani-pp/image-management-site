import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
// 导入Element Plus
import ElementPlus from 'element-plus'
// 导入Element Plus样式
import 'element-plus/dist/index.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
// 使用Element Plus
app.use(ElementPlus)

app.mount('#app')