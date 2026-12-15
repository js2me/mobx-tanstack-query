# Query

Class wrapper for [@tanstack-query/core queries](https://tanstack.com/query/latest/docs/framework/react/guides/queries) with **MobX** reactivity

**All documentation about properties and methods of query can be found in the original documentation [here](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery)**

[Reference to source code](/src/query.ts)

## Usage

There are two ways to use queries:

### 1. Automatic enabling\disabling queries

This approach is suitable when you want the query to automate make a request and process the data  
depending on the availability of the necessary data based on the "dynamic" `enabled` property.

Example:

```ts{5}
const petName = observable.box<string>();

const petQuery = new Query(queryClient, () => ({
  queryKey: ["pets", petName.get()] as const,
  enabled: !!petName.get(), // dynamic
  queryFn: async ({ queryKey }) => {
    const petName = queryKey[1]!;
    const response = await petsApi.getPetByName(petName);
    return await response.json();
  },
}));

// petQuery is not enabled
petQuery.options.enabled;

petName.set("Fluffy");

// petQuery is enabled
petQuery.options.enabled;
```

### 2. Manual control of query fetching

This approach is suitable when we need to manually load data using a query.

Example:

```ts{4}
const petQuery = new Query({
  queryClient,
  queryKey: ["pets", undefined as string | undefined] as const,
  enabled: false,
  queryFn: async ({ queryKey }) => {
    const petName = queryKey[1]!;
    const response = await petsApi.getPetByName(petName);
    return await response.json();
  },
});

const result = await petQuery.start({
  queryKey: ["pets", "Fluffy"],
});

console.log(result.data);
```

### Another examples

Create an instance of `Query` with [`queryKey`](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) and [`queryFn`](https://tanstack.com/query/latest/docs/framework/react/guides/query-functions) parameters

```ts
const petsQuery = new Query({
  queryClient,
  abortSignal, // Helps you to automatically clean up query or use `lazy` option
  queryKey: ['pets'],
  queryFn: async ({ signal, queryKey }) => {
    const response = await petsApi.fetchPets({ signal });
    return await response.json();
  },
});

...

console.log(
  petsQuery.data,
  petsQuery.isLoading
)
```

::: info This query is enabled by default!
This means that the query will immediately call the `queryFn` function,  
i.e., make a request to `fetchPets`  
This is the default behavior of queries according to the [**query documtation**](https://tanstack.com/query/latest/docs/framework/react/guides/queries)  
:::

## Properties and methods

### `data: TData | undefined`

The last successfully resolved data for the query.

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

console.log(query.data);
```

::: tip Mutating `data` does not trigger MobX updates by default
[`resultObservable`](#resultobservable-queryfeature) defaults to **`'ref'`**, so MobX reacts when **`data`** is replaced, not when you change fields on the same object. Use **`'deep'`** on the query or in [`QueryClient` defaults](/api/QueryClient#queryfeatures), or keep **`'ref'`** and update with [`setData`](#setdata-updater-options) returning `{ ...previous, ...updates }`.
:::

### `dataUpdatedAt: number`

The timestamp for when the query most recently returned the `status` as `"success"`.

### `error: TError | null`

The error object for the query, if an error was thrown.

- Defaults to `null`.

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

console.log(query.error);
```

::: info You can transform output of this property using `transformError` option
:::

### `errorUpdatedAt: number`

The timestamp for when the query most recently returned the `status` as `"error"`.

### `failureCount: number`

The failure count for the query.

- Incremented every time the query fails.
- Reset to `0` when the query succeeds.

### `failureReason: TError | null`

The failure reason for the query retry.

- Reset to `null` when the query succeeds.

### `errorUpdateCount: number`

The sum of all errors.

### `isError: boolean`

A derived boolean from the `status` variable, provided for convenience.

- `true` if the query attempt resulted in an error.

### `isFetched: boolean`

Will be `true` if the query has been fetched.

### `isFetching: boolean`

A derived boolean from the `fetchStatus` variable, provided for convenience.

- `true` whenever the `queryFn` is executing, which includes initial `pending` as well as background refetch.

### `isLoading: boolean`

Is `true` whenever the first fetch for a query is in-flight.

- Is the same as `isFetching && isPending`.

### `isPending: boolean`

Will be `true` if there's no cached data and no query attempt was finished yet.

### `isLoadingError: boolean`

Will be `true` if the query failed while fetching for the first time.

### `isPaused: boolean`

A derived boolean from the `fetchStatus` variable, provided for convenience.

- The query wanted to fetch, but has been `paused`.

### `isPlaceholderData: boolean`

Will be `true` if the data shown is the placeholder data.

### `isRefetchError: boolean`

Will be `true` if the query failed while refetching.

### `isRefetching: boolean`

Is `true` whenever a background refetch is in-flight, which _does not_ include initial `pending`.

- Is the same as `isFetching && !isPending`.

### `isStale: boolean`

Will be `true` if the data in the cache is invalidated or if the data is older than the given `staleTime`.

### `isSuccess: boolean`

A derived boolean from the `status` variable, provided for convenience.

- `true` if the query has received a response with no errors and is ready to display its data.

### `status: QueryStatus`

The status of the query.

- Will be:
  - `pending` if there's no cached data and no query attempt was finished yet.
  - `error` if the query attempt resulted in an error.
  - `success` if the query has received a response with no errors and is ready to display its data.

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

console.log(query.status); // "pending" initially
// After some time when the query resolves:
console.log(query.status); // "success" if successful
// Or:
console.log(query.status); // "error" if there was an error
```

### `fetchStatus: FetchStatus`

The fetch status of the query.

- `fetching`: Is `true` whenever the queryFn is executing, which includes initial `pending` as well as background refetch.
- `paused`: The query wanted to fetch, but has been `paused`.
- `idle`: The query is not fetching.
- See [Network Mode](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode) for more information.

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

console.log(query.fetchStatus); // "idle" initially
// During fetch:
console.log(query.fetchStatus); // "fetching" when query is executing
// When fetch is paused:
console.log(query.fetchStatus); // "paused" when query is paused
```

Explanation of difference between `fetchStatus` and `status`:

- `status` indicates the overall result state of the query: "pending", "error", or "success"
- `fetchStatus` indicates the current fetching state of the query: "fetching", "paused", or "idle"
- A query can be in "fetching" state while still having a "pending" status, or it can be in "idle" state while having an "error" or "success" status

### `promise: Promise<TData>`

Both `Query` and `InfiniteQuery` expose the same promise through `query.promise` and `query.result.promise`. No feature flag is required. You can remove `experimental_prefetchInRender` from your options when upgrading to TanStack Query 5.102.0 or later.

The promise resolves with the data the query exposes, including any `select` transformation. A failed initial fetch rejects the promise. Background refetches keep the same promise while the data stays the same, even if the refetch fails. Changing the query key or destroying the query rejects a pending promise with `CancelledError`.

The promise follows the query observer. With [`lazy`](#lazy-option-queryfeature), read it inside a MobX reaction or an `observer` component. If you customize `notifyOnChangeProps`, include `data`, `error` and `status` so the observer reports both success and failure.

React 19 can read prefetched data immediately with `React.use`. Keep the query instance outside the component that suspends so React can reuse it when rendering again.

```tsx
const queryClient = new QueryClient();
const options = {
  queryKey: ["pets"],
  queryFn: () => api.fetchPets(),
  staleTime: 60_000,
};

// Optional. Without prefetching, Suspense shows the fallback during the first fetch.
await queryClient.prefetchQuery(options);
const query = new Query({ queryClient, ...options });

function PetList() {
  const data = React.use(query.promise);

  return (
    <ul>
      {data.map((pet) => (
        <li key={pet.id}>{pet.name}</li>
      ))}
    </ul>
  );
}

// In your component tree:
<React.Suspense fallback={<div>Loading...</div>}>
  <PetList />
</React.Suspense>
```

### `options: QueryOptions`

The options used to configure the query.   
Gives access to query options from tanstack query core package defined by user and default client options.  

::: tip This property is read only. You can't update it directly
:::  

Example:   
```ts
const query = new Query({ enabled: false });

console.log(query.options.enabled); // false
```

### `queryObserver: QueryObserver`

The underlying query observer instance from tanstack query core package.

[See original class reference](https://github.com/TanStack/query/blob/main/packages/query-core/src/queryObserver.ts)

### `isResultRequsted: boolean` <Badge type="info" text="observable.ref" />

Any time when you trying to get access to `result` property this field sets as `true`  
This field is needed for `enableOnDemand` option

### `result: QueryObserverResult` <Badge type="info" text="observable.ref" />

The [TanStack Query observer result](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery) with the additional [`promise`](#promise-promise-tdata) property provided by this library.

::: info `observable.ref` is configurable
The badge reflects the **default**: the internal `_result` field is decorated as `observable.ref`. You can change the MobX flavour (`deep`, `shallow`, `struct`, `true`, or `false`) with the [`resultObservable`](#resultobservable-queryfeature) query feature.
:::

::: warning `result` after `destroy()` or abort
After `destroy()` is called or the [`abortSignal`](#abortsignal-option) is aborted, reading `result` does **not** keep returning the last locally observed in-memory snapshot from before teardown. Instead, it is computed with `queryObserver.getOptimisticResult(this.options)`: you get the **current cache snapshot** for the last `queryKey`, and subscriptions are **not** restored.

If you relied on a fixed “last seen” result after destroy (for example in tests or cleanup code), snapshot the fields you need before `destroy()` / abort, or avoid reading `result` after teardown.
:::

### `setData(updater, options)`

Set data for current query (Uses [queryClient.setQueryData](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientsetquerydata))

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Update data with a function
query.setData((oldData) => ({
  ...oldData,
  name: "Fluffy",
}));

// Update data with a new value
query.setData({
  id: 1,
  name: "Fluffy",
});
```

### `update(options)`

Update options for query (Uses [QueryObserver](https://tanstack.com/query/latest/docs/reference/QueriesObserver).setOptions)

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Update query options
query.update({
  enabled: false,
  staleTime: 10000,
});
```

#### `refetch(options)`

Refetch the query data.

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Refetch the query
const result = await query.refetch();
console.log(result.data);
```

#### `reset(params, options)`

Reset current query (Uses [queryClient.resetQueries](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientresetqueries))

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Reset the query
await query.reset();
```

#### `remove(params)`

Removes current query (Uses [queryClient.removeQueries](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientremovequeries))

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Remove the query
await query.remove();
```

#### `invalidate(params)`

Invalidate current query (Uses [queryClient.invalidateQueries](https://tanstack.com/query/latest/docs/reference/QueryClient/#queryclientinvalidatequeries))

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Invalidate the query
await query.invalidate();
```

::: tip Don't forget to use `await` when you call `invalidate`
:::

#### `cancel(options)`

Cancel current query (Uses [queryClient.cancelQueries](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientcancelqueries))

Example:

```ts{3,7}
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async ({ signal }) => api.fetchPets({ signal }),
}));

// Cancel the query
await query.cancel();
```

::: tip Don't forget to pass abort signal to your api call function
:::

#### `onDone(listener)`

Subscribe when query has been successfully fetched data

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Subscribe to successful fetch
query.onDone((data) => {
  console.log("Query completed successfully:", data);
});
```

#### `onError(listener)`

Subscribe when query has been failed fetched data

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Subscribe to fetch errors
query.onError((error) => {
  console.log("Query failed:", error);
});
```

#### `start(params)`

Enable query if it is disabled then fetch the query.  
This method is helpful if you want manually control fetching your query

Example:

```ts
const query = new Query({
  queryClient,
  queryKey: ["pets", undefined as string | undefined] as const,
  enabled: false,
  queryFn: async ({ queryKey }) => {
    const petName = queryKey[1]!;
    const response = await petsApi.getPetByName(petName);
    return await response.json();
  },
});

// Manually start the query
const result = await query.start({
  queryKey: ["pets", "Fluffy"],
});
console.log(result.data);
```

#### `destroy()`

This method is necessary to kill all reactions and subscriptions that are created during the creation of an instance of the `Query` class

This is alternative for `abortSignal` option

Example:

```ts
const query = new Query(queryClient, () => ({
  queryKey: ["pets"],
  queryFn: async () => api.fetchPets(),
}));

// Clean up the query
query.destroy();
```

See also: [`result`](#result-queryobserverresult) after `destroy()` or abort.

## Built-in Features

### `abortSignal` option

This field is necessary to kill all reactions and subscriptions that are created during the creation of an instance of the `Query` class

```ts
const abortController = new AbortController();

const petsQuery = new Query({
  queryClient,
  abortSignal: abortController.signal,
  queryKey: ['pets'] as const,
  queryFn: async ({ signal }) => {
    const response = await petsApi.getAllPets({ signal });
    return await response.json();
  },
});

...
abortController.abort()
```

This is alternative for `destroy` method

::: tip this option is optional if you are using `lazy` option
:::

### `onInit` (constructor)

Optional. Runs once when the query is ready; receives the instance.

If you use [`QueryClient`](/api/QueryClient) hooks, `onQueryInit` runs after `onInit`.

### `onDone` (constructor)

Optional. Same as registering [`onDone(...)`](#ondone-listener) on the instance right away; you can still add more listeners later.

### `onError` (constructor)

Optional. Same as registering [`onError(...)`](#onerror-listener) on the instance right away; you can still add more listeners later.

### `enableOnDemand` option <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Query will be disabled until you request result for this query  
Example:

```ts
const query = new Query({
  //...
  enableOnDemand: true,
});
// happens nothing
query.data; // from this code line query starts fetching data
```

This option works as is if query will be "enabled", otherwise you should enable this query.

```ts
const query = new Query({
  enabled: false,
  enableOnDemand: true,
  queryFn: () => {},
});
query.data; // nothing happened because query is disabled.
```

But if you set `enabled` as `true` and option `enableOnDemand` will be `true` too then query will be fetched only after user will try to get access to result.

```ts
const query = new Query({
  enabled: true,
  enableOnDemand: true,
  queryFn: () => {},
});
...
// query is not fetched
...
// query is not fetched
query.data; // query starts execute the queryFn
```

### dynamic `options`

Options which can be dynamically updated for this query

```ts
const query = new Query({
  // ...
  options: () => ({
    enabled: this.myObservableValue > 10,
    queryKey: ["foo", "bar", this.myObservableValue] as const,
  }),
  queryFn: ({ queryKey }) => {
    const myObservableValue = queryKey[2];
  },
});
```

### dynamic `queryKey`

Works the same as dynamic `options` option but only for `queryKey`

```ts
const query = new Query({
  // ...
  queryKey: () => ["foo", "bar", this.myObservableValue] as const,
  queryFn: ({ queryKey }) => {
    const myObservableValue = queryKey[2];
  },
});
```

P.S. you can combine it with dynamic (out of box) `enabled` property

```ts
const query = new Query({
  // ...
  queryKey: () => ["foo", "bar", this.myObservableValue] as const,
  enabled: ({ queryKey }) => queryKey[2] > 10,
  queryFn: ({ queryKey }) => {
    const myObservableValue = queryKey[2];
  },
});
```

### `lazy` option <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

This option enables "lazy" mode of the query. That means that all subscriptions and reaction will be created only when you request result for this query.

Example:

```ts
const query = createQuery(queryClient, () => ({
  lazy: true,
  queryKey: ["foo", "bar"] as const,
  queryFn: async () => {
    // api call
  },
}));

// happens nothing
// no reactions and subscriptions will be created
```

### `lazyDelay` option <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Only applies when [`lazy`](#lazy-option-queryfeature) is enabled.

After the last MobX observer stops reading the query result, the library keeps the TanStack `QueryObserver` subscription alive for an extra **`lazyDelay` milliseconds** before tearing it down. Internally this maps to the `endDelay` option of [`lazyObserve`](https://www.npmjs.com/package/yummies) from `yummies/mobx`.

Use this to avoid churn when UI code briefly mounts and unmounts (for example route transitions or conditional panels): if something starts observing the result again before the delay elapses, the existing subscription is reused and you avoid an immediate unsubscribe/resubscribe cycle.

- **Omitted or `undefined`** — teardown runs as soon as nothing observes the result (equivalent to `endDelay: false` in [`lazyObserve`](https://www.npmjs.com/package/yummies) / `yummies/mobx`).
- **A positive number** — milliseconds to wait after the last observer detaches before unsubscribing from the TanStack observer.

Example (global default via `QueryClient`):

```ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      lazy: true,
      lazyDelay: 300,
    },
  },
});
```

### `transformError` <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

This option allows you to transform errors that are thrown by the `queryFn`.

Example:

```ts
const query = new Query({
  transformError: (error) => {
    return 'You are not authorized'
  }
  queryFn: async () => {
    throw new Error("Server Error 401");
  }
});

query.error; // 'You are not authorized'
```

### `resetOnDestroy` <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Reset query when destroy method called or abort signal is called.  
After destroy query will be reset inside Tanstack query core data.

Example:

```ts
const query = new Query({
  resetOnDestroy: true,
  queryFn: async () => {
    return [Array<1_000_000>]
  }
});

...

query.destroy();
```

### `removeOnDestroy` <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Removes query when destroy or abort signal is called

`safe` - means removes only queries that have no observers or one observer that is `queryObserver`.

It uses [queryClient.removeQueries](https://tanstack.com/query/v5/docs/reference/QueryClient#queryclientremovequeries)

Example:

```ts
const query = new Query({
  removeOnDestroy: 'safe',
  queryFn: async () => {
    return [Array<1_000_000>]
  }
});

...

query.destroy();
```

### `autoRemovePreviousQuery` <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Removes previous query created inside `Query` if current query hash is different

Example:

```ts
const query = new Query({
  autoRemovePreviousQuery: true,
  queryKey: ['foo'],
  queryFn: async () => {
    return [Array<1_000_000>]
  }
});

...
query.data // [Array<1_000_000>]
query.update({ queryKey: ['bar' ]});
// previous query observer instance (['foo']) and its data
// will be removed
```

### `dynamicOptionsComparer` <Badge type="tip">QueryFeature</Badge>   

Allows to set custom comparer for reactions that update query options dynamically (options property)   

Default: unset

Example:
```ts
const query = new Query({
  dynamicOptionsComparer: () => true, // means options always equal
  options: () => ({
    enabled: false,
  })
})
```

### `resultObservable` <Badge type="tip">QueryFeature</Badge>

[_Can be specified using `QueryClient`_](https://js2me.github.io/mobx-tanstack-query/api/QueryClient.html#queryfeatures)

Chooses how MobX observes the internal TanStack Query result object (`_result`). The library applies [`annotation.observable()`](https://github.com/js2me/yummies) from `yummies/mobx`, so this maps directly to MobX flavours: `ref`, `deep`, `shallow`, `struct`, or `true` / `false`.

- **Default** — when omitted, behaviour matches **`'ref'`** (only the result object reference is tracked).
- **`'ref'`** — only the reference to the result object is tracked; use when the observer should react when the whole result is replaced, not when nested fields change in place.
- **`'deep'`** — deep observability for plain objects and arrays in the result.
- **`'shallow'`** / **`'struct'`** — shallow or structural comparison for nested properties.
- **`false`** — do not decorate `_result` with an observable annotation (rare; you lose automatic MobX tracking for the result blob).

Example:

```ts
const query = new Query({
  queryClient,
  resultObservable: 'ref',
  queryKey: ['pets'],
  queryFn: async () => api.fetchPets(),
});
```

## Recommendations

### Don't forget about `abortSignal`s or `lazy` option

When creating a query, subscriptions to the original queries and reactions are created.  
If you don't clean up subscriptions and reactions - memory leaks can occur.

### Use `queryKey` to pass data to `queryFn`

`queryKey` is not only a cache key but also a way to send necessary data for our API requests!

Example

```ts
const petQuery = new Query(queryClient, () => ({
  queryKey: ["pets", "Fluffy"] as const,
  queryFn: async ({ queryKey }) => {
    const petName = queryKey[1]!;
    const response = await petsApi.getPetByName(petName);
    return await response.json();
  },
}));
```

## About `enabled`

All queries are `enabled` (docs can be found [here](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery)) by default, but you can set `enabled` as `false` or use dynamic value like `({ queryKey }) => !!queryKey[1]`  
You can use `update` method to update value for this property or use dynamic options construction (`options: () => ({ enabled: !!this.observableValue })`)

## About `refetchOnWindowFocus` and `refetchOnReconnect`

They **will not work if** you will not call `mount()` method manually of your `QueryClient` instance which you send for your queries, all other cases dependents on query `stale` time and `enabled` properties.  
Example:

```ts
import { hashKey, QueryClient } from "@tanstack/query-core";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      throwOnError: true,
      queryKeyHashFn: hashKey,
      refetchOnWindowFocus: "always",
      refetchOnReconnect: "always",
      staleTime: 5 * 60 * 1000,
      retry: (failureCount, error) => {
        if ("status" in error && Number(error.status) >= 500) {
          return failureCount < 3;
        }
        return false;
      },
    },
    mutations: {
      throwOnError: true,
    },
  },
});

// enable all subscriptions for online\offline and window focus/blur
queryClient.mount();
```

If you work with [`QueryClient`](/api/QueryClient) then calling `mount()` is not needed.
