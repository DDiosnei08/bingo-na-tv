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
start "" "%NAV%" --user-data-dir="%~dp0dados-do-jogo" --no-first-run --no-default-browser-check --disable-sync --disable-component-update --disable-background-networking --disk-cache-size=1 --disable-gpu-shader-disk-cache --disable-breakpad --disable-crash-reporter --autoplay-policy=no-user-gesture-required --new-window "file:///%PASTA%bingo-tv.html?controle=1"
if defined PRIMEIRA (timeout /t 25 /nobreak >nul) else (timeout /t 5 /nobreak >nul)
