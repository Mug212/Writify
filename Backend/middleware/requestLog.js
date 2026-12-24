import { randomUUID } from 'node:crypto';

/**
 * Logs one JSON line per request. Handlers may set res.locals.outcome.
 * Never add request bodies, headers or tokens here.
 */
export const requestLog = (req, res, next) => {
  const start = performance.now();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);

  // 'close' also fires when the user disconnects before the response is sent
  res.on('close', () => {
    console.log(
      JSON.stringify({
        requestId: req.id,
        method: req.method,
        path: req.baseUrl + req.path,
        status: res.statusCode,
        outcome: res.locals.outcome ?? (res.statusCode < 400 ? 'OK' : 'ERROR'),
        clientDisconnected: !res.writableFinished,
        ms: Math.round(performance.now() - start),
      })
    );
  });
  next();
};
