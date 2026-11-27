// Takes inputs from the parsed constraints and evaluates them
import type { Expression } from "./parse-constraints";

type VariableValues = Record<string, number | number[]>;

// All constraints must evaluate to true for the candidate to be valid.
export function evaluateConstraints(
    constraints: Expression[],
    variables: VariableValues = {}
): boolean {
    return constraints.every(constraint => {
        const result = evaluateExpression(constraint, variables);
        if (typeof result !== "boolean") {
            throw new Error("A constraint must evaluate to true or false");
        }
        return result;
    });
}

function evaluateExpression(expression: Expression, variables: VariableValues): boolean | number | number[] {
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

        const index = evaluateNumber(expression.index, variables);
        if (!Number.isInteger(index) || index < 0 || index >= collection.length) {
            throw new Error(`Array index ${index} is out of range`);
        }
        return collection[index];
    }

    if (expression.type === "call") {
        if (expression.name.toLowerCase() !== "sum") {
            throw new Error(`Function "${expression.name}" is not implemented yet`);
        }

        const candidate = variables.X; //At this point i will reserve X to be the current candidate that is being checked
        if (!Array.isArray(candidate)) {
            throw new Error('Sum requires the current candidate array in variable "X"');
        }

        let total = 0;
        for (let i = 0; i < candidate.length; i++) {
            total += evaluateNumber(expression.argument, { ...variables, i });
        }
        return total;
    }

    if (expression.type === "negate") {
        return -evaluateNumber(expression.operand, variables);
    }

    if (expression.type === "add") {
        return evaluateNumber(expression.left, variables) + evaluateNumber(expression.right, variables);
    }

    if (expression.type === "multiply") {
        return evaluateNumber(expression.left, variables) * evaluateNumber(expression.right, variables);
    }

    if(expression.type === "divide") {
        return evaluateNumber(expression.left, variables) / evaluateNumber(expression.right, variables);
    }

    if(expression.type === "subtract") {
        return evaluateNumber(expression.left, variables) - evaluateNumber(expression.right, variables);
    }

    if(expression.type === "greaterThanOrEqual") {
        return evaluateNumber(expression.left, variables) >= evaluateNumber(expression.right, variables);
    }

    if(expression.type === "greaterThan") {
        return evaluateNumber(expression.left, variables) > evaluateNumber(expression.right, variables);
    }

    if(expression.type === "lessThan") {
        return evaluateNumber(expression.left, variables) < evaluateNumber(expression.right, variables);
    }

    if(expression.type === "equal") {
        return evaluateNumber(expression.left, variables) === evaluateNumber(expression.right, variables);
    }

    if (expression.type === "lessThanOrEqual") {
        return evaluateNumber(expression.left, variables) <= evaluateNumber(expression.right, variables);
    }


    throw new Error(`Evaluation for expression type "${expression.type}" is not implemented yet`);
}

function evaluateNumber(expression: Expression, variables: VariableValues): number {
    const result = evaluateExpression(expression, variables);
    if (typeof result !== "number") {
        throw new Error("Expected a numeric expression");
    }
    return result;
}


