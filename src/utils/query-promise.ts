import {
  CancelledError,
  type QueryObserverBaseResult,
} from '@tanstack/query-core';

type Outcome<T> =
  | { status: 'fulfilled'; value: T }
  | { status: 'rejected'; reason: unknown }
  | 'cancelled';

type Result<T> = Pick<
  QueryObserverBaseResult<T, unknown>,
  'data' | 'error' | 'isSuccess' | 'isError'
>;

/** One promise per distinct result, allocated only if a consumer reads it. */
export class QueryPromise<T> {
  private outcome?: Outcome<T>;
  private cached?: Promise<T>;
  private settle?: (outcome: Outcome<T>) => void;

  get promise(): Promise<T> {
    if (this.cached) return this.cached;

    const promise = new Promise<T>((resolve, reject) => {
      this.settle = (outcome) => {
        this.settle = undefined;
        if (outcome === 'cancelled') {
          outcome = { status: 'rejected', reason: new CancelledError() };
        }
        // React.use can read prefetched data synchronously with this metadata.
        Object.assign(promise, outcome);
        if (outcome.status === 'fulfilled') {
          resolve(outcome.value);
        } else {
          reject(outcome.reason);
        }
      };
    });
    this.cached = Object.assign(promise, { status: 'pending' });
    // A result can fail before the consumer attaches a rejection handler.
    void promise.catch(() => {});
    if (this.outcome) this.settle?.(this.outcome);
    return promise;
  }

  update(
    { data, error, isSuccess, isError }: Result<T>,
    failedRefetch: boolean,
  ): QueryPromise<T> {
    const hasData = isSuccess || data !== undefined;
    const previous = this.outcome;
    if (previous === 'cancelled') {
      if (!hasData && !isError) return this;
    } else if (previous?.status === 'fulfilled') {
      // A selector can return undefined even when the cache still holds data.
      if ((hasData || failedRefetch) && Object.is(data, previous.value)) {
        return this;
      }
    } else if (previous?.status === 'rejected') {
      if (!hasData && isError && previous.reason === error) return this;
    }

    const current = previous ? new QueryPromise<T>() : this;
    if (hasData) {
      current.finish({ status: 'fulfilled', value: data as T });
    } else if (isError) {
      current.finish({ status: 'rejected', reason: error });
    }
    return current;
  }

  cancel() {
    if (!this.outcome) this.finish('cancelled');
  }

  private finish(outcome: Outcome<T>) {
    this.outcome = outcome;
    this.settle?.(outcome);
  }
}
