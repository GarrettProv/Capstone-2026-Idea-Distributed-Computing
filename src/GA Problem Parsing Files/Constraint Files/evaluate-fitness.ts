import { evaluateNumericExpression, type EvaluationVariables } from "./evaluate-expression";
import type { Expression } from "./parse-constraints";

export function evaluateFitness(
    objective: Expression,
    candidate: number[],
    data: EvaluationVariables
): number {
    return evaluateNumericExpression(objective, { ...data, X: candidate });
}
