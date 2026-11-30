
import { evaluateConstraints } from "./GA Problem Parsing Files/Constraint Files/evaluate-constraints";
import { evaluateFitness } from "./GA Problem Parsing Files/Constraint Files/evaluate-fitness";
import { parseConstraints, type Expression } from "./GA Problem Parsing Files/Constraint Files/parse-constraints";

// Each representation has its own shape. Add a new variant here when its
// candidate format and genetic operators are ready to be implemented.
export type VectorRepresentation = {
    type: "vector",
    length: number,
    elementType: "integer" | "real",
    domain: [number, number]
}

export type PermutationRepresentation = {
    type: "permutation",
    elements: (string | number)[]
}

export type Representation = VectorRepresentation | PermutationRepresentation

export type Candidate = {
    representation: Representation
}

export type Objectives = {
    direction: "max" | "min",
    evaluation: string
}

export type GeneticAlgorithmSettings = {
    populationSize: number,
    maxGenerations: number,
    mutationRate: number, // Probability from 0 to 1
    maxGenerationAttempts: number, // Stop if it is too hard to generate valid candidates
    exchangeRate?: number // Generations between island exchanges. Defaults to 3.
}

export type GeneticProblem = {
    data: Record<string, number | number[]>,
    settings: GeneticAlgorithmSettings,
    candidate: Candidate,
    constraints: string[],
    objectives: Objectives
}

export type VectorGeneticResult = { candidate: number[]; fitness: number };

// Type guard for VectorRepresentation
export function isVectorRepresentation(
    representation: Representation
): representation is VectorRepresentation {
    return representation.type === "vector";
}

// Type guard for PermutationRepresentation
export function isPermutationRepresentation(
    representation: Representation
): representation is PermutationRepresentation {
    return representation.type === "permutation";
}

// function tocreate candidates that satisfy the parsed constraints.
export function createInitialVectorPopulation(
    problem: GeneticProblem,
    constraints: Expression[]
): number[][] {
    const representation = problem.candidate.representation;
    if (!isVectorRepresentation(representation)) {
        throw new Error(" population generation currently supports vector candidates only");
    }

    const population: number[][] = [];
    for (let candidateIndex = 0; candidateIndex < problem.settings.populationSize; candidateIndex++) {
        let candidate: number[] | undefined;

        for (let attempt = 0; attempt < problem.settings.maxGenerationAttempts; attempt++) {
            const [min, max] = representation.domain;
            const values = Array.from({ length: representation.length }, () =>
                representation.elementType === "integer"
                    ? Math.floor(Math.random() * (max - min + 1)) + min
                    : Math.random() * (max - min) + min
            );

            if (evaluateConstraints(constraints, { ...problem.data, X: values })) {
                candidate = values;
                break;
            }
        }

        if (!candidate) {
            throw new Error(`Could not generate a valid candidate after ${problem.settings.maxGenerationAttempts} attempts`);
        }
        population.push(candidate);
    }

    // TODO: Score candidates, select parents, and create later generations.
    return population;
}

// One vector generation using the selection, elitism, crossover, and mutation
// pattern from the OneMax GA. Objective parsing/scoring is supplied for now.
export function beginVectorGeneration(
    problem: GeneticProblem,
    population: number[][],
    constraints: Expression[],
    scoreCandidate: (candidate: number[]) => number
): number[][] {
    const representation = problem.candidate.representation;
    if (!isVectorRepresentation(representation)) {
        throw new Error("Generation currently supports vector candidates only");
    }

    const rankedPopulation = population
        .map(candidate => ({ candidate, fitness: scoreCandidate(candidate) }))
        .sort((a, b) => problem.objectives.direction === "max"
            ? b.fitness - a.fitness
            : a.fitness - b.fitness);

    const nextGeneration = [rankedPopulation[0].candidate]; // Keep the best candidate.
    const [min, max] = representation.domain;

    while (nextGeneration.length < problem.settings.populationSize) {
        let child: number[] | undefined;

        for (let attempt = 0; attempt < problem.settings.maxGenerationAttempts; attempt++) {
            const parent1 = selectVectorParent(rankedPopulation, 0.8).candidate;
            const parent2 = selectVectorParent(rankedPopulation, 0).candidate;

            child = parent1.map((gene, index) => {
                let childGene = Math.random() < 0.5 ? gene : parent2[index];
                if (Math.random() < problem.settings.mutationRate) {
                    childGene = representation.elementType === "integer"
                        ? Math.floor(Math.random() * (max - min + 1)) + min
                        : Math.random() * (max - min) + min;
                }
                return childGene;
            });

            if (evaluateConstraints(constraints, { ...problem.data, X: child })) {
                break;
            }
            child = undefined;
        }

        if (!child) {
            throw new Error(`Could not create a valid child after ${problem.settings.maxGenerationAttempts} attempts`);
        }
        nextGeneration.push(child);
    }

    return nextGeneration;
}

function selectVectorParent(
    rankedPopulation: { candidate: number[]; fitness: number }[],
    topFraction: number
): { candidate: number[]; fitness: number } {
    const eligibleCount = Math.max(1, Math.ceil(rankedPopulation.length * (1 - topFraction)));
    return rankedPopulation[Math.floor(Math.random() * eligibleCount)];
}

export function runVectorGeneticAlgorithm(
    problem: GeneticProblem,
    constraints: Expression[]
): VectorGeneticResult {
    const generations = runVectorGenerations(problem, constraints);
    let step = generations.next();
    while (!step.done) {
        step = generations.next();
    }
    return step.value;
}

// Islands can pause here and pass in a candidate before the next generation.
export function* runVectorGenerations(
    problem: GeneticProblem,
    constraints: Expression[]
): Generator<{ completedGenerations: number; bestCandidate: number[] }, VectorGeneticResult, number[] | undefined> {
    const { populationSize, maxGenerations, maxGenerationAttempts } = problem.settings;
    if (!Number.isSafeInteger(populationSize) || populationSize < 1 ||
        !Number.isSafeInteger(maxGenerations) || maxGenerations < 0 ||
        !Number.isSafeInteger(maxGenerationAttempts) || maxGenerationAttempts < 1) {
        throw new Error("Expected a positive population size and attempt limit, and a nonnegative generation count");
    }

    const objective = parseConstraints([problem.objectives.evaluation])[0];
    const scoreCandidate = (candidate: number[]): number => {
        const fitness = evaluateFitness(objective, candidate, problem.data);
        if (!Number.isFinite(fitness)) {
            throw new Error("The objective must produce a finite fitness score");
        }
        return fitness;
    };

    let population = createInitialVectorPopulation(problem, constraints);
    let bestCandidate = population[0];
    let bestFitness = scoreCandidate(bestCandidate);

    for (let generation = 0; generation <= maxGenerations; generation++) {
        if (generation > 0) {
            const incoming = yield { completedGenerations: generation - 1, bestCandidate };
            if (incoming) {
                let weakestIndex = 0;
                let weakestFitness = scoreCandidate(population[0]);
                for (let i = 1; i < population.length; i++) {
                    const fitness = scoreCandidate(population[i]);
                    const isWeaker = problem.objectives.direction === "max"
                        ? fitness < weakestFitness
                        : fitness > weakestFitness;
                    if (isWeaker) {
                        weakestFitness = fitness;
                        weakestIndex = i;
                    }
                }
                population[weakestIndex] = incoming;
            }
            population = beginVectorGeneration(problem, population, constraints, scoreCandidate);
        }

        for (const candidate of population) {
            const fitness = scoreCandidate(candidate);
            const isBetter = problem.objectives.direction === "max"
                ? fitness > bestFitness
                : fitness < bestFitness;
            if (isBetter) {
                bestCandidate = candidate;
                bestFitness = fitness;
            }
        }
    }

    return { candidate: bestCandidate, fitness: bestFitness };
}

/* Example problem description:
{
    data: {
        weights: [4,5,6,7,1]
        values: [20, 8, 13, 2, 1]
        capacity: 20
    }
    settings: {
        populationSize: 50,
        maxGenerations: 100,
        mutationRate: 0.1,
        maxGenerationAttempts: 1000
    }
    candidate: {
        representation: {
            type: "vector",
            length: 5,
            elementType: "integer",
            domain: [0, 1]
        }
    }
    constraints: [
        "Sum(X[i] * weights[i]) <= capacity" this means sum of all canadites is in the capacity
    ]
    objectives: {
        direction: max
        evaluation: "Sum(X[i] * values[i])"
    }
}
*/
