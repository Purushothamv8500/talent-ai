import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const authRoutesPlugin = () => ({
  name: 'auth-routes',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const authRoutes = ['/recruiter-login', '/signup', '/verify-email', '/forgot-password', '/reset-password', '/account-security', '/unauthorized', '/accept-invitation'];
      const currentUrl = req.url.split('?')[0];

      const recruiterRoutes = ['/dashboard', '/candidates', '/technical-assessment', '/reports'];

      if (currentUrl === '/' || currentUrl === '/login') {
        req.url = '/company.html';
      } else if (authRoutes.includes(currentUrl)) {
        req.url = '/login.html';
      } else if (currentUrl === '/candidate-login') {
        req.url = '/candidate-login.html';
      } else if (recruiterRoutes.includes(currentUrl) || currentUrl.startsWith('/dashboard/')) {
        req.url = '/recruiter.html';
      } else if (currentUrl.startsWith('/candidate/')) {
        req.url = '/index.html';
      } else if (
        currentUrl === '/careers' ||
        currentUrl.startsWith('/careers/') ||
        currentUrl.startsWith('/apply/') ||
        currentUrl.startsWith('/apply')
      ) {
        req.url = '/company.html';
      } else if (
        currentUrl === '/company' ||
        currentUrl.startsWith('/company/') ||
        currentUrl === '/about' ||
        currentUrl === '/services' ||
        currentUrl === '/contact' ||
        currentUrl.startsWith('/jobs/')
      ) {
        req.url = '/company.html';
      }
      next();
    });
  }
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), authRoutesPlugin()],
  server: {
    open: '/company',
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  build: {
    rollupOptions: {
      input: {
        main: './index.html',
        recruiter: './recruiter.html',
        login: './login.html',
        candidateLogin: './candidate-login.html',
        company: './company.html'
      }
    }
  }
})
