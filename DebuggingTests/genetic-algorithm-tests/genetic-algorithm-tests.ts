import { createInitialVectorPopulation, runVectorGeneticAlgorithm, type GeneticProblem } from "../../src/genetic-algorithm";
import { parseConstraints } from "../../src/GA Problem Parsing Files/Constraint Files/parse-constraints";

const genetic_problem: GeneticProblem = {
  data: {
    weights: [4, 5, 6, 7, 1],
    values: [20, 8, 13, 2, 1],
    capacity: 10
  },
  settings: {
    populationSize: 10,
    maxGenerations: 100,
    mutationRate: 0.1,
    maxGenerationAttempts: 100
  },
  candidate: {
    representation: {
      type: "vector",
      length: 5,
      elementType: "integer",
      domain: [0, 1]
    }
  },
  constraints: ["Sum(X[i] * weights[i]) <= capacity"],
  objectives: {
    direction: "max",
    evaluation: "Sum(X[i] * values[i])"
  }
};

const constraints = parseConstraints(genetic_problem.constraints);
const population = createInitialVectorPopulation(genetic_problem, constraints);

console.log("Initial population:");
console.log(population);

const result = runVectorGeneticAlgorithm(genetic_problem, constraints);
console.log("\nBest candidate after generations:");
console.log(result.candidate);
console.log("Fitness:", result.fitness);
