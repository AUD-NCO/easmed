import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  sassOptions: {
    loadPaths: [path.join(dir, "node_modules")],
    includePaths: [path.join(dir, "node_modules")],
    silenceDeprecations: ["legacy-js-api", "import", "global-builtin"],
    quietDeps: true,
  },
  // Two prototype versions, each fully under its own address: /v1 and /v2 (/ opens /v2).
  // Links shared before V2 moved under /v2 still work.
  async redirects() {
    return ["dashboard", "patients", "alerts", "doctors", "machines", "settings"].map((s) => ({
      source: `/${s}/:path*`,
      destination: `/v2/${s}/:path*`,
      permanent: false,
    }));
  },
};

export default nextConfig;
