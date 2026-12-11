export function serializeData(data) {
  return JSON.parse(
    JSON.stringify(data, (_key, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (value !== null && typeof value === 'object' && value.constructor?.name === 'Decimal') {
        return Number(value.toString());
      }
      return value;
    })
  );
}

export function sendSuccess(res, data = null, message = 'OK', statusCode = 200, meta = undefined) {
  const body = {
    success: true,
    message,
    data: serializeData(data),
  };
  if (meta !== undefined) {
    body.meta = serializeData(meta);
  }
  return res.status(statusCode).json(body);
}

export function sendError(res, message = 'Internal server error', statusCode = 500, code = 'SERVER_ERROR', details = undefined) {
  const body = {
    success: false,
    error: {
      code,
      message,
    },
  };
  if (details !== undefined) {
    body.error.details = details;
  }
  return res.status(statusCode).json(body);
}
