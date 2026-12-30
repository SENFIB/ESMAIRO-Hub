# Android product audit and current limitations

This is one existing Hub APK (`com.esmairo.hub`), not four independent applications. The Hub uses a local HTML/CSS/JavaScript renderer hosted in `HubWebActivity` with native Kotlin bridges. Phone and SMS UI share `renderer/comms.js`. Android minSdk 26, target/compile SDK 34. The app uses AppCompat, Material, AndroidX WebKit and LibVLC. There is no Room or WorkManager dependency. Do not treat this document as device or carrier validation.

## Messages

The manifest registers the SMS delivery, MMS WAP push and respond-via-message components, and `DefaultSmsRole` checks the Android role. `SmsDeliverReceiver` inserts received SMS into the platform SMS provider; SMS send and SIM selection are provided through Hub bridges. Notifications and reply actions exist. Previously stored MMS can be read, but new MMS receiving and sending are **not implemented**: the receiver warns, and the UI offers an external composer. A default SMS role on this build can therefore cause MMS delivery to be missed; users needing MMS should use a complete SMS/MMS app. Carrier delivery reports, group MMS, attachments, scheduled sending and full notification settings are not established.

The old `SmsSpamScheduler` uses SharedPreferences plus AlarmManager and boot rescheduling, not a transactional database. It deletes SMS provider rows permanently. It lacks sensitive-message safeguards, protected-message review, deletion history and recovery. **Scheduled deletion is paused in this build**: new schedules/rules and execution are disabled, existing records are retained for cancellation, and no data is automatically deleted by this scheduler. This is intentional fail-closed behavior, not a completed Auto Delete implementation. Existing sender rules can be removed and pending entries cancelled without the SMS role. Before enabling this feature, implement an explicit safety model and tests, and explain timing/backup limitations. Local SMS deletion would not delete backups or copies on other devices.

The extraction renderer now requires Luhn-valid card candidates and exactly 24 digits for an Iranian IBAN. Detection is conservative and can miss ambiguous text; Luhn does not prove an account exists and IBAN checksum/bank verification is not implemented. Extraction is local and clipboard copying is user-initiated. Tracking numbers, amounts, dates, times and in-message highlighting still need implementation and validation.

## Browser

`BrowserActivity` uses a separate Android WebView without the privileged Hub JavaScript bridge; it blocks file and content access, permits HTTP(S), and forwards download URLs to the native download manager. It is a single browsing view, not a complete multi-tab browser. Private profile isolation, tabs, bookmarks, site permissions dashboard, tracking controls and other requested features require implementation and real WebView tests. Global cleartext traffic remains enabled for other Hub functionality and cannot be treated as HTTPS-only. No anonymity or VPN is provided.

## Phone

The manifest declares `ACTION_DIAL` and `EsmairoInCallService`, with native call activity and Android Telecom bridges, alongside contacts/call-log UI. Compilation or DOM tests do not demonstrate successful calling, SIM selection or in-call controls. Test roles, emergency calls, audio routes, Bluetooth, multiple calls and OEM behavior on actual hardware. Smart T9, screening, several contact workflows and other requested product capabilities are not established as complete.

## Downloads

Android downloads use `DownloadScheduler`, app-private preferences/job records and native scheduling components, not desktop `dm.js`. Browser handoff currently passes a URL; filename/MIME propagation and comprehensive integration need work. Background reliability, resume validation, reboot recovery, storage access, authentication and integrity require Android/server/device testing. Scoped folder browsing and all requested advanced controls are not established. Never assume a server supports resumption.

## Privacy, permissions and release

The existing Hub requests many permissions for its wider feature set; this audit does not establish that each is necessary, appropriately explained, or compliant with distribution policy. Backups may contain private data and are not an encrypted, fully tested restore solution. Review backup and clipboard policies before production. There is no guarantee all content is excluded from logs. Some localized strings and RTL support exist; a complete Persian/English/Shabnam audit has not been performed.

A production release requires staged design, implementation, automated tests, and real-device/carrier testing for each component. APK compilation and browser emulation are not evidence of real telephony, MMS, Bluetooth, reboot, network interruption or storage behavior.
