@echo off
title Painel de Controle - Compilador Didatico
cls
echo ======================================================
echo   COMPILADOR DIDATICO - INTERFACE GRAFICA
echo ======================================================
echo.
echo [1/2] Iniciando o navegador em http://localhost:8080...
start http://localhost:8080
echo.
echo [2/2] Iniciando o servidor local Node.js...
node gui_server.js
pause
