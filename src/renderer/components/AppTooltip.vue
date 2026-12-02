<template>
  <Transition name="tip">
    <div v-if="visible" class="app-tooltip" :style="style">
      <span class="app-tooltip__text">{{ text }}</span>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * 统一的气泡提示（tooltip）。
 * 文字样式严格按设计稿：Source Han Sans / 14px / normal / 13px / normal / #FFFFFF。
 * 用 fixed 定位并接收视口坐标，彻底脱离祖先 overflow 裁切；向下箭头指向锚点。
 */
const props = withDefaults(
  defineProps<{
    visible: boolean
    text: string
    /** 箭头尖端指向的视口坐标 X（通常取锚点中心） */
    x: number
    /** 箭头尖端指向的视口坐标 Y（通常取锚点顶部） */
    y: number
    /** 气泡宽度；0 表示按内容自适应 */
    width?: number
    /** 箭头与锚点之间的间距（箭头高度） */
    gap?: number
  }>(),
  { width: 0, gap: 10 },
)

const style = computed(() => {
  const w = props.width || 0
  return {
    left: `${props.x - w / 2}px`,
    top: `${props.y - 30 - props.gap}px`,
    ...(w ? { width: `${w}px` } : {}),
  }
})
</script>

<style scoped>
.app-tooltip {
  position: fixed;
  box-sizing: border-box;
  width: max-content;
  height: 30px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  background: #3f3f3f;
  border-radius: 5px;
  pointer-events: none;
  z-index: 60;

  /* 向下三角箭头：等宽透明左右边框 + 有色上边框 = 12×10，居中指向锚点 */
  &::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    border-top: 10px solid #3f3f3f;
  }
}

/* 文字样式：严格按设计稿 (Source Han Sans / 14px / normal / 13px / normal / #FFFFFF) */
.app-tooltip__text {
  font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 14px;
  font-weight: normal;
  line-height: 13px;
  letter-spacing: normal;
  color: #ffffff;
  white-space: nowrap;
}

.tip-enter-active,
.tip-leave-active {
  transition: opacity 0.16s ease;
}
.tip-enter-from,
.tip-leave-to {
  opacity: 0;
}
</style>
