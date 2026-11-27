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
            value: 2
        },
        right: {
            type: "number",
            value: 3
        },
    },
    { //Add Test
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
    },
    { //Variable Test
        type: "lessThanOrEqual",
        left: {
            type: "add",
            left: { type: "variable", name: "score" },
            right: { type: "number", value: 2 }
        },
        right: { type: "number", value: 10 }
    },
    { //mult Test
        type: "lessThanOrEqual",
        left: {
            type: "number",
            value: 30
        },
        right: {
            type: "multiply",
            left: { type: "number", value: 3 },
            right: { type: "number", value: 5 }
        }
    },
    { //Negate Test
        type: "lessThanOrEqual",
        left: {
            type: "number",
            value: 3
        },
        right: {
            type: "negate",
            operand: { type: "number", value: 30 }
        }
    },
    { //Divide Test
        type: "lessThanOrEqual",
        left: { type: "number", value: 3 },
        right: {
            type: "divide",
            left: { type: "number", value: 10 },
            right: { type: "number", value: 2 }
        }
    },
    { //Subtract Test
        type: "lessThanOrEqual",
        left: { type: "number", value: 3 },
        right: {
            type: "subtract",
            left: { type: "number", value: 8 },
            right: { type: "number", value: 5 }
        }
    },
    { //Greater Than Or Equal Test
        type: "greaterThanOrEqual",
        left: { type: "number", value: 5 },
        right: { type: "number", value: 5 }
    },
    { //Greater Than Test
        type: "greaterThan",
        left: { type: "number", value: 6 },
        right: { type: "number", value: 5 }
    },
    { //Less Than Test
        type: "lessThan",
        left: { type: "number", value: 4 },
        right: { type: "number", value: 5 }
    },
    { //Equal Test
        type: "equal",
        left: { type: "number", value: 5 },
        right: { type: "number", value: 5 }
    }
]

for (let i = 0; i < constraints1.length; i++) {
    const result = evaluateConstraints([constraints1[i]], {
        X: [1, 0, 1, 0, 1],
        weights: [4, 5, 6, 7, 1],
        capacity: 20
    });
    console.log(`Evaluation result for iteration ${i + 1}: ${result}`);
}

const candidate = [1, 0, 1, 0, 1];
const weights = [4, 5, 6, 7, 1];
const capacity = 10;
let sum = 0;

console.log("\nSum walkthrough:");
for (let i = 0; i < candidate.length; i++) {
    const product = candidate[i] * weights[i];
    sum += product;
    console.log(`i=${i}: X[i]=${candidate[i]}, weights[i]=${weights[i]}, product=${product}, running sum=${sum}`);
}

const sumResult = evaluateConstraints(constraints1, { X: candidate, weights, capacity });
console.log(`Sum total ${sum} <= capacity ${capacity}: ${sum <= capacity}`);
console.log(`Evaluator result: ${sumResult}`);
