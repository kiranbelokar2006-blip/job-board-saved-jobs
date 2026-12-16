import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);
const SAVED_FILE = new URL("./saved-jobs.json", import.meta.url);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function loadSavedIds(savedFile) {
  try {
    const raw = await readFile(savedFile, "utf8");
    const saved = JSON.parse(raw);
    return Array.isArray(saved) ? saved : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function saveSavedIds(ids, savedFile) {
  await writeFile(savedFile, JSON.stringify(ids, null, 2), "utf8");
}

async function readRequestBody(req) {
  let body = "";
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

export function createApp({ savedFile = SAVED_FILE } = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && url.pathname === "/api/saved") {
        const jobs = await loadJobs();
        const ids = await loadSavedIds(savedFile);
        const savedJobs = ids.map((id) => findJob(jobs, id)).filter(Boolean);
        return sendJson(res, 200, savedJobs);
      }

      if (req.method === "POST" && url.pathname === "/api/saved") {
        let body;

        try {
          body = await readRequestBody(req);
        } catch {
          return sendJson(res, 400, { error: "Invalid JSON body" });
        }

        const jobId = body?.jobId;
        const jobs = await loadJobs();

        if (typeof jobId !== "string" || !findJob(jobs, jobId)) {
          return sendJson(res, 400, { error: "Unknown job id" });
        }

        const ids = await loadSavedIds(savedFile);

        if (!ids.includes(jobId)) {
          ids.push(jobId);
          await saveSavedIds(ids, savedFile);
        }

        return sendJson(res, 200, { message: "Job saved" });
      }

      if (
        req.method === "DELETE" &&
        url.pathname.startsWith("/api/saved/")
      ) {
        const jobId = decodeURIComponent(
          url.pathname.slice("/api/saved/".length)
        );

        const ids = await loadSavedIds(savedFile);
        const updatedIds = ids.filter((id) => id !== jobId);

        await saveSavedIds(updatedIds, savedFile);
        return sendJson(res, 200, { message: "Job removed" });
      }

      if (
        req.method === "GET" &&
        (url.pathname === "/" || url.pathname === "/app.js")
      ) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const content = await readFile(
          new URL(`./public/${file}`, import.meta.url)
        );

        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(content);
      }

      return sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      return sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => {
    console.log(`Job board on http://localhost:${PORT}`);
  });
}