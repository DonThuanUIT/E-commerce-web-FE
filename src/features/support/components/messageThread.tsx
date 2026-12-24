import { msg } from '../../../shared/i18n/language.ts';
import { formatDateTime } from '../../../shared/utils/formatters';
import type { SupportMessage } from '../types/supportType';

interface MessageThreadProps<T extends SupportMessage> {
  messages: T[];
  /** Whose messages are shown on the right. */
  viewer: 'customer' | 'staff';
  authorOf: (message: T) => string;
}

/** Staff keep the admin look; customers get the storefront tokens. */
const styles = {
  staff: {
    meta: 'mb-1 text-[11px] text-[#71717a]',
    bubble: 'rounded-lg px-3.5 py-2.5 text-sm',
    own: 'bg-black text-white',
    other: 'bg-[#f4f4f5] text-[#1a1c1c]',
  },
  customer: {
    meta: 'mb-1 text-[13px] text-ink-soft',
    bubble: 'rounded-xs px-4 py-3 text-base',
    own: 'bg-wine text-white',
    other: 'bg-mist text-ink',
  },
};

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
          <p className={styles[viewer].meta}>
            {authorOf(message)} · {formatDateTime(message.createdAt)}
          </p>
          <p
            className={`max-w-[85%] leading-relaxed break-words whitespace-pre-wrap ${styles[viewer].bubble} ${
              isOwn ? styles[viewer].own : styles[viewer].other
            }`}
          >
            {message.body}
          </p>
        </li>
      );
    })}
  </ol>
);
