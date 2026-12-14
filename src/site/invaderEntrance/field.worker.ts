import { computeField, type FieldArgs, type Grown } from './threads';

/* The grown threads come once per kind, with the warm-up. */
type Job = { kind: string; grown: Grown } | { id: number; kind: string; args: Omit<FieldArgs, 'grown'> };
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
};

const grownFor = new Map<string, Grown>();
scope.onmessage = ({ data }) => {
  if ('grown' in data) {
    grownFor.set(data.kind, data.grown);
    return;
  }
  const grown = grownFor.get(data.kind);
  if (!grown) return;
  const field = computeField({ ...data.args, grown });
  scope.postMessage({ id: data.id, field }, [field.threads.segments.buffer, field.threads.cells.buffer, field.order.buffer]);
};
