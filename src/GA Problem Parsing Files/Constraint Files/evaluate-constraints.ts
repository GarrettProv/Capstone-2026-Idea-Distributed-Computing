// Checks that every parsed constraint evaluates to true.
import { evaluateExpression, type EvaluationVariables } from "./evaluate-expression";
import type { Expression } from "./parse-constraints";

export function evaluateConstraints(
    constraints: Expression[],
    variables: EvaluationVariables = {}
): boolean {
    return constraints.every(constraint => {
        const result = evaluateExpression(constraint, variables);
        if (typeof result !== "boolean") {
            throw new Error("A constraint must evaluate to true or false");
        }
        return result;
    });
}
