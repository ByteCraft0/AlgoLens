export function createDifferentialReservation({
  controller,
  operationId,
  ownsOperation,
  releaseOperation,
  cancelOperation,
}) {
  let closed = false;
  let executing = false;

  function isActive() {
    if (closed) return false;

    try {
      return ownsOperation(operationId) === true;
    } catch {
      return false;
    }
  }

  function cancelledResult() {
    return {
      ok: false,
      cancelled: true,
      stdout: '',
      error: 'Differential execution reservation is inactive.',
    };
  }

  const reservedController = {
    async run(params) {
      if (!isActive()) {
        return cancelledResult();
      }

      if (executing) {
        return {
          ok: false,
          cancelled: false,
          stdout: '',
          error: 'A differential execution is already active.',
        };
      }

      executing = true;

      try {
        const result = await controller.run(params);

        return isActive()
          ? result
          : cancelledResult();
      } finally {
        executing = false;
      }
    },
  };

  function release() {
    if (closed) return false;

    const owned = isActive();

    closed = true;

    if (!owned) return false;

    // An unfinished run must not outlive its reservation.
    if (executing) {
      cancelOperation(operationId);
    } else {
      releaseOperation(operationId);
    }

    return true;
  }

  function cancel() {
    if (closed) return false;

    const owned = isActive();

    closed = true;

    if (!owned) return false;

    cancelOperation(operationId);

    return true;
  }

  return {
    operationId,
    controller: reservedController,
    isActive,
    release,
    cancel,
  };
}