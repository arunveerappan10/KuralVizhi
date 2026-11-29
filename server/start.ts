import path from 'node:path'
import { createApp, settings } from './app'

const { port, dataDirectory } = settings()
const app = await createApp(dataDirectory, path.resolve('dist'))
app.listen(port, '0.0.0.0', () => console.log('KuralVizhi AI is listening on port ' + port))
