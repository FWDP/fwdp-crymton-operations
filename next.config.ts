import type { NextConfig } from 'next'

const previewHost = process.env.CRYMTON_PREVIEW_HOST
const config: NextConfig = {
  allowedDevOrigins: ['127.0.0.1', ...(previewHost ? [previewHost] : [])],
}

export default config
