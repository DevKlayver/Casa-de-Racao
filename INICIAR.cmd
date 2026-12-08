@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js 20 ou 22 e abra novamente. & pause & exit /b 1)
if not exist node_modules\.bin\jest.cmd (
  call npm.cmd install
  if errorlevel 1 (pause & exit /b 1)
)
echo Acesse o endereco exibido abaixo no navegador.
call npm.cmd start
pause
