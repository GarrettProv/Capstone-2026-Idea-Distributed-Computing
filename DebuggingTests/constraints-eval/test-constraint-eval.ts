import { evaluateConstraints } from "../../src/GA Problem Parsing Files/Constraint Files/evaluate-constraints";
import type { Expression } from "../../src/GA Problem Parsing Files/Constraint Files/parse-constraints";

const constraints1: Expression[] = [
    {
        type: "lessThanOrEqual",
        left: {
            type: "call",
            name: "Sum",
            argument: {
            type: "multiply",
            left: {
                type: "index",
                collection: { type: "variable", name: "X" },
                index: { type: "variable", name: "i" }
            },
            right: {
                type: "index",
                collection: { type: "variable", name: "weights" },
                index: { type: "variable", name: "i" }
            }
            }
        },
        right: { type: "variable", name: "capacity" }
    }
]

const constraints2: Expression[] = [
    {
        type: "lessThanOrEqual",
        left: {
            type: "number",
            value: 3
        },
        right: {
            type: "add",
            left: { type: "number", value: 3 },
            right: { type: "number", value: 5 }
        }
    }
]

for (let i = 0; i < constraints2.length; i++) {
    const result = evaluateConstraints([constraints2[i]]);
    console.log(`Evaluation result for iteration ${i + 1}: ${result}`);
}
