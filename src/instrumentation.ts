export async function register() {
  // The Hedera SDK and the worker only run in the Node.js server runtime.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startWorker } = await import("./lib/agent/worker");
    startWorker();
  }
}
