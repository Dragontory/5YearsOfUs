import type { CharacterDefinition } from '../characters/types';
import type { DialogueLine } from '../ui/dialogue';
import type { InteractionAction } from './types';

type DialogueAction = Extract<InteractionAction, { type: 'dialogue' }>;

/**
 * Turns a dialogue step from content into display lines: character ids become names
 * and portraits, and each page inherits the step's speaker and expression unless it
 * names its own.
 */
export function toDialogueLines(
  action: DialogueAction,
  characters: Readonly<Record<string, CharacterDefinition>>,
): DialogueLine[] {
  return action.pages.map((page) => {
    const definition = typeof page === 'string' ? { text: page } : page;
    const speaker = definition.speaker ?? action.speaker;
    // A page with its own speaker doesn't inherit the step's expression.
    const expression =
      definition.expression ??
      (definition.speaker === undefined ? action.expression : undefined) ??
      'neutral';
    const character =
      speaker !== undefined && Object.hasOwn(characters, speaker) ? characters[speaker] : undefined;

    const line: { -readonly [K in keyof DialogueLine]: DialogueLine[K] } = {
      text: definition.text,
    };
    if (character) {
      line.speaker = character.name;
      line.portrait = { character, expression };
    } else if (speaker !== undefined) {
      line.speaker = speaker;
    }
    return line;
  });
}
