# Summarization and credits: design note

## Request flow

```mermaid
sequenceDiagram
  participant UI as React
  participant API as Express
  participant DB as MongoDB
  participant AI as OpenAI
  UI->>API: POST /api/ai/summarize { text }
  API->>DB: Check the session's user
  API->>API: Validate the text
  API->>DB: Reserve 1 credit (balance goes down here)
  API->>AI: Summarize, 30 s timeout
  alt Success
    AI-->>API: Summary
    API->>DB: Charge: remove the reservation
    API-->>UI: 200 { summary, credits, requestId }
  else Failure or timeout
    API->>DB: Release: remove the reservation, add 1 credit
    API-->>UI: 502 / 503 / 504 { code, message, requestId }
  end
```

## API contract

Request: `{ "text": string }`, 1 to 10,000 characters and not blank.
Errors: `{ code, message, requestId }`, except 401, which has no `requestId`.

| Scenario | Status | Code | Credit |
|---|---|---|---|
| Valid text | 200 | | 1 charged |
| Blank, missing or non-text input | 400 | `TEXT_REQUIRED` | None |
| Over 10,000 characters | 400 | `TEXT_TOO_LONG` | None |
| Missing or expired session | 401 | `UNAUTHENTICATED` | None |
| No credits left | 402 | `INSUFFICIENT_CREDITS` | None |
| AI returned an error or nothing | 502 | `AI_UNAVAILABLE`, `AI_EMPTY_RESPONSE` | Returned |
| No API key on the server | 503 | `AI_NOT_CONFIGURED` | Returned |
| AI timed out | 504 | `AI_TIMEOUT` | Returned |

## The credit rule

New accounts get 10 credits. **Only a successful summary costs a credit.**

**Two requests, one credit.** Reading the balance and then subtracting would let both requests read 1 and both proceed. Instead, `reserveCredit` is a single conditional MongoDB update: subtract 1 only where `credits >= 1`. MongoDB applies updates to one document one at a time, so the second request no longer matches and gets a 402. Disabling the button only prevents accidental double clicks; it cannot stop a second tab or a direct API call.

**Refunding twice.** `releaseCredit` adds the credit only if the reservation is still there, and removes it in the same update. Repeating it changes nothing.

**The server stops mid-request.** The reservation stays in the user's document. The next time that user summarizes or loads their balance, reservations over 5 minutes old are refunded. That limit must stay longer than the AI timeout.

**Why reservations are stored inside the user.** The balance and its reservation change in one document, so no multi-document transaction is needed. Those require a MongoDB replica set, which a local install usually isn't.

These rules are tested in `Backend/test/credits.test.js` and `Backend/test/summarize.test.js`.

## Logs

Each AI request writes one JSON line with a request ID, status, outcome and elapsed time. User text, tokens and keys are never logged. To investigate a failure, find the `requestId` from the response in the server output.

## Known limitations

- If the user closes the page mid-request, the summary is still charged but never shown.
- If the server stops after the AI replies but before the charge is recorded, the credit is refunded.
- Generate is free, so credits do not limit all AI spending. There is no rate limiting.
- There is no way to buy or add credits in the app, and no history of past charges.
- An expired session sends the user to the login page, and unsaved text is lost.

## Scaling concern

Each summary holds an HTTP request open for up to 30 seconds. With longer texts or many users, the API should store a job, return `202` with its ID, and let a worker call the AI while the UI checks for the result. The reserve, charge and release steps would stay the same.
