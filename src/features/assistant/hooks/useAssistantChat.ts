import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assistantService } from '../services/assistantService';
import type { AssistantChatEntry } from '../types/assistantType';
import {
  createEntry,
  getAssistantErrorMessage,
  loadConversation,
  saveConversation,
  toRequestMessages,
} from '../utils/assistantConversation';

/** State and actions of the storefront AI assistant chat. */
export interface AssistantChat {
  /** Conversation shown in the panel, oldest first. */
  entries: AssistantChatEntry[];
  /** Whether an answer is being generated. */
  isReplying: boolean;
  /** Message for the last failed request, or null. */
  errorMessage: string | null;
  /** Whether the last user message can be resent after a failure. */
  canRetry: boolean;
  /** Sends a new user message; returns false when it was ignored (blank or while replying). */
  send: (text: string) => boolean;
  /** Resends the conversation after a failed request. */
  retry: () => void;
  /** Clears the conversation and starts a new one. */
  reset: () => void;
}

/**
 * Manages one chat with the AI assistant: keeps the conversation in sessionStorage,
 * sends it to the backend and appends each answer with its product cards.
 * Answers that arrive after the conversation was reset are discarded.
 *
 * @returns {AssistantChat} Conversation state and actions.
 */
export function useAssistantChat(): AssistantChat {
  const [entries, setEntries] =
    useState<AssistantChatEntry[]>(loadConversation);
  const conversationVersion = useRef(0);
  const mutation = useMutation({ mutationFn: assistantService.chat });
  const { mutate, reset: resetMutation, isPending, error } = mutation;

  useEffect(() => {
    saveConversation(entries);
  }, [entries]);

  const requestReply = useCallback(
    (conversation: AssistantChatEntry[]) => {
      const version = conversationVersion.current;
      mutate(
        { messages: toRequestMessages(conversation) },
        {
          onSuccess: (reply) => {
            if (version !== conversationVersion.current) return;
            setEntries((current) => [
              ...current,
              createEntry('assistant', reply.reply, reply.products),
            ]);
          },
        },
      );
    },
    [mutate],
  );

  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || isPending) return false;
      const next = [...entries, createEntry('user', content)];
      setEntries(next);
      requestReply(next);
      return true;
    },
    [entries, isPending, requestReply],
  );

  const lastEntry = entries.at(-1);
  const canRetry = Boolean(error) && !isPending && lastEntry?.role === 'user';

  const retry = useCallback(() => {
    if (canRetry) requestReply(entries);
  }, [canRetry, entries, requestReply]);

  const reset = useCallback(() => {
    conversationVersion.current += 1;
    resetMutation();
    setEntries([]);
  }, [resetMutation]);

  return {
    entries,
    isReplying: isPending,
    errorMessage: error ? getAssistantErrorMessage(error) : null,
    canRetry,
    send,
    retry,
    reset,
  };
}
