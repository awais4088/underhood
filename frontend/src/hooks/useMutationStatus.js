import { useIsMutating, useMutationState } from '@tanstack/react-query';

// Whether a mutation with `mutationKey` is running anywhere, and the error of the latest one if it
// failed. Lets a page show the "AI is working" notice and the error of an action whose button lives in
// another component (e.g. "Take the quiz" in the topic path and in the Quiz tab).
export function useMutationStatus(mutationKey) {
  const isPending = useIsMutating({ mutationKey }) > 0;
  const states = useMutationState({ filters: { mutationKey }, select: (mutation) => mutation.state });
  const latest = states.at(-1);
  return { isPending, error: latest?.status === 'error' ? latest.error : null };
}
