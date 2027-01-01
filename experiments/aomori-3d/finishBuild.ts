/** Direct loads and a player arriving early finish the same build without restarting it. */
export function finishBuild<T>(steps: Generator<void, T>): T {
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}
