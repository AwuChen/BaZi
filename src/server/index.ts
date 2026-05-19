import "dotenv/config";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

const server = serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`FutureYou BaZi → http://localhost:${info.port}`);
  },
);

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `\nPort ${port} is already in use.\n` +
        `  • Stop the other process: lsof -ti :${port} | xargs kill\n` +
        `  • Or use a different port: PORT=3001 npm run dev\n`,
    );
    process.exit(1);
  }
  throw error;
});
