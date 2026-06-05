#pragma once
#include "ast.h"

class Interpreter {
public:
    Interpreter();
    void execute(ProgramNode* program);
};
