Job Board – Saved Jobs Feature

Overview

This project is a simple job board built using Node.js, HTML, CSS and JavaScript.

I added a Saved Jobs feature that allows users to save jobs, view saved jobs and remove them.

Features

- View available jobs.
- Search jobs by title, company or location.
- Save a job.
- View all saved jobs.
- Remove saved jobs.
- Prevent duplicate saved jobs.
- Display a clear error for an invalid job ID.
- Keep saved jobs even after refreshing the page using a JSON file.

How to Run

1. Install Node.js version 20 or newer.
2. Open the project folder in the terminal.
3. Run the server:

npm start

4. Open http://localhost:3000 in your browser.

How to Run Tests

Run:

npm test

The project uses Node.js's built-in test runner. All 8 tests pass successfully.

Design Decision

I store only job IDs in a JSON file instead of storing complete job details. This avoids duplicate job data and keeps the saved list simple.

What I Would Improve Next

I would add user accounts so each user can maintain a separate saved jobs list. I would also improve error handling and the user interface.

Technologies Used

- Node.js
- JavaScript
- HTML
- CSS
- JSON
- Node.js built-in test runner
## AI Assistance

I used ChatGPT for guidance during development, debugging and understanding the implementation. I reviewed and tested the functionality locally.