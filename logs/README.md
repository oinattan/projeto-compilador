# Resumo de Logs de Teste

Este arquivo resume os resultados dos testes automatizados e indica onde buscar detalhes.

Arquivos de log gerados
- `logs/programa.log` — execução do caso válido (`tests/programa.src`).
  - Resultado: Sintaxe correta; Análise semântica concluída.
  - Interpretador: imprimiu resultados (ex.: `"zero"`, `"condicao atendida"`).
  - TAC: arquivo `out.tac` gerado após execução.

- `logs/erro_semantico.log` — execução de `tests/erro_semantico.src`.
  - Resultado: Sintaxe correta, mas foram detectados vários erros semânticos:
    - Atribuição inválida de `string` para `int`.
    - Operação aritmética com `string` (inválida).
    - Redeclaração de variável.
    - Uso de variável não declarada.
    - Condição `if` com tipo não-booleano.
  - Interpretador: relatório de erro em tempo de execução em operações inválidas (o interpretador é resiliente e continua).
  - TAC: `out.tac` também gerado (pode conter temporários parciais).

- `logs/erro_sintatico.log` — execução de `tests/erro_sintatico.src`.
  - Resultado: Erro sintático reportado (ex.: `syntax error na linha 5`).

- `logs/erro_lexico.log` — execução de `tests/erro_lexico.src`.
  - Resultado: Erro léxico reportado: caractere não reconhecido (ex.: `@`).

Como visualizar os logs rapidamente (PowerShell)
```powershell
Get-Content logs\programa.log -Tail 200
Get-Content logs\erro_semantico.log -Tail 200
Get-Content logs\erro_sintatico.log -Tail 200
Get-Content logs\erro_lexico.log -Tail 200
```

Executar todos os testes e (re)gerar os logs
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\run_tests.ps1
```

Notas importantes
- Os logs estão em UTF-16; use um editor que suporte esse encoding (Notepad/VS Code).
- `out.tac` é sobrescrito a cada execução bem-sucedida; abra-o com `notepad out.tac`.

Arquivo criado automaticamente. Se quiser, posso extrair trechos específicos dos logs e colocá-los neste resumo com citações de linhas.```