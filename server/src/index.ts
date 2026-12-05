import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const config = loadEnv();
const app = createApp(config);

app.listen(config.PORT, () => {
  console.log(`[CrisisSense API] listening on http://localhost:${config.PORT}`);
});
