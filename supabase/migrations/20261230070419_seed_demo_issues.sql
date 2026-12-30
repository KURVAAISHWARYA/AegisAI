/*
# Seed 10 demonstration issues for IssueMate

1. Purpose
- Insert 10 labelled synthetic historical issues used for similarity comparison and the dashboard demo.
- All rows are marked is_demo = true so the UI can label them as demonstration data.

2. Tables modified
- `issues`: insert rows only. No schema changes.

3. Security
- No policy changes. Insert runs as the migration owner (service role), unaffected by RLS.

4. Notes
- Idempotent: only inserts if fewer than 10 demo rows exist, so re-running never duplicates.
*/

INSERT INTO issues (
  title, description, expected_behaviour, actual_behaviour, language, technology,
  version, os, error_message, steps_to_reproduce, logs, reporter_name,
  status, priority, priority_reason, category, summary, is_demo, created_at
)
SELECT
  r.title, r.description, r.expected_behaviour, r.actual_behaviour, r.language, r.technology,
  r.version, r.os, r.error_message, r.steps_to_reproduce, r.logs, r.reporter_name,
  r.status, r.priority, r.priority_reason, r.category, r.summary, true, now() - (r.days_ago || ' days')::interval
FROM (VALUES
  (
    'Connection timeout after upgrading pg driver to 1.4.0',
    'After upgrading the postgres client library from 1.3.2 to 1.4.0, all database connections time out after 30 seconds. The app was working fine on the previous version. Rolling back to 1.3.2 fixes it.',
    'Database connections should establish within 5 seconds.',
    'Connection attempt hangs and times out after 30 seconds.',
    'TypeScript', 'node-postgres (pg)', '1.4.0', 'Ubuntu 22.04',
    'Error: Connection terminated due to connection timeout',
    '1. Upgrade pg to 1.4.0. 2. Start the app. 3. Attempt any database query.',
    NULL, 'Devon Reece', 'investigating', 'high',
    'High priority: reproducible on every attempt, blocks all database access, and rollback is only a temporary workaround.',
    'bug', 'Postgres client upgrade to 1.4.0 causes all database connections to time out; downgrading restores service.', 4
  ),
  (
    'Pool exhaustion when many requests hit the API at once',
    'Under load, the API stops responding and logs show the connection pool has no available clients. Happens after roughly 50 concurrent requests.',
    'The pool should queue requests and serve them as clients free up.',
    'Requests hang indefinitely and eventually the process runs out of memory.',
    'TypeScript', 'node-postgres (pg)', '1.4.0', 'Ubuntu 22.04',
    'Error: TimeoutError: Resource acquisition was aborted because the client pool was exhausted',
    '1. Start API server. 2. Send 60 concurrent requests. 3. Observe hang.',
    NULL, 'Priya Nair', 'needs_info', 'medium',
    'Medium priority: severe impact under load but no reproduction details for the load shape yet; need concurrency numbers and pool config.',
    'performance', 'Connection pool exhaustion under ~50 concurrent requests causes API hangs; need pool configuration details.', 9
  ),
  (
    'SSL certificate error when connecting to managed database',
    'Since switching to the managed database offering, connections fail with a self-signed certificate error. The docs say SSL is enforced.',
    'The client should trust the provided CA certificate and connect.',
    'Client rejects the server certificate chain.',
    'Python', 'psycopg2', '2.9.9', 'macOS 14',
    'ssl.SSLCertVerificationError: certificate verify failed: self-signed certificate in certificate chain',
    '1. Point client at managed instance. 2. Connect with sslmode=verify-full. 3. Connection fails.',
    NULL, 'Marcus Webb', 'ready', 'medium',
    'Medium priority: likely documentation or CA bundle configuration gap rather than a code defect; workaround exists (sslmode=require).',
    'configuration', 'Managed database enforces TLS and the client rejects the self-signed chain; likely CA configuration issue.', 2
  ),
  (
    'Memory leak in connection cleanup on long-running processes',
    'After running our worker for several hours, memory usage climbs steadily. Heap snapshots show thousands of retained socket objects.',
    'Closed connections should be garbage collected.',
    'Socket objects accumulate until the process is restarted.',
    'TypeScript', 'node-postgres (pg)', '1.3.2', 'Debian 12',
    NULL,
    '1. Run worker for 6+ hours. 2. Watch RSS memory. 3. Take heap snapshot.',
    NULL, 'Ana Ortiz', 'investigating', 'high',
    'High priority: gradual resource leak in long-running processes; evidence is strong but a minimal reproduction is still missing.',
    'bug', 'Suspected connection cleanup leak: sockets accumulate in long-running workers; heap snapshots support the report.', 6
  ),
  (
    'App crashes on launch after update',
    'I updated the library yesterday and now my application crashes whenever I try to open it. I have restarted my computer.',
    'The application should open normally.',
    'The application closes immediately after launch.',
    NULL, NULL, NULL, NULL,
    NULL,
    NULL,
    NULL, 'Jordan Blake', 'needs_info', 'low',
    'Low priority for now: report is too vague to act on; waiting on version, OS, error output and reproduction steps.',
    'crash', 'Vague crash-on-launch report; no version, OS or error output yet. More information requested from reporter.', 1
  ),
  (
    'Windows: ECONNREFUSED when database host uses IPv6',
    'On Windows, connecting to a hostname that resolves to an IPv6 address fails with connection refused. The same hostname works on Linux.',
    'Connection should succeed over IPv6 as it does on Linux.',
    'Client connects to the IPv4 fallback only, or fails outright.',
    'TypeScript', 'node-postgres (pg)', '1.3.2', 'Windows 11',
    'Error: connect ECONNREFUSED fd12:3456:789a::1:5432',
    '1. Use a database hostname with an AAAA record. 2. Connect on Windows. 3. Observe ECONNREFUSED.',
    NULL, 'Sofia Lindqvist', 'ready', 'medium',
    'Medium priority: platform-specific IPv6 handling issue with a reliable reproduction and a known workaround (pin IPv4).',
    'bug', 'IPv6-only hostnames fail on Windows with ECONNREFUSED; IPv4 fallback behaviour differs from Linux.', 3
  ),
  (
    'Query results truncated for large text columns',
    'When a text column exceeds roughly 1 MB, the returned value is silently truncated. No error is thrown.',
    'Full column value should be returned or an error should be raised.',
    'Value is cut off without warning.',
    'Go', 'lib/pq', '1.10.9', 'Linux (CentOS 9)',
    NULL,
    '1. Insert a 2 MB text value. 2. Select it back. 3. Compare lengths.',
    NULL, 'Tom Aalders', 'new', 'medium',
    'Medium priority: silent data truncation can corrupt downstream processing; reproduction described but not yet confirmed by a maintainer.',
    'data-integrity', 'Large text values over 1 MB are silently truncated in query results for lib/pq.', 8
  ),
  (
    'Typescript types missing for new query builder API',
    'The recently added query builder functions have no TypeScript type definitions, so tsc fails with implicit any.',
    'Types should ship with the package.',
    'tsc reports implicit any on the new builder methods.',
    'TypeScript', 'query-builder', '2.1.0', 'Any',
    'TS7016: Could not find a declaration file for module query-builder',
    '1. Install 2.1.0. 2. Import the new builder. 3. Run tsc.',
    NULL, 'Ravi Shah', 'ready', 'low',
    'Low priority: missing type declarations with a clear workaround; a small typings patch resolves it.',
    'types', 'Query builder 2.1.0 ships without TypeScript declarations for its new methods.', 5
  ),
  (
    'Intermittent hangs when statement cache is enabled',
    'Roughly one in fifty queries hangs forever when the statement cache is on. Disabling the cache makes the problem disappear entirely over a full day of testing.',
    'Queries should complete or fail with an error, never hang.',
    'A small fraction of queries hang with no response.',
    'TypeScript', 'node-postgres (pg)', '1.4.0', 'Ubuntu 22.04',
    NULL,
    '1. Enable statement cache. 2. Run a sustained query load. 3. Some queries never return.',
    NULL, 'Devon Reece', 'investigating', 'high',
    'High priority: intermittent hangs with a clear toggle (statement cache) reproducing the difference; likely related to the 1.4.0 timeout reports.',
    'bug', 'Intermittent query hangs correlated with the statement cache in 1.4.0; disabling it removes the symptom.', 7
  ),
  (
    'Documentation: connection string parameters not documented',
    'The connection string accepts a connect_timeout parameter but this is not mentioned anywhere in the docs. Found it reading the source.',
    'Parameters should be documented.',
    'Parameter is undocumented.',
    'N/A', 'node-postgres (pg)', '1.3.2', 'Any',
    NULL,
    NULL,
    NULL, 'Hannah Cole', 'new', 'low',
    'Low priority: documentation gap, no functional impact.',
    'documentation', 'connect_timeout connection string parameter is undocumented.', 10
  )
) AS r(title, description, expected_behaviour, actual_behaviour, language, technology,
       version, os, error_message, steps_to_reproduce, logs, reporter_name,
       status, priority, priority_reason, category, summary, days_ago)
WHERE (SELECT count(*) FROM issues WHERE is_demo) < 10;
