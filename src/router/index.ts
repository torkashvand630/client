import { createWebHistory, createRouter } from 'vue-router';
import routes from './routes';



const router = createRouter({
  history: createWebHistory(),
  routes,
});
router.beforeEach((to, from, next) => {
  console.log("toooo", to);
  console.log(from);
  // if (to.path.startsWith('/dash')){
  //   console.log("ok")
  // }
  // else {
  //   to.path="/dash"+to.path
  //   to.fullPath="/dash"+to.fullPath
  //
  // }
  //return next()
  if (to.meta.auth == 'not important') {
    return next();
  }
  let user =localStorage.getItem('user');
  if (to.meta.auth == 'need' && !user) {
    return next('/dash/login');
  }

  if (to.meta.auth == 'no need' && user) {
    return next('/');
  }

  return next();
});

export default router;
