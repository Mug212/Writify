-- PostgreSQL practice, separate from Writify itself (which uses MongoDB).
-- Try each question before reading the query below it.

CREATE TABLE users (
  id    integer PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL UNIQUE
);

-- amount: negative when a credit is spent, positive when it is granted or refunded
CREATE TABLE credit_events (
  id         integer PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users (id),
  kind       text NOT NULL CHECK (kind IN ('grant', 'spend', 'refund')),
  amount     integer NOT NULL,
  created_at timestamptz NOT NULL
);

INSERT INTO users VALUES
  (1, 'Asha',  'asha@example.com'),
  (2, 'Ben',   'ben@example.com'),
  (3, 'Chloe', 'chloe@example.com');

INSERT INTO credit_events VALUES
  (1, 1, 'grant',  10, '2026-01-01 09:00+00'),
  (2, 2, 'grant',  10, '2026-01-01 09:05+00'),
  (3, 3, 'grant',  10, '2026-01-01 09:10+00'),
  (4, 1, 'spend',  -1, '2026-01-02 10:00+00'),
  (5, 1, 'spend',  -1, '2026-01-03 10:00+00'),
  (6, 1, 'refund',  1, '2026-01-03 10:01+00'),
  (7, 2, 'spend',  -1, '2026-01-04 11:00+00');

-- 1. Credits used per user, after refunds, including users who used none.
--    The kind filter is in ON: in WHERE it would remove users with no usage.
SELECT u.name, COALESCE(-SUM(e.amount), 0) AS credits_used
FROM users u
LEFT JOIN credit_events e ON e.user_id = u.id AND e.kind IN ('spend', 'refund')
GROUP BY u.id, u.name
ORDER BY u.name;
-- Asha 1, Ben 1, Chloe 0

-- 2. Users who have never spent a credit.
SELECT u.name
FROM users u
LEFT JOIN credit_events e ON e.user_id = u.id AND e.kind = 'spend'
WHERE e.id IS NULL;
-- Chloe

-- 3. One user's most recent events, with an index that finds them already sorted.
CREATE INDEX credit_events_user_recent ON credit_events (user_id, created_at DESC);

SELECT kind, amount, created_at
FROM credit_events
WHERE user_id = 1
ORDER BY created_at DESC
LIMIT 2;
-- refund, then spend (both 3 January)

-- 4. Spend a credit safely. FOR UPDATE makes a second transaction wait here,
--    so it sees the first one's spend before checking the balance.
BEGIN;
SELECT id FROM users WHERE id = 2 FOR UPDATE;
INSERT INTO credit_events
SELECT 8, 2, 'spend', -1, '2026-01-05 12:00+00'
WHERE (SELECT SUM(amount) FROM credit_events WHERE user_id = 2) >= 1;
COMMIT;

SELECT SUM(amount) AS balance FROM credit_events WHERE user_id = 2;
-- 8
