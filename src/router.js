import { createRouter, createWebHashHistory } from 'vue-router'
import ParticipantView from './views/ParticipantView.vue'

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: ParticipantView },
    { path: '/admin', component: () => import('./views/AdminView.vue') },
    { path: '/control', component: () => import('./views/ControlView.vue') },
    { path: '/escenario', component: () => import('./views/StageView.vue') },
  ],
})