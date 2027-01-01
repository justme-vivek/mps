/**
 * Sends a failure response without leaking internals.
 * The real error is logged with the request id; the client gets a safe message and that id.
 * Messages we wrote ourselves (schema validation such as "Title is required") are passed through.
 */
function sendError(req, res, status, message, error) {
  console.error(`[${req?.id}] ${message}:`, error);
  let shown = message;
  if (error?.name === 'ValidationError' && error.errors) {
    const texts = Object.values(error.errors).map((e) =>
      e.kind === 'user defined' || e.kind === 'required' ? e.message : null
    );
    if (texts.length && texts.every(Boolean)) shown = texts.join('. ');
  } else if (error?.name === 'CastError') {
    shown = `Invalid value for ${error.path}`;
    status = 400; // a malformed id is the caller's mistake, not a server fault
  }
  return res.status(status).json({ message: shown, requestId: req?.id });
}

module.exports = sendError;
