@echo off
setlocal
if not exist logs mkdir logs

echo >>> Running tests and saving logs
set TESTS=tests\programa.src tests\erro_semantico.src tests\erro_sintatico.src tests\erro_lexico.src
for %%f in (%TESTS%) do (
  echo Running %%f
  .\compilador.exe %%f > logs\%%~nf.log 2>&1
  echo Saved logs\%%~nf.log
)

echo All tests complete. Logs in logs\
endlocal
