# TanStack Query persistQueryClient
Source: https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient (read 2026-12-27)

- Persisted data that is expired (`maxAge`, default 24 h), busted (`buster`), errored or empty causes the persister's `removeClient()` to be called and the cache to be discarded.
- Set `gcTime` on the QueryClient equal to or higher than `maxAge`; the default `gcTime` is 5 minutes and would discard the persisted cache early. This project uses 24 h for both.
- Max `gcTime` is about 24 days (JavaScript timer limit).
- Project implication: changing the `buster` or calling the persister's removal plus `queryClient.clear()` on logout is the way to drop private cached data (plan Phase 1).
