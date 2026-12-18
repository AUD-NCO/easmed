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
  // Two prototype versions: /v1 (earlier direction) and V2, whose login is at /v2 (and /).
};

export default nextConfig;
