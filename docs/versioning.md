# Application versioning

The Hub uses three single-digit components: `major.minor.patch`. Increment the
patch for the next release; after `3.0.9`, use `3.1.0`. After `3.9.9`, use
`4.0.0`. Do not use a two-digit minor or patch component.

`package.json` and Android `versionName` must match. Increase Android
`versionCode` monotonically for every Android build intended as an update;
never derive it by comparing version names. Past release links in README are
historical and should not be changed until an actual release is published.
