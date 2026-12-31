# Application versioning

The Hub uses numeric `major.minor.patch` version components. Following the explicit 3.0.10 release request, patch and minor components may have multiple digits.

`package.json` and Android `versionName` must match. Increase Android
`versionCode` monotonically for every Android build intended as an update;
never derive it by comparing version names. Past release links in README are
historical and should not be changed until an actual release is published.
