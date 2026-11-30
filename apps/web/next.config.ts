import type { NextConfig } from "next"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const appDirectory = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  async rewrites() {
    const apiUrl = (process.env.API_PROXY_URL?.trim() || "http://localhost:4000").replace(/\/$/, "")

    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/:path*`,
      },
    ]
  },
  turbopack: {
    root: resolve(appDirectory, "../.."),
  },
  transpilePackages: ["@workspace/ui"],
}

export default nextConfig
