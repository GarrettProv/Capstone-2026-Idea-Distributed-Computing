// Takes inputs from the parsed constraints and evaluates them
import type { Expression } from "./parse-constraints";

// All constraints must evaluate to true for the candidate to be valid.
export function evaluateConstraints(constraints: Expression[]): boolean {
    return constraints.every(constraint => {
        const result = evaluateExpression(constraint);
        if (typeof result !== "boolean") {
            throw new Error("A constraint must evaluate to true or false");
        }
        return result;
    });
}

function evaluateExpression(expression: Expression): boolean | number {
    if (expression.type === "number") {
        return expression.value;
    }

    if (expression.type === "add") {
        return evaluateNumber(expression.left) + evaluateNumber(expression.right);
    }

    if (expression.type === "lessThanOrEqual") {
        return evaluateNumber(expression.left) <= evaluateNumber(expression.right);
    }

    throw new Error(`Evaluation for expression type "${expression.type}" is not implemented yet`);
}

function evaluateNumber(expression: Expression): number {
    const result = evaluateExpression(expression);
    if (typeof result !== "number") {
        throw new Error("Expected a numeric expression");
    }
    return result;
}


