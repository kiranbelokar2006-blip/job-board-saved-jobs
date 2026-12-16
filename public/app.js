const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const savedCount = document.getElementById("saved-count");
const search = document.getElementById("search");
const message = document.getElementById("message");

let messageTimer;

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }

  return data;
}

function showMessage(text, type = "success") {
  clearTimeout(messageTimer);

  message.textContent = text;
  message.className = type;

  messageTimer = setTimeout(() => {
    message.textContent = "";
    message.className = "";
  }, 3000);
}

function createJobCard(job, isSaved = false) {
  const li = document.createElement("li");

  const details = document.createElement("p");
  details.textContent =
    `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;

  const button = document.createElement("button");

  if (isSaved) {
    button.textContent = "Remove";
    button.addEventListener("click", async () => {
      try {
        await request(`/api/saved/${encodeURIComponent(job.id)}`, {
          method: "DELETE"
        });

        showMessage("Job removed successfully!");
        await show(search.value);
      } catch (err) {
        showMessage(err.message, "error");
      }
    });
  } else {
    button.textContent = "Save";

    button.addEventListener("click", async () => {
      try {
        await request("/api/saved", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ jobId: job.id })
        });

        showMessage("Job saved successfully!");
        await show(search.value);
      } catch (err) {
        showMessage(err.message, "error");
      }
    });
  }

  li.append(details, button);
  return li;
}

async function show(query = "") {
  try {
    const jobs = await request(
      `/api/jobs?q=${encodeURIComponent(query)}`
    );

    const savedJobs = await request("/api/saved");
    const savedIds = new Set(savedJobs.map((job) => job.id));

    list.innerHTML = "";

    if (jobs.length === 0) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No jobs found. Try another search.";
      list.append(li);
    } else {
      for (const job of jobs) {
        list.append(createJobCard(job, savedIds.has(job.id)));
      }
    }

    showSavedJobs(savedJobs);
  } catch (err) {
    list.textContent = err.message;
    showMessage(err.message, "error");
  }
}

function showSavedJobs(jobs) {
  savedList.innerHTML = "";

  savedCount.textContent =
    `${jobs.length} ${jobs.length === 1 ? "Saved Job" : "Saved Jobs"}`;

  if (jobs.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No saved jobs yet. Save a job to see it here.";
    savedList.append(li);
    return;
  }

  for (const job of jobs) {
    savedList.append(createJobCard(job, true));
  }
}

search.addEventListener("input", () => {
  show(search.value);
});

show();