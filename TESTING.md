# Testes e Execução do Compilador Didático

Este documento explica como compilar e testar o compilador em Windows (configuração usada no projeto).

Pré-requisitos
- `g++` (MSYS2 UCRT64 recomendado). Ex.: `C:\msys64\ucrt64\bin\g++.exe`
- `win_flex` e `win_bison` (WinFlexBison) instalados via Winget ou pacotes equivalentes.

Passos rápidos

1. Abra um PowerShell com permissões de usuário normal.

2. Compilar o projeto:
```powershell
.\compila.bat
```
O script tentará localizar o WinFlexBison instalado e o `g++` no caminho sugerido. Se falhar, verifique as variáveis no topo do `compila.bat`.

3. Executar os testes disponíveis:
```powershell
.\compilador.exe tests\programa.src         # caso valido
.\compilador.exe tests\erro_semantico.src  # erros semanticos (demo)
.\compilador.exe tests\erro_sintatico.src  # erro sintatico (demo)
.\compilador.exe tests\erro_lexico.src     # erro lexico (demo)
```

Modo interativo (para testar manualmente):
```powershell
.\compilador.exe
```
Digite codigo e finalize com `Ctrl+Z` + `Enter` no Windows.

Mensagens comuns e correções rápidas
- `win_bison` reclama de `m4sugar.m4`: crie um junction do datadir do WinFlexBison para `C:\Users\<usuario>\AppData\Local\Microsoft\WinGet\Links\data` (o `compila.bat` já lida com a localizacao padrão do Winget). Exemplo que usei:
```powershell
New-Item -ItemType Junction -Path "C:\Users\<usuario>\AppData\Local\Microsoft\WinGet\Links\data" -Target "C:\Users\<usuario>\AppData\Local\Microsoft\WinGet\Packages\WinFlexBison...\data"
```
- `FlexLexer.h` nao encontrado: assegure que `compila.bat` aponta para a pasta do WinFlexBison (variavel `FLEX_INC`) ou instale `winflexbison` corretamente.
- Executavel fecha sem saída: adicione `C:\msys64\ucrt64\bin` ao `PATH` do Windows temporariamente antes de executar:
```powershell
$env:Path = "C:\msys64\ucrt64\bin;" + $env:Path
.\compilador.exe tests\programa.src
```

Adições e próxima etapa
- Se quiser, posso adicionar um script `run_tests.bat` que automatiza a execução de todos os testes e coleta logs.

---
Arquivo: TESTING.md
