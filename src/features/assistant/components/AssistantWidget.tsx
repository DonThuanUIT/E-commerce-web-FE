import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2,
  MessageCircle,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  SquarePen,
  X,
} from 'lucide-react';
import { useAssistantChat } from '../hooks/useAssistantChat';
import {
  ASSISTANT_MAX_MESSAGE_LENGTH,
  type AssistantChatEntry,
} from '../types/assistantType';
import { ASSISTANT_SUGGESTIONS } from '../utils/assistantConversation';
import { AssistantMessageContent } from './AssistantMessageContent';
import { AssistantProductCard } from './AssistantProductCard';

interface AssistantEntryProps {
  /** Message to display. */
  entry: AssistantChatEntry;
  /** Called when the shopper opens a suggested product. */
  onProductNavigate: () => void;
}

/**
 * One chat bubble: user messages on the right, assistant answers on the left
 * followed by their product cards.
 */
const AssistantEntry: React.FC<AssistantEntryProps> = ({
  entry,
  onProductNavigate,
}) => {
  if (entry.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-black px-3.5 py-2.5 text-sm whitespace-pre-wrap text-white">
          {entry.content}
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-[92%] space-y-2">
      <div className="rounded-2xl rounded-bl-sm bg-[#f4f4f5] px-3.5 py-2.5 text-sm text-[#333333]">
        <AssistantMessageContent text={entry.content} />
      </div>
      {entry.products.length > 0 && (
        <div className="space-y-2">
          {entry.products.map((product) => (
            <AssistantProductCard
              key={product.id}
              product={product}
              onNavigate={onProductNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Floating AI shopping assistant for storefront pages (US-29). A button in the
 * bottom-right corner opens a chat panel where shoppers ask about products, sizes
 * and store policies; answers can include product cards. The conversation is kept
 * for the browser tab session. Escape closes the panel and returns focus to the button.
 */
export const AssistantWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const { entries, isReplying, errorMessage, canRetry, send, retry, reset } =
    useAssistantChat();

  const panelId = useId();
  const inputId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const restoreFocusOnClose = useRef(false);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    } else if (restoreFocusOnClose.current) {
      // The button is hidden on small screens while open, so focus it after it re-renders.
      restoreFocusOnClose.current = false;
      toggleRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [isOpen, entries.length, isReplying, errorMessage]);

  /**
   * Closes the panel and moves focus back to the floating button.
   *
   * @returns {void} Nothing; updates panel visibility and focus.
   */
  const close = () => {
    restoreFocusOnClose.current = true;
    setIsOpen(false);
  };

  /**
   * Sends the text and clears the draft when the message was accepted.
   *
   * @param {string} text Message typed or picked from the suggestions.
   * @returns {void} Nothing; the reply arrives asynchronously.
   */
  const submit = (text: string) => {
    if (send(text)) setDraft('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submit(draft);
  };

  const handleInputKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit(draft);
    }
  };

  const handlePanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  };

  /** Closes the panel on small screens so the opened product page is visible. */
  const handleProductNavigate = () => {
    if (window.matchMedia('(max-width: 639px)').matches) setIsOpen(false);
  };

  const remaining = ASSISTANT_MAX_MESSAGE_LENGTH - draft.length;

  return (
    <>
      {isOpen && (
        <section
          id={panelId}
          role="dialog"
          aria-label="Trợ lý mua sắm AI"
          onKeyDown={handlePanelKeyDown}
          className="fixed inset-x-0 bottom-0 z-50 flex h-[85vh] flex-col border border-[#eaeaea] bg-white shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-24 sm:h-[600px] sm:max-h-[calc(100vh-8rem)] sm:w-[380px] sm:rounded-xl"
        >
          <header className="flex items-center justify-between gap-2 border-b border-[#eaeaea] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black text-white">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-black">
                  Trợ lý ATELIER
                </p>
                <p className="text-[11px] text-[#71717a]">
                  Tư vấn sản phẩm, size và chính sách
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={reset}
                disabled={entries.length === 0 && !errorMessage}
                aria-label="Bắt đầu cuộc trò chuyện mới"
                title="Cuộc trò chuyện mới"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#333333] hover:bg-[#f4f4f5] focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SquarePen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="Đóng trợ lý"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#333333] hover:bg-[#f4f4f5] focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
            aria-live="polite"
            aria-busy={isReplying}
          >
            {entries.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-[#333333]">
                  Xin chào! Mình có thể giúp bạn tìm sản phẩm, chọn size hoặc
                  giải đáp chính sách đổi trả, thanh toán.
                </p>
                <div className="flex flex-col items-start gap-2">
                  {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => submit(suggestion)}
                      disabled={isReplying}
                      className="cursor-pointer rounded-full border border-[#eaeaea] px-3 py-1.5 text-left text-xs text-[#333333] transition hover:border-black focus-visible:border-black focus-visible:outline-none disabled:cursor-not-allowed"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {entries.map((entry) => (
              <AssistantEntry
                key={entry.id}
                entry={entry}
                onProductNavigate={handleProductNavigate}
              />
            ))}

            {isReplying && (
              <p className="flex items-center gap-2 text-xs text-[#71717a]">
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
                Trợ lý đang trả lời...
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="space-y-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
              >
                <p>{errorMessage}</p>
                <div className="flex flex-wrap items-center gap-3">
                  {canRetry && (
                    <button
                      type="button"
                      onClick={retry}
                      className="inline-flex cursor-pointer items-center gap-1 font-semibold underline-offset-2 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Thử lại
                    </button>
                  )}
                  <Link
                    to="/support"
                    className="font-semibold underline-offset-2 hover:underline"
                  >
                    Gửi yêu cầu hỗ trợ
                  </Link>
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#eaeaea] px-3 py-3"
          >
            <label htmlFor={inputId} className="sr-only">
              Nhập câu hỏi cho trợ lý
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id={inputId}
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleInputKeyDown}
                maxLength={ASSISTANT_MAX_MESSAGE_LENGTH}
                rows={2}
                placeholder="Hỏi về sản phẩm, size, đổi trả..."
                className="max-h-32 min-h-[44px] flex-1 resize-none rounded-md border border-[#eaeaea] bg-[#fafafa] px-3 py-2 text-sm text-[#333333] placeholder-[#71717a] focus:border-black focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isReplying || !draft.trim()}
                aria-label="Gửi tin nhắn"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-black text-white transition hover:bg-[#333333] focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 flex justify-between text-[10px] text-[#a1a1aa]">
              <span>
                Trợ lý AI có thể nhầm lẫn, hãy kiểm tra lại thông tin.
              </span>
              {remaining <= 200 && <span>{remaining}</span>}
            </p>
          </form>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label={isOpen ? 'Đóng trợ lý AI' : 'Mở trợ lý AI'}
        className={`fixed right-4 bottom-4 z-50 h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-black text-white shadow-lg transition hover:scale-105 hover:bg-[#333333] focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:outline-none sm:right-6 sm:bottom-6 ${
          isOpen ? 'hidden sm:inline-flex' : 'inline-flex'
        }`}
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-6 w-6" />
        )}
      </button>
    </>
  );
};
