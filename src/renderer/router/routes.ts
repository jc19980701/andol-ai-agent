import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/chat',
  },
  {
    path: '/chat',
    name: 'Chat',
    component: () => import('../pages/Chat/index.vue'),
    meta: { title: '对话' },
  },
  {
    path: '/knowledge',
    name: 'Knowledge',
    component: () => import('../pages/Knowledge/index.vue'),
    meta: { title: '资料库' },
  },
  {
    path: '/tasks',
    name: 'Tasks',
    component: () => import('../pages/Tasks/index.vue'),
    meta: { title: '定时任务' },
  },
  {
    path: '/discover',
    name: 'Discover',
    component: () => import('../pages/Discover/index.vue'),
    meta: { title: '发现' },
  },
  {
    path: '/agent',
    name: 'Agent',
    component: () => import('../pages/Agent/index.vue'),
    meta: { title: '智能体' },
  },
  {
    path: '/connector',
    name: 'Connector',
    component: () => import('../pages/Connector/index.vue'),
    meta: { title: '连接器' },
  },
  {
    path: '/skills',
    name: 'Skills',
    component: () => import('../pages/Skills/index.vue'),
    meta: { title: '技能' },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../pages/Settings/index.vue'),
    meta: { title: '设置' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/chat',
  },
]

export default routes
