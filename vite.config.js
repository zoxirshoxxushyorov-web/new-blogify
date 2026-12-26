import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run dev` paytida /api papkasidagi backend ham shu serverda ishlaydi
const localApi = () => ({
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = new URL(req.url, 'http://localhost')
      const match = url.pathname.match(/^\/api\/(posts|auth)(?:\/([\w-]+))?$/)
      if (!match) return next()
      req.query = Object.fromEntries(url.searchParams)
      if (match[2]) req.query.id = match[2]
      try {
        const { default: handler } = await server.ssrLoadModule(`/api/${match[1]}.js`)
        await handler(req, res)
      } catch (e) {
        next(e)
      }
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})
