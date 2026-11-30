import { createConnection } from "node:net";
import { setImmediate as yieldToEvents } from "node:timers/promises";
import { parseConstraints } from "./GA Problem Parsing Files/Constraint Files/parse-constraints";
import { runVectorGenerations, type GeneticProblem, type VectorGeneticResult } from "./genetic-algorithm";

const workerId = process.argv[2] ?? "island-1";
const jobsQueue: any[] = [];
let currentJobId: string | null = null;

let heartbeat = true; //Debug Flag to sim failures

let waitingForExchange:
    | {
        jobId: string;
        exchangeRound: number;
        fallbackCandidate: number[];
        resolve: (candidate: number[]) => void;
      }
    | undefined;

const socket = createConnection(
    {
        host: "127.0.0.1",
        port: 3000
    },
    () => {
        console.log("Connected to coordinator");

        const registerMessage = {
            type: "REGISTER",
            workerId: workerId,
            workerType: "island"
        };

        socket.write(
            JSON.stringify(registerMessage) + "\n"
        );

        const HEARTBEAT_INTERVAL_MS: number = 5000;

        sendHeartbeat();

        setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);


    }
);


let buffer = "";
socket.on("data", (data) => { //Get any data from coordinator
    console.log(
        "Message from coordinator:",
        data.toString().trim()

       
    ); 
    // TCP gives us bytes, so turn them into text
    buffer += data.toString();

    // Each Atlas message will end with a newline
    let newlineIndex;

    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (line.trim() === "") {
            continue;
        }

        const message = JSON.parse(line); // Get the connection message

        if(message.type === "RUN_JOB") {
            console.log(`Received job: ${message.jobId}`);
            jobsQueue.push(message);
            sendHeartbeat();
            startNextJob();
        }

        if (message.type === "BEST_CANDIDATE_EXCHANGE" && waitingForExchange) {
            if (message.jobId === waitingForExchange.jobId &&
                message.exchangeRound === waitingForExchange.exchangeRound) {
                const { fallbackCandidate, resolve } = waitingForExchange;
                const candidate = message.newBestCandidate;
                if (Array.isArray(candidate) && candidate.length === fallbackCandidate.length &&
                    candidate.every(gene => typeof gene === "number" && Number.isFinite(gene))) {
                    resolve(candidate);
                } else {
                    resolve(fallbackCandidate);
                }
                waitingForExchange = undefined;
            }
        }

        if (message.type === "EXCHANGE_CANCELLED" && waitingForExchange &&
            message.jobId === waitingForExchange.jobId &&
            message.exchangeRound === waitingForExchange.exchangeRound) {
            waitingForExchange.resolve(waitingForExchange.fallbackCandidate);
            waitingForExchange = undefined;
        }

        if (message.type === "DISCONNECT") {
            console.log(`Received disconnect message from coordinator: ${message.reason}`);
            socket.end();
        }

        if(message.type === "GROUP_JOB_COMPLETED"){
            console.log(`Received group job completed message for job ${message.jobId}`);
            const queuedJobIndex = jobsQueue.findIndex(job => job.jobId === message.jobId);
            if (queuedJobIndex !== -1) {
                jobsQueue.splice(queuedJobIndex, 1);
            }

            if(currentJobId === message.jobId){
                console.log(`Group job ${message.jobId} completed. Stopping current job.`);
                currentJobId = null;
                if(waitingForExchange){
                    if (waitingForExchange?.jobId === message.jobId) {
                        waitingForExchange.resolve(waitingForExchange.fallbackCandidate);
                        waitingForExchange = undefined;
                    }
                }

            }
            socket.write(JSON.stringify({
                type: "JOB_CANCELLED",
                workerId,
                jobId: message.jobId
            }) + "\n");
            startNextJob();
            sendHeartbeat();
        }

    }


});

async function startNextJob(): Promise<void> {
    if (currentJobId !== null || jobsQueue.length === 0) {
        return;
    }

    const message = jobsQueue.shift();
    currentJobId = message.jobId;

    socket.write(JSON.stringify({
        type: "STARTING_JOB",
        workerId,
        jobId: message.jobId
    }) + "\n");

    let response: { result: VectorGeneticResult } | { error: string };
    try {
        if (message.kind !== "genetic_problem") {
            throw new Error(`Unsupported island job kind: ${message.kind}`);
        }

        const problem: GeneticProblem = message.input.problem;
        const exchangeRate = problem.settings.exchangeRate ?? 3;
        if (!Number.isSafeInteger(exchangeRate) || exchangeRate < 1) {
            throw new Error("exchangeRate must be a positive integer");
        }
        const constraints = parseConstraints(problem.constraints);
        const generations = runVectorGenerations(problem, constraints);
        let incoming: number[] | undefined;
        while (true) {
            await yieldToEvents();
            if (currentJobId !== message.jobId) return;

            const step = generations.next(incoming);
            if (step.done) {
                response = { result: step.value };
                break;
            }

            incoming = undefined;
            const { completedGenerations, bestCandidate } = step.value;
            if (message.groupJob && completedGenerations > 0 && completedGenerations % exchangeRate === 0) {
                const exchangeRound = completedGenerations / exchangeRate;
                console.log(`Offering candidate ${JSON.stringify(bestCandidate)} in exchange round ${exchangeRound}`);
                const candidate = await exchangeBestCandidate(
                    message.jobId, message.groupJobId, exchangeRound, bestCandidate
                );
                if (currentJobId !== message.jobId) return;
                if (candidate !== bestCandidate) incoming = candidate;
            }
        }
    } catch (error) {
        response = { error: error instanceof Error ? error.message : String(error) };
    }

    socket.write(JSON.stringify({
        type: "JOB_RESULT",
        workerId,
        jobId: message.jobId,
        ...response
    }) + "\n");

    currentJobId = null;
    sendHeartbeat();
    setImmediate(startNextJob);
}

function exchangeBestCandidate(
    jobId: string,
    groupJobId: string,
    exchangeRound: number,
    bestCandidate: number[]
): Promise<number[]> {
    return new Promise(resolve => {
        const timeout = setTimeout(() => {
            console.log("Timeout reached while waiting for exchanged candidate.");
            if (waitingForExchange?.jobId === jobId &&
                waitingForExchange.exchangeRound === exchangeRound) {
                waitingForExchange = undefined;
            }
            resolve(bestCandidate);
        }, 10_000);

        waitingForExchange = {
            jobId,
            exchangeRound,
            fallbackCandidate: bestCandidate,
            resolve: candidate => {
                clearTimeout(timeout);
                resolve(candidate);
            }
        };

        socket.write(JSON.stringify({
            type: "EXCHANGE_BEST_CANDIDATE",
            workerId,
            jobId,
            groupJobId,
            exchangeRound,
            bestCandidate
        }) + "\n");
    });
}


function sendHeartbeat(): void {
    const heartbeatMessage = {
        type: "HEARTBEAT",
        workerId,
        currentTime: new Date().toISOString(),
        currentAmountOfJobs: jobsQueue.length + (currentJobId === null ? 0 : 1),
        jobsQueueDebug: jobsQueue.map(job => job.jobId), // Debug information about the jobs in the queue
        currentJobId: currentJobId
    };

    console.log("Sent Heartbeat Message");
    if (heartbeat) {
        socket.write(JSON.stringify(heartbeatMessage) + "\n");
    }
}

socket.on("close", () => {
    console.log("Disconnected from coordinator");
});

socket.on("error", (error) => {
    console.log("Connection error:", error.message);
});
