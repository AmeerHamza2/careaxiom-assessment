# CareAxiom - Async Control Flow Assessment

A Node.js server that fetches and displays `<title>` tags from provided website URLs. The same functionality is implemented using four different asynchronous control flow strategies.

## Setup

```bash
npm install
```

## Running

Each task runs on a separate port:

```bash
node task1-callbacks.js    # Port 3000
node task2-async.js        # Port 3001
node task3-promises.js     # Port 3002
node bonus-rxjs.js         # Port 3003
```

## API

**GET** `/I/want/title/?address=<url>`

Accepts one or more `address` query parameters. Fetches each URL, extracts the `<title>` tag, and returns an HTML page listing the results.

### Examples

```
GET /I/want/title/?address=google.com
GET /I/want/title/?address=http://yahoo.com
GET /I/want/title/?address=google.com&address=www.dawn.com/events/
```

### Sample Response

```html
<html>
<head></head>
<body>
  <h1> Following are the titles of given websites: </h1>
  <ul>
    <li> google.com - "Google" </li>
    <li> www.dawn.com/events/ - "Events - DAWN.COM" </li>
  </ul>
</body>
</html>
```

### Error Handling

- Invalid URLs return `"NO RESPONSE"` instead of a title
- All routes other than `GET /I/want/title` return **404**
- Requests that take longer than 5 seconds are timed out
- HTTP redirects (301/302) are followed automatically

## Implementation Details

### Task 1 — Plain Callbacks (`task1-callbacks.js`)

Uses raw `http`/`https` modules with no flow control abstraction. A manual counter tracks how many requests have completed, and the response is sent once all callbacks have fired. Order is preserved by writing results into a pre-allocated array by index.

### Task 2 — async.js (`task2-async.js`)

Uses `async.map` to run all fetch operations in parallel. The library handles concurrency tracking and result collection internally, calling the final callback with an ordered array of titles once every request is done.

### Task 3 — Promises (`task3-promises.js`)

Each fetch is wrapped in a native `Promise`. `Promise.all` waits for all of them to settle and returns results in the original order. Errors are caught within each promise so a single failure doesn't reject the whole batch.

### Bonus — RxJS Streams (`bonus-rxjs.js`)

Each URL becomes an `Observable` that emits one value (the title) and completes. `forkJoin` subscribes to all observables simultaneously and emits a single array of results once every stream has completed.

## Dependencies

- **async** (^3.2.5) — Task 2 flow control
- **rxjs** (^7.8.1) — Bonus reactive streams

No other external dependencies. Tasks 1 and 3 use only Node.js built-in modules.

## Testing

Start any server and open in browser or use curl:

```bash
# Single address
curl "http://localhost:3000/I/want/title/?address=google.com"

# Multiple addresses
curl "http://localhost:3000/I/want/title/?address=google.com&address=www.dawn.com/events/"

# Invalid address (error handling)
curl "http://localhost:3000/I/want/title/?address=asdasdasd"

# 404 for unknown routes
curl -i "http://localhost:3000/some/other/route"
```
