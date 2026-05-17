import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma's SQLite engine must not be bundled — keep it external so server
  // actions and route handlers share the same working connection.
  serverExternalPackages: ["@prisma/client", "@prisma/engines"],
};

export default nextConfig;
