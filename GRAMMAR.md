# Gramática (EBNF) — Linguagem do Compilador Didático

programa    ::= { declaracao }

declaracao  ::= declaracao_variavel | comando | token_especial_isolado

declaracao_variavel ::= tipo IDENTIFICADOR [ '=' expressao ] ';'

tipo        ::= 'int' | 'float' | 'bool' | 'string'

comando     ::= comando_if | comando_while | comando_atribuicao | comando_print | comando_return

comando_if  ::= 'if' '(' expressao ')' bloco [ 'else' bloco ]

comando_while ::= 'while' '(' expressao ')' bloco

comando_atribuicao ::= IDENTIFICADOR '=' expressao ';'

comando_print ::= 'print' '(' expressao ')' ';'

comando_return ::= 'return' expressao ';'

bloco       ::= '{' { declaracao } '}'

expressao   ::= expressao ('+'|'-') expressao
             | expressao ('*'|'/'|'%') expressao
             | expressao ('=='|'!='|'<'|'>'|'<='|'>=') expressao
             | expressao ('&&'|'||') expressao
             | '!' expressao
             | '(' expressao ')'
             | IDENTIFICADOR
             | LIT_INT | LIT_FLOAT | LIT_STRING | LIT_TRUE | LIT_FALSE

token_especial_isolado ::= LIT_CPF | LIT_CNPJ | LIT_EMAIL | LIT_DATA | LIT_HORA | LIT_TEL | LIT_CEP | LIT_HEX | LIT_RG | LIT_MOEDA | LIT_URL | LIT_IP | LIT_PERCENT

/* Observações
- A gramática é deliberadamente simples e compatível com as regras implementadas em `sintatico.y`.
- Operadores seguem precedência (aritmética > relacional > lógico) e associatividade implementada no parser.
*/
