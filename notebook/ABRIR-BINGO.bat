@echo off
chcp 65001 >nul
title Bingo na TV
cd /d "%~dp0"
if not exist "bingo-tv.html" (
  echo.
  echo  Extraia a pasta do ZIP antes de abrir.
  echo  Clique com o botao direito no ZIP e escolha "Extrair tudo".
  echo.
  pause
  exit /b 1
)
rem Pastas FOTOS, PRODUTOS e SONS CHACARA: ficam em EXTRAS ou na pasta do jogo.
set "BASE=%~dp0"
set "LISTA=%BASE%lista-fotos.js"
rem O jogo nao consegue abrir pastas: esta lista diz a ele quais arquivos existem.
>"%LISTA%" echo window.BINGO_CHACARA=[
call :pasta FOTOS
call :pasta PRODUTOS
call :pasta SONS
>>"%LISTA%" echo ];
set "NAV="
for %%P in (
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
) do if not defined NAV if exist "%%~P" set "NAV=%%~P"
if not defined NAV (
  start "" "bingo-tv.html"
  exit /b 0
)
set "PRIMEIRA="
if not exist "dados-do-jogo" set "PRIMEIRA=1"
echo.
echo  Abrindo o Bingo na TV...
if defined PRIMEIRA echo  Na primeira vez demora mais: pode levar 1 minuto no pendrive.
echo  Espere a janela do jogo aparecer. Nao clique de novo.
echo.
set "PASTA=%~dp0"
set "PASTA=%PASTA:\=/%"
start "" "%NAV%" --user-data-dir="%~dp0dados-do-jogo" --no-first-run --no-default-browser-check --disable-sync --disable-component-update --disable-background-networking --disk-cache-size=1 --disable-gpu-shader-disk-cache --disable-breakpad --disable-crash-reporter --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-background-timer-throttling --disable-renderer-backgrounding --new-window "file:///%PASTA%bingo-tv.html?controle=1"
if defined PRIMEIRA (timeout /t 25 /nobreak >nul) else (timeout /t 5 /nobreak >nul)
exit /b 0

:pasta
set "TIPO=%~1"
set "ACHOU="
call :procurar
if defined ACHOU exit /b 0
if exist "%BASE%..\EXTRAS\" (mkdir "%BASE%..\EXTRAS\%TIPO% CHACARA") else (mkdir "%BASE%%TIPO% CHACARA")
call :procurar
exit /b 0

:procurar
call :listar "" ""
call :listar "EXTRAS\" "EXTRAS/"
call :listar "..\" "../"
call :listar "..\EXTRAS\" "../EXTRAS/"
exit /b 0

:listar
if not exist "%BASE%%~1" exit /b 0
pushd "%BASE%%~1"
for /d %%D in (%TIPO%*CH*CARA) do (
  set "ACHOU=1"
  >>"%LISTA%" echo "%~2%%D/",
  pushd "%%D"
  for %%F in (*) do >>"%LISTA%" echo "%~2%%D/%%F",
  for /d %%S in (*) do (
    pushd "%%S"
    for %%F in (*) do >>"%LISTA%" echo "%~2%%D/%%S/%%F",
    popd
  )
  popd
)
popd
exit /b 0
