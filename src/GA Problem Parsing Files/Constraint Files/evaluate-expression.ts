import type { Expression } from "./parse-constraints";

export type EvaluationVariables = Record<string, number | number[]>;
export type EvaluationResult = boolean | number | number[];

export function evaluateExpression(
    expression: Expression,
    variables: EvaluationVariables
): EvaluationResult {
    if (expression.type === "number") {
        return expression.value;
    }

    if (expression.type === "variable") {
        const value = variables[expression.name];
        if (value === undefined) {
            throw new Error(`Variable "${expression.name}" was not provided`);
        }
        return value;
    }

    if (expression.type === "index") {
        const collection = evaluateExpression(expression.collection, variables);
        if (!Array.isArray(collection)) {
            throw new Error("An index expression must refer to an array");
        }

        const index = evaluateNumericExpression(expression.index, variables);
        if (!Number.isInteger(index) || index < 0 || index >= collection.length) {
            throw new Error(`Array index ${index} is out of range`);
        }
        return collection[index];
    }

    if (expression.type === "call") {
        if (expression.name.toLowerCase() !== "sum") {
            throw new Error(`Function "${expression.name}" is not implemented yet`);
        }

        const candidate = variables.X;
        if (!Array.isArray(candidate)) {
            throw new Error('Sum requires the current candidate array in variable "X"');
        }

        let total = 0;
        for (let i = 0; i < candidate.length; i++) {
            total += evaluateNumericExpression(expression.argument, { ...variables, i });
        }
        return total;
    }

    if (expression.type === "negate") {
        return -evaluateNumericExpression(expression.operand, variables);
    }

    if (expression.type === "add") {
        return evaluateNumericExpression(expression.left, variables) + evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "multiply") {
        return evaluateNumericExpression(expression.left, variables) * evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "divide") {
        return evaluateNumericExpression(expression.left, variables) / evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "subtract") {
        return evaluateNumericExpression(expression.left, variables) - evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "greaterThanOrEqual") {
        return evaluateNumericExpression(expression.left, variables) >= evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "greaterThan") {
        return evaluateNumericExpression(expression.left, variables) > evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "lessThan") {
        return evaluateNumericExpression(expression.left, variables) < evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "equal") {
        return evaluateNumericExpression(expression.left, variables) === evaluateNumericExpression(expression.right, variables);
    }

    if (expression.type === "lessThanOrEqual") {
        return evaluateNumericExpression(expression.left, variables) <= evaluateNumericExpression(expression.right, variables);
    }

    throw new Error(`Evaluation for expression type "${expression.type}" is not implemented yet`);
}

/** Evaluates an expression that is expected to produce a numeric value, such as an objective. */
export function evaluateNumericExpression(
    expression: Expression,
    variables: EvaluationVariables
): number {
    const result = evaluateExpression(expression, variables);
    if (typeof result !== "number") {
        throw new Error("Expected a numeric expression");
    }
    return result;
}
