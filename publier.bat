@echo off
cd /d "%~dp0"
git add -A
git commit -m "Mise a jour de GratGrat"
git push
echo.
echo Envoye. La mise a jour sera disponible dans quelques minutes.
pause
