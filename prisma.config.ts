import { defineConfig } from "prisma/config";
import * as dotenv from "dotenv";
import path from "path";

// Load .env for Prisma CLI commands (migrate, generate, studio, seed)
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is not set. Create a .env file with DATABASE_URL=your-connection-string"
  );
}

export default defineConfig({
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: databaseUrl,
  },
});
