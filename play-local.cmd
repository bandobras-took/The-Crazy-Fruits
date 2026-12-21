@echo off
title The Crazy Fruits
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0play-local.ps1" %*
if errorlevel 1 pause
