import type { NextConfig } from 'next'

const previewHost = process.env.CODEX_PREVIEW_HOST || process.env.CRYMTON_PREVIEW_HOST
const config: NextConfig = {
  turbopack: {
    resolveAlias:
      process.env.CRYMTON_LOCAL_DEMO === '1' && !process.env.VERCEL
        ? {}
        : { '@/components/demo-page': './components/disabled.tsx' },
  },
  allowedDevOrigins: ['127.0.0.1', ...(previewHost ? [previewHost] : [])],
}

export default config
