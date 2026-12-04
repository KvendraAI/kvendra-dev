---
number: 3
slug: hosted-engine-counters
title: "The hosted engine in production: 10 hours of counters"
result: "9,052 requests in 10 h 39 min of real traffic: 1 server error, a median response time of 71 ms and 139 requests in the busiest minute."
status: works
tools: ["Hosted", "Performance"]
versions: Kvendra hosted engine 0.71.4
datePublished: 2026-12-04
dateModified: 2026-12-04
description: "9,052 requests in 10 h 39 min of real traffic: 1 server error, a median response time of 71 ms and 139 requests in the busiest minute."
---

## Question

How does the hosted Kvendra engine perform with real traffic: how many requests it serves, how they split between reads and writes, how it takes bursts, and how long each one takes?

## Setup

The hosted Kvendra engine, version 0.71.4, in production. Counters on the API for 10 hours and 39 minutes, on 4 December 2026 from 02:55 to 13:34 UTC. Real traffic from real accounts, ours included. We did not run a load test.

## What we did

1. Left the counters of the production API running for the whole window.
2. Read two kinds of time. Times for the API are measured where a request enters our service. Times for each operation are measured inside the engine, so they are shorter.
3. Counted the requests of each minute and each second to find the bursts.

## Result: it works.

### Requests

| | Hosted engine 0.71.4 |
|---|---|
| Requests | 9,052 |
| Server errors (5xx) | 1 |
| Requests rejected by request limits (429) | 0 |
| Response time, median | 71 ms |
| Response time, 95th percentile | 475 ms |

- On each request the engine checks the request limits of the account before it runs the operation. That time is part of the response time of the API.
- The one server error was the first call of a newly created workspace. It is a known bug that we have not fixed yet.

### Reads and writes

Agents called an operation 8,679 times: 8,526 reads (98.2%) and 153 writes (1.8%).

| Operation | Calls | Median | 95th percentile |
|---|---|---|---|
| Read one record | 6,115 | 37 ms | 64 ms |
| List records with filters | 2,028 | 28 ms | 123 ms |
| Search | 79 | 311 ms | too few calls |
| Update a record | 80 | 351 ms | too few calls |
| Create a record | 46 | 605 ms | too few calls |

With fewer than 100 calls we give the median only, and it is an indication, not a result.

### Bursts

- There was traffic in 268 minutes. A minute with traffic had a median of 37 requests.
- The busiest minute had 139 requests. The busiest second had 29.
- 132 minutes had more than 50 requests, and 2 had more than 100.
- In the busiest 10 minutes in a row (470 requests) the response time was the same as in the rest: median 70 ms and 95th percentile 457 ms, against 71 ms and 470 ms.
- In the 10 busiest single minutes (908 requests) the median stayed at 74 ms, but the 95th percentile was 913 ms, against 432 ms in the rest. A short burst after a quiet period pays a slower tail. We think the cause is cold starts. We have not proven it.
- At most 6 copies of the engine ran at the same time.

### Cold starts

The engine starts copies on demand. When a request needs a new copy, it waits for the start-up. In the part that serves agent connections, 31 of 1,035 invocations (3.0%) were cold starts, with a median start-up of 1.3 s.

## Limits

- These numbers do not say the maximum the engine can take. We have not run a load test, and the busiest second had 29 requests. No request reached the request limits, so this lab says nothing about them.
- They do not say how fast writes and search are. There were fewer than 100 calls of each kind.
- They do not say how the engine behaves over weeks. This is one morning of traffic.

## Next

We will measure again when we have more traffic on this version or when the engine version changes, and we will update this lab with the new numbers and their date.
