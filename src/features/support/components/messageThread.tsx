import { msg } from '../../../shared/i18n/language.ts';
import { formatDateTime } from '../../../shared/utils/formatters';
import type { SupportMessage } from '../types/supportType';

interface MessageThreadProps<T extends SupportMessage> {
  messages: T[];
  /** Whose messages are shown on the right. */
  viewer: 'customer' | 'staff';
  authorOf: (message: T) => string;
}

/** Conversation of one support ticket, oldest message first. */
export const MessageThread = <T extends SupportMessage>({
  messages,
  viewer,
  authorOf,
}: MessageThreadProps<T>) => (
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
