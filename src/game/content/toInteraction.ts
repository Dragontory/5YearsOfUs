import type { IndicatorIcon, InteractionDefinition } from '../interactions/types';
import type { Facing } from '../utils/facing';
import type { InteractionContent } from './types';

/**
 * Turns an interaction from content.json into what the interaction engine runs. The
 * indicator icon defaults to a heart for memories, a speech bubble for characters and
 * a magnifier for everything else.
 */
export function toInteractionDefinition(
  content: InteractionContent,
  placement: { readonly from?: readonly Facing[]; readonly isCharacter?: boolean } = {},
): InteractionDefinition {
  const fallbackIcon: IndicatorIcon =
    content.type === 'memory' ? 'memory' : placement.isCharacter ? 'talk' : 'inspect';
  return {
    id: content.id,
    icon: content.icon ?? fallbackIcon,
    ...(placement.from ? { from: placement.from } : {}),
    variants: content.visits,
  };
}
