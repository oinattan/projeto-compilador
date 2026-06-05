#include "interpreter.h"
#include <variant>
#include <unordered_map>
#include <string>
#include <iostream>

using Value = std::variant<int, float, bool, std::string>;

static std::string valueToString(const Value& v) {
    if (std::holds_alternative<int>(v)) return std::to_string(std::get<int>(v));
    if (std::holds_alternative<float>(v)) return std::to_string(std::get<float>(v));
    if (std::holds_alternative<bool>(v)) return (std::get<bool>(v) ? "true" : "false");
    return std::get<std::string>(v);
}

class Runtime {
public:
    std::vector<std::unordered_map<std::string, Value>> envStack;
    bool running = true;

    Runtime() { pushScope(); }

    void pushScope() { envStack.emplace_back(); }
    void popScope() { if (!envStack.empty()) envStack.pop_back(); }

    void declareVar(const std::string& name, const Value& v) { envStack.back()[name] = v; }

    bool exists(const std::string& name) {
        for (auto it = envStack.rbegin(); it != envStack.rend(); ++it) {
            if (it->find(name) != it->end()) return true;
        }
        return false;
    }

    Value getVar(const std::string& name) {
        for (auto it = envStack.rbegin(); it != envStack.rend(); ++it) {
            auto f = it->find(name);
            if (f != it->end()) return f->second;
        }
        return Value(0);
    }

    void setVar(const std::string& name, const Value& v) {
        for (auto it = envStack.rbegin(); it != envStack.rend(); ++it) {
            auto f = it->find(name);
            if (f != it->end()) { (*it)[name] = v; return; }
        }
        // if not found, set in current scope
        envStack.back()[name] = v;
    }
};

Interpreter::Interpreter() {}

static Value evalExpr(Runtime& rt, Expr* e);

static Value evalLiteral(Expr* e) {
    if (auto li = dynamic_cast<LiteralIntExpr*>(e)) return Value(li->value);
    if (auto lf = dynamic_cast<LiteralFloatExpr*>(e)) return Value(lf->value);
    if (auto lb = dynamic_cast<LiteralBoolExpr*>(e)) return Value(lb->value);
    if (auto ls = dynamic_cast<LiteralStringExpr*>(e)) return Value(ls->value);
    return Value(0);
}

static Value toFloatIfNeeded(const Value& v) {
    if (std::holds_alternative<int>(v)) return Value((float)std::get<int>(v));
    return v;
}

static Value evalBinary(Runtime& rt, BinaryExpr* be) {
    Value L = evalExpr(rt, be->left);
    Value R = evalExpr(rt, be->right);

    switch (be->op) {
        case Operator::ADD:
        case Operator::SUB:
        case Operator::MUL:
        case Operator::DIV: {
            bool Lnum = std::holds_alternative<int>(L) || std::holds_alternative<float>(L);
            bool Rnum = std::holds_alternative<int>(R) || std::holds_alternative<float>(R);
            if (!Lnum || !Rnum) {
                std::cerr << "  ERRO RUNTIME: operacao aritmetica com tipos invalidos\n";
                return Value(0);
            }
            bool isFloat = std::holds_alternative<float>(L) || std::holds_alternative<float>(R);
            float lv = std::holds_alternative<int>(L) ? (float)std::get<int>(L) : std::get<float>(L);
            float rv = std::holds_alternative<int>(R) ? (float)std::get<int>(R) : std::get<float>(R);
            float res = 0;
            if (be->op == Operator::ADD) res = lv + rv;
            if (be->op == Operator::SUB) res = lv - rv;
            if (be->op == Operator::MUL) res = lv * rv;
            if (be->op == Operator::DIV) res = lv / rv;
            return isFloat ? Value(res) : Value((int)res);
        }
        case Operator::EQ: {
            return Value(valueToString(L) == valueToString(R));
        }
        case Operator::NEQ: return Value(valueToString(L) != valueToString(R));
        case Operator::LT: {
            bool Lnum = std::holds_alternative<int>(L) || std::holds_alternative<float>(L);
            bool Rnum = std::holds_alternative<int>(R) || std::holds_alternative<float>(R);
            if (!Lnum || !Rnum) {
                std::cerr << "  ERRO RUNTIME: comparacao com tipos invalidos\n";
                return Value(false);
            }
            float lv = std::holds_alternative<int>(L) ? (float)std::get<int>(L) : std::get<float>(L);
            float rv = std::holds_alternative<int>(R) ? (float)std::get<int>(R) : std::get<float>(R);
            return Value(lv < rv);
        }
        case Operator::GT: {
            bool Lnum = std::holds_alternative<int>(L) || std::holds_alternative<float>(L);
            bool Rnum = std::holds_alternative<int>(R) || std::holds_alternative<float>(R);
            if (!Lnum || !Rnum) {
                std::cerr << "  ERRO RUNTIME: comparacao com tipos invalidos\n";
                return Value(false);
            }
            float lv = std::holds_alternative<int>(L) ? (float)std::get<int>(L) : std::get<float>(L);
            float rv = std::holds_alternative<int>(R) ? (float)std::get<int>(R) : std::get<float>(R);
            return Value(lv > rv);
        }
        case Operator::LE: {
            bool Lnum = std::holds_alternative<int>(L) || std::holds_alternative<float>(L);
            bool Rnum = std::holds_alternative<int>(R) || std::holds_alternative<float>(R);
            if (!Lnum || !Rnum) {
                std::cerr << "  ERRO RUNTIME: comparacao com tipos invalidos\n";
                return Value(false);
            }
            float lv = std::holds_alternative<int>(L) ? (float)std::get<int>(L) : std::get<float>(L);
            float rv = std::holds_alternative<int>(R) ? (float)std::get<int>(R) : std::get<float>(R);
            return Value(lv <= rv);
        }
        case Operator::GE: {
            bool Lnum = std::holds_alternative<int>(L) || std::holds_alternative<float>(L);
            bool Rnum = std::holds_alternative<int>(R) || std::holds_alternative<float>(R);
            if (!Lnum || !Rnum) {
                std::cerr << "  ERRO RUNTIME: comparacao com tipos invalidos\n";
                return Value(false);
            }
            float lv = std::holds_alternative<int>(L) ? (float)std::get<int>(L) : std::get<float>(L);
            float rv = std::holds_alternative<int>(R) ? (float)std::get<int>(R) : std::get<float>(R);
            return Value(lv >= rv);
        }
        case Operator::AND: {
            bool lv = std::holds_alternative<bool>(L) ? std::get<bool>(L) : (valueToString(L) != "0");
            bool rv = std::holds_alternative<bool>(R) ? std::get<bool>(R) : (valueToString(R) != "0");
            return Value(lv && rv);
        }
        case Operator::OR: {
            bool lv = std::holds_alternative<bool>(L) ? std::get<bool>(L) : (valueToString(L) != "0");
            bool rv = std::holds_alternative<bool>(R) ? std::get<bool>(R) : (valueToString(R) != "0");
            return Value(lv || rv);
        }
        default:
            return Value(0);
    }
}

static Value evalUnary(Runtime& rt, UnaryExpr* ue) {
    Value R = evalExpr(rt, ue->right);
    if (ue->op == Operator::NOT) {
        bool rv = std::holds_alternative<bool>(R) ? std::get<bool>(R) : (valueToString(R) != "0");
        return Value(!rv);
    }
    return R;
}

static Value evalExpr(Runtime& rt, Expr* e) {
    if (!e) return Value(0);
    if (auto li = dynamic_cast<LiteralIntExpr*>(e)) return Value(li->value);
    if (auto lf = dynamic_cast<LiteralFloatExpr*>(e)) return Value(lf->value);
    if (auto lb = dynamic_cast<LiteralBoolExpr*>(e)) return Value(lb->value);
    if (auto ls = dynamic_cast<LiteralStringExpr*>(e)) return Value(ls->value);
    if (auto id = dynamic_cast<IdentifierExpr*>(e)) {
        if (!rt.exists(id->name)) {
            std::cerr << "  ERRO RUNTIME: variavel nao declarada '" << id->name << "'\n";
            return Value(0);
        }
        return rt.getVar(id->name);
    }
    if (auto be = dynamic_cast<BinaryExpr*>(e)) return evalBinary(rt, be);
    if (auto ue = dynamic_cast<UnaryExpr*>(e)) return evalUnary(rt, ue);
    return Value(0);
}

static void execStmt(Runtime& rt, Stmt* s);

static void execBlock(Runtime& rt, BlockStmt* b) {
    for (auto st : b->statements) {
        if (!rt.running) return;
        execStmt(rt, st);
    }
}

static void execStmt(Runtime& rt, Stmt* s) {
    if (!s) return;
    if (auto vd = dynamic_cast<VarDeclStmt*>(s)) {
        Value v;
        if (vd->expr) v = evalExpr(rt, vd->expr);
        else {
            if (vd->varType == DataType::INT) v = Value(0);
            else if (vd->varType == DataType::FLOAT) v = Value(0.0f);
            else if (vd->varType == DataType::BOOL) v = Value(false);
            else v = Value(std::string());
        }
        rt.declareVar(vd->name, v);
        return;
    }
    if (auto as = dynamic_cast<AssignStmt*>(s)) {
        Value v = evalExpr(rt, as->expr);
        rt.setVar(as->name, v);
        return;
    }
    if (auto ps = dynamic_cast<PrintStmt*>(s)) {
        Value v = evalExpr(rt, ps->expr);
        std::cout << valueToString(v) << std::endl;
        return;
    }
    if (auto ifs = dynamic_cast<IfStmt*>(s)) {
        Value cond = evalExpr(rt, ifs->condition);
        bool c = std::holds_alternative<bool>(cond) ? std::get<bool>(cond) : (valueToString(cond) != "0");
        if (c) {
            rt.pushScope();
            execBlock(rt, dynamic_cast<BlockStmt*>(ifs->thenBlock));
            rt.popScope();
        } else if (ifs->elseBlock) {
            rt.pushScope();
            execBlock(rt, dynamic_cast<BlockStmt*>(ifs->elseBlock));
            rt.popScope();
        }
        return;
    }
    if (auto ws = dynamic_cast<WhileStmt*>(s)) {
        while (true) {
            Value cond = evalExpr(rt, ws->condition);
            bool c = std::holds_alternative<bool>(cond) ? std::get<bool>(cond) : (valueToString(cond) != "0");
            if (!c) break;
            rt.pushScope();
            execBlock(rt, dynamic_cast<BlockStmt*>(ws->block));
            rt.popScope();
            if (!rt.running) break;
        }
        return;
    }
    if (auto bs = dynamic_cast<BlockStmt*>(s)) {
        rt.pushScope();
        execBlock(rt, bs);
        rt.popScope();
        return;
    }
    if (auto rs = dynamic_cast<ReturnStmt*>(s)) {
        // simple: evaluate and stop
        evalExpr(rt, rs->expr);
        rt.running = false;
        return;
    }
}

void Interpreter::execute(ProgramNode* program) {
    Runtime rt;
    for (auto s : program->statements) {
        if (!rt.running) break;
        execStmt(rt, s);
    }
}
