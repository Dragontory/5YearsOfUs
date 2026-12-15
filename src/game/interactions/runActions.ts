/** One function per action type, each receiving its own narrowed action. */
export type ActionHandlers<A extends { readonly type: string }, C> = {
  readonly [K in A['type']]: (
    action: Extract<A, { readonly type: K }>,
    context: C,
  ) => void | Promise<void>;
};

/**
 * Runs actions one after another, waiting for each (e.g. a dialogue resolves when it
 * is closed). An error stops the sequence and is passed on to the caller.
 */
export async function runActions<A extends { readonly type: string }, C>(
  actions: readonly A[],
  handlers: ActionHandlers<A, C>,
  context: C,
): Promise<void> {
  for (const action of actions) {
    const handler = handlers[action.type as A['type']] as (
      action: A,
      context: C,
    ) => void | Promise<void>;
    await handler(action, context);
  }
}
