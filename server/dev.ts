import { createServer } from 'vite'
import { createApp, settings } from './app'

const { port, dataDirectory } = settings()
const app = await createApp(dataDirectory)
const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' })
app.use(vite.middlewares)
app.listen(port, '0.0.0.0', () => console.log('KuralVizhi AI development server is listening on port ' + port))
