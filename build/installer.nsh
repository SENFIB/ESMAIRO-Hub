; Registers ESMAIRO Hub as a selectable default browser (http/https/html) so it appears in Windows "Default apps".
!macro customInstall
  WriteRegStr HKCU "Software\Classes\ESMAIROHub.URL" "" "ESMAIRO Hub URL"
  WriteRegStr HKCU "Software\Classes\ESMAIROHub.URL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\ESMAIROHub.URL\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Classes\ESMAIROHub.HTML" "" "ESMAIRO Hub HTML Document"
  WriteRegStr HKCU "Software\Classes\ESMAIROHub.HTML\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub" "" "ESMAIRO Hub"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities" "ApplicationName" "ESMAIRO Hub"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities" "ApplicationDescription" "Launcher, browser, download manager and media player"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities\URLAssociations" "http" "ESMAIROHub.URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities\URLAssociations" "https" "ESMAIROHub.URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities\FileAssociations" ".htm" "ESMAIROHub.HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities\FileAssociations" ".html" "ESMAIROHub.HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMAIROHub\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  WriteRegStr HKCU "Software\RegisteredApplications" "ESMAIROHub" "Software\Clients\StartMenuInternet\ESMAIROHub\Capabilities"
!macroend
!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\ESMAIROHub.URL"
  DeleteRegKey HKCU "Software\Classes\ESMAIROHub.HTML"
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\ESMAIROHub"
  DeleteRegValue HKCU "Software\RegisteredApplications" "ESMAIROHub"
  ; legacy entries from the pre-rebrand install (best effort)
  DeleteRegKey HKCU "Software\Classes\SENLauncher.URL"
  DeleteRegKey HKCU "Software\Classes\SENLauncher.HTML"
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\SENLauncher"
  DeleteRegValue HKCU "Software\RegisteredApplications" "SENLauncher"
!macroend
