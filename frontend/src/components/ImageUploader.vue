<template>
  <div class="uploader-wrapper">
    <div
      class="drop-zone"
      :class="{ 'is-dragover': isDragOver, 'is-uploading': isUploading }"
      @dragover.prevent="onDragOver"
      @dragleave.prevent="onDragLeave"
      @drop.prevent="onDrop"
    >
      <div class="drop-zone-inner">
        <p class="dz-title">拖拽图片到此处，或点击选择</p>
        <el-button type="primary" size="small" @click="openFilePicker" :disabled="isUploading">选择文件</el-button>
        <input
          ref="fileInputRef"
          type="file"
          multiple
          accept="image/*"
          class="hidden-input"
          @change="onFileChoose"
        />
        <p class="dz-tip">支持 JPG/PNG/GIF，单文件 ≤ 5MB，最多 10 张</p>
      </div>
    </div>

    <div v-if="files.length" class="file-list">
      <div v-for="(f, idx) in files" :key="f.uid" class="file-item">
        <img v-if="f.previewUrl" :src="f.previewUrl" class="thumb" alt="preview" />
        <div class="meta">
          <div class="name">{{ f.name }}</div>
          <div class="size">{{ formatSize(f.size) }}</div>
          <div class="status" :class="f.status">{{ statusText(f.status) }}</div>
          <div v-if="f.exif" class="exif-info">
            <div v-if="f.exif.width && f.exif.height" class="exif-item">
              📷 {{ f.exif.width }} × {{ f.exif.height }}
            </div>
            <div v-if="f.exif.camera_model" class="exif-item">
              📸 {{ f.exif.camera_model }}
            </div>
            <div v-if="f.exif.date_taken" class="exif-item">
              📅 {{ formatDate(f.exif.date_taken) }}
            </div>
          </div>
        </div>
        <div class="actions">
          <el-button size="small" type="danger" text @click="removeFile(idx)" :disabled="isUploading">移除</el-button>
        </div>
      </div>
    </div>

    <div class="controls">
      <el-button type="primary" :disabled="!files.length || isUploading" @click="startUpload">开始上传</el-button>
      <el-button :disabled="!files.length || isUploading" @click="clearAll">清空</el-button>
      <div v-if="isUploading" class="progress">
        <el-progress :percentage="progress" :status="progressStatus" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api from '@/utils/api'

const emit = defineEmits(['upload-success'])

const files = ref([]) // { uid, file, name, size, previewUrl, status }
const isDragOver = ref(false)
const isUploading = ref(false)
const progress = ref(0)
const progressStatus = ref(null) // 'success' | 'exception' | null
const fileInputRef = ref(null)

function openFilePicker() {
  fileInputRef.value?.click()
}

function onDragOver() {
  isDragOver.value = true
}
function onDragLeave() {
  isDragOver.value = false
}
async function onDrop(e) {
  isDragOver.value = false
  const dropped = Array.from(e.dataTransfer.files || [])
  appendFiles(dropped)
}
function onFileChoose(e) {
  const picked = Array.from(e.target.files || [])
  appendFiles(picked)
  // reset input to allow re-pick same files
  e.target.value = ''
}

function validateFile(file) {
  const allowed = ['image/jpeg', 'image/png', 'image/gif']
  if (!allowed.includes(file.type)) return '仅支持 JPG/PNG/GIF 格式'
  if (file.size > 5 * 1024 * 1024) return '单文件大小不能超过 5MB'
  return null
}

function appendFiles(list) {
  const current = files.value.length
  const space = Math.max(0, 10 - current)
  const slice = list.slice(0, space)

  for (const f of slice) {
    const error = validateFile(f)
    const uid = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const entry = {
      uid,
      file: f,
      name: f.name,
      size: f.size,
      previewUrl: URL.createObjectURL(f),
      status: error ? 'error' : 'pending',
      error
    }
    files.value.push(entry)
  }
}

function removeFile(idx) {
  const item = files.value[idx]
  if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl)
  files.value.splice(idx, 1)
}

function clearAll() {
  for (const item of files.value) {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
  }
  files.value = []
  progress.value = 0
  progressStatus.value = null
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-CN')
}

function statusText(s) {
  switch (s) {
    case 'pending': return '待上传'
    case 'uploading': return '上传中'
    case 'success': return '成功'
    case 'error': return '错误'
    default: return ''
  }
}

async function startUpload() {
  const valid = files.value.filter(f => f.status !== 'error')
  if (!valid.length) return
  isUploading.value = true
  progress.value = 0
  progressStatus.value = null

  try {
    const form = new FormData()
    for (const item of valid) {
      item.status = 'uploading'
      form.append('files', item.file, item.name)
    }

    const res = await api.post('/images/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total) {
          progress.value = Math.min(100, Math.round((e.loaded / e.total) * 100))
        }
      }
    })

    // 更新文件状态和EXIF信息
    const uploadedFiles = res.data?.files || []
    for (let i = 0; i < valid.length; i++) {
      const uploaded = uploadedFiles[i]
      if (uploaded && uploaded.status === 'success') {
        valid[i].status = 'success'
        valid[i].exif = uploaded.exif || {}
      } else {
        valid[i].status = 'error'
      }
    }
    
    progress.value = 100
    progressStatus.value = 'success'
    emit('upload-success')
  } catch (err) {
    console.error(err)
    for (const item of valid) item.status = 'error'
    progressStatus.value = 'exception'
  } finally {
    isUploading.value = false
  }
}
</script>

<style scoped>
.uploader-wrapper {
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
}
.drop-zone {
  border: 2px dashed rgba(217, 70, 239, 0.4);
  border-radius: 16px;
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(76, 29, 149, 0.3);
  transition: all .3s ease;
  backdrop-filter: blur(8px);
}
.drop-zone.is-dragover {
  border-color: #d946ef;
  background: rgba(217, 70, 239, 0.15);
  box-shadow: 0 0 30px rgba(217, 70, 239, 0.4);
}
.drop-zone.is-uploading {
  opacity: .8;
}
.drop-zone-inner {
  text-align: center;
}
.drop-zone-inner :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(232, 121, 249, 0.5);
}
.drop-zone-inner :deep(.el-button--primary:hover) {
  box-shadow: 0 6px 20px rgba(232, 121, 249, 0.7);
  transform: translateY(-2px);
}
.dz-title {
  font-size: 18px;
  margin-bottom: 16px;
  color: #e2e8f0;
  font-weight: 600;
}
.dz-tip {
  color: #e9d5ff;
  margin-top: 12px;
  font-size: 14px;
}
.hidden-input { display: none; }

.file-list { margin-top: 20px; }
.file-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid rgba(217, 70, 239, 0.2);
  border-radius: 12px;
  margin-bottom: 12px;
  gap: 16px;
  background: rgba(76, 29, 149, 0.4);
  backdrop-filter: blur(8px);
  transition: all 0.3s ease;
}
.file-item:hover {
  border-color: rgba(217, 70, 239, 0.5);
  background: rgba(76, 29, 149, 0.6);
  transform: translateX(4px);
}
.thumb {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid rgba(217, 70, 239, 0.3);
}
.meta { flex: 1; }
.name { 
  font-weight: 600;
  color: #e2e8f0;
  margin-bottom: 4px;
}
.size { 
  color: #e9d5ff;
  font-size: 12px;
  margin-bottom: 4px;
}
.status { font-size: 12px; }
.status.success { color: #c084fc; }
.status.error { color: #f87171; }
.status.uploading { color: #f0abfc; }

.exif-info {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.exif-item {
  font-size: 11px;
  color: #fae8ff;
  background: rgba(217, 70, 239, 0.15);
  padding: 4px 10px;
  border-radius: 6px;
  white-space: nowrap;
  border: 1px solid rgba(217, 70, 239, 0.25);
}

.controls {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.progress { flex: 1; }
.controls :deep(.el-button--primary) {
  background: linear-gradient(135deg, #e879f9 0%, #d946ef 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(232, 121, 249, 0.5);
}
.controls :deep(.el-button--primary:hover) {
  box-shadow: 0 6px 20px rgba(232, 121, 249, 0.7);
}
</style>