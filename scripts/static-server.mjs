#!/usr/bin/env node
/**
 * Static server for the exported `out/` directory.
 *
 * The production artifact is a Next.js static export, so the probes serve the
 * exact files a host would (`out/`), not the dev server. Port 0 asks the OS for
 * a free port, so a probe run can never collide with a port already in use.
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const ROOT = resolve(process.cwd(), "out");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function resolvePath(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const direct = join(ROOT, clean);
  if (existsSync(direct) && statSync(direct).isFile()) {
    return direct;
  }
  if (existsSync(direct) && statSync(direct).isDirectory()) {
    const index = join(direct, "index.html");
    if (existsSync(index)) {
      return index;
    }
  }
  const withHtml = `${direct}.html`;
  if (existsSync(withHtml)) {
    return withHtml;
  }
  return null;
}

export function startStaticServer() {
  const server = createServer((request, response) => {
    const filePath = resolvePath(request.url ?? "/");
    if (!filePath) {
      const notFound = join(ROOT, "404.html");
      if (existsSync(notFound)) {
        response.writeHead(404, {
          "content-type": TYPES[".html"],
          "cache-control": "no-store",
        });
        createReadStream(notFound).pipe(response);
        return;
      }
      response.writeHead(404, { "content-type": TYPES[".txt"], "cache-control": "no-store" });
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "content-type": TYPES[extname(filePath)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(filePath).pipe(response);
  });

  return new Promise((resolvePort) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolvePort({
        server,
        port,
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { origin, close } = await startStaticServer();
  process.stdout.write(`Serving ${ROOT} at ${origin}\n`);
  process.on("SIGINT", async () => {
    await close();
    process.exit(0);
  });
}
