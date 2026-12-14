; Registers ESMAIRO Hub as a selectable default browser (http/https/html) so it appears in Windows "Default apps".
!macro customInstall
  WriteRegStr HKCU "Software\Classes\ESMIROHub.URL" "" "ESMAIRO Hub URL"
  WriteRegStr HKCU "Software\Classes\ESMIROHub.URL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\ESMIROHub.URL\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Classes\ESMIROHub.HTML" "" "ESMAIRO Hub HTML Document"
  WriteRegStr HKCU "Software\Classes\ESMIROHub.HTML\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub" "" "ESMAIRO Hub"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities" "ApplicationName" "ESMAIRO Hub"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities" "ApplicationDescription" "Launcher, browser, download manager and media player"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities\URLAssociations" "http" "ESMIROHub.URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities\URLAssociations" "https" "ESMIROHub.URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities\FileAssociations" ".htm" "ESMIROHub.HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities\FileAssociations" ".html" "ESMIROHub.HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\ESMIROHub\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  WriteRegStr HKCU "Software\RegisteredApplications" "ESMIROHub" "Software\Clients\StartMenuInternet\ESMIROHub\Capabilities"
!macroend
!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\ESMIROHub.URL"
  DeleteRegKey HKCU "Software\Classes\ESMIROHub.HTML"
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\ESMIROHub"
  DeleteRegValue HKCU "Software\RegisteredApplications" "ESMIROHub"
!macroend
