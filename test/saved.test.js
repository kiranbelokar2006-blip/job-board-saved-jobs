import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

async function withApp(run) {
  const folder = await mkdtemp(join(tmpdir(), "job-board-test-"));
  const savedFile = join(folder, "saved-jobs.json");
  const server = createApp({ savedFile });

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((err) => err ? reject(err) : resolve());
    });
    await rm(folder, { recursive: true, force: true });
  }
}

test("saved jobs list is initially empty", async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/saved`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
  });
});

test("POST saves a valid job", async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j1" })
    });

    assert.equal(response.status, 200);

    const savedResponse = await fetch(`${baseUrl}/api/saved`);
    const savedJobs = await savedResponse.json();

    assert.deepEqual(savedJobs.map((job) => job.id), ["j1"]);
  });
});

test("saving the same job twice keeps only one copy", async () => {
  await withApp(async (baseUrl) => {
    const options = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j2" })
    };

    await fetch(`${baseUrl}/api/saved`, options);
    await fetch(`${baseUrl}/api/saved`, options);

    const response = await fetch(`${baseUrl}/api/saved`);
    const savedJobs = await response.json();

    assert.deepEqual(savedJobs.map((job) => job.id), ["j2"]);
  });
});

test("unknown job id returns a clear error", async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "unknown" })
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: "Unknown job id"
    });
  });
});

test("DELETE removes a saved job", async () => {
  await withApp(async (baseUrl) => {
    await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j3" })
    });

    const response = await fetch(`${baseUrl}/api/saved/j3`, {
      method: "DELETE"
    });

    assert.equal(response.status, 200);

    const savedResponse = await fetch(`${baseUrl}/api/saved`);
    assert.deepEqual(await savedResponse.json(), []);
  });
});