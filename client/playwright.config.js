import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir:'./e2e', fullyParallel:false, workers:1, retries:0, timeout:120000,
  expect:{timeout:15000},
  use:{baseURL:'http://127.0.0.1:5188',browserName:'chromium',trace:'retain-on-failure'},
  webServer:[
    {command:'node tests/e2e-server.cjs',cwd:'../server',url:'http://127.0.0.1:5051/ready',reuseExistingServer:false,timeout:60000},
    {command:'npm run dev -- --host 127.0.0.1 --port 5188 --strictPort',url:'http://127.0.0.1:5188',env:{VITE_API_URL:'http://127.0.0.1:5051'},reuseExistingServer:false}
  ]
})
