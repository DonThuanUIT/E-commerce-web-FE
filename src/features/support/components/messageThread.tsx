import { msg } from '../../../shared/i18n/language.ts';
import { formatDateTime } from '../../../shared/utils/formatters';
import type { SupportMessage } from '../types/supportType';

interface MessageThreadProps<T extends SupportMessage> {
  messages: T[];
  /** Whose messages are shown on the right. */
  viewer: 'customer' | 'staff';
  authorOf: (message: T) => string;
  /** Storefront look; the admin ticket panel keeps the default bubbles. */
  storefront?: boolean;
}

/** Conversation of one support ticket, oldest message first. */
export const MessageThread = <T extends SupportMessage>({
  messages,
  viewer,
  authorOf,
  storefront = false,
}: MessageThreadProps<T>) => {
  if (storefront) {
    return (
      <ol aria-label={msg('Conversation')} className="max-w-170">
        {messages.map((message) => (
          <li key={message.id} className="border-b border-line py-6">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-semibold">{authorOf(message)}</span>
              <span className="shop-sub">
                {formatDateTime(message.createdAt)}
              </span>
            </p>
            {/* The shopper's own messages sit on grey. */}
            <p
              className={`mt-2 wrap-break-word whitespace-pre-wrap ${
                message.fromStaff === (viewer === 'staff')
                  ? 'bg-ground px-4 py-3'
                  : ''
              }`}
            >
              {message.body}
            </p>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol aria-label={msg('Conversation')} className="space-y-4">
      {messages.map((message) => {
        const isOwn = message.fromStaff === (viewer === 'staff');
        return (
          <li
            key={message.id}
            className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
          >
            <p className="mb-1 text-[11px] text-[#71717a]">
              {authorOf(message)} · {formatDateTime(message.createdAt)}
            </p>
            <p
              className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap ${
                isOwn ? 'bg-black text-white' : 'bg-[#f4f4f5] text-[#1a1c1c]'
              }`}
            >
              {message.body}
            </p>
          </li>
        );
      })}
    </ol>
  );
};
