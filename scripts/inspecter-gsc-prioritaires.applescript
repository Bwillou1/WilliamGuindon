-- scripts/inspecter-gsc-prioritaires.applescript
-- Ouvre Google Search Console (Inspection de l'URL) et copie chaque URL
-- prioritaire dans le presse-papiers macOS une par une (Cmd+V, Entrée).
-- Exécution : osascript scripts/inspecter-gsc-prioritaires.applescript

set gscBase to "https://search.google.com/search-console/inspect?resource_id=https%3A%2F%2Fwilliamguindon.me%2F"
set scriptDir to do shell script "dirname " & quoted form of POSIX path of (path to me)
if scriptDir is "." or scriptDir is "" then
	set scriptDir to (do shell script "pwd") & "/scripts"
end if
set urlsFile to scriptDir & "/priority-urls.txt"
set urlLines to paragraphs of (do shell script "grep -v '^[[:space:]]*$' " & quoted form of urlsFile)

open location gscBase
delay 1.5

repeat with i from 1 to count of urlLines
	set u to item i of urlLines
	set the clipboard to u
	set choice to button returned of (display dialog "URL " & i & " / " & (count of urlLines) & " copiée dans le presse-papiers :" & return & return & u & return & return & "Dans Google Search Console : fais Cmd+V dans la barre d'inspection en haut, appuie sur Entrée, puis clique sur « Demander une indexation »." buttons {"Arrêter", "URL suivante"} default button "URL suivante" with title "Inspection GSC — William Guindon")
	if choice is "Arrêter" then exit repeat
end repeat
