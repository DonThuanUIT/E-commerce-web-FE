import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface SelectMenuProps<T extends string> {
  id: string;
  /** Id of the visible label. Use `label` where there is none. */
  labelledBy?: string;
  label?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Looks of the button. The default is a form field that shows the chosen option. */
  className?: string;
  children?: ReactNode;
  /** The menu is as wide as its longest option and lines up with the right edge. */
  compact?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/** Room the menu wants below its button before it opens upwards. */
const MENU_ROOM = 260;

/**
 * Storefront replacement for `<select>`. Focus stays on the button and the arrow keys move the
 * highlighted option, as in the ARIA select-only combobox.
 */
export function SelectMenu<T extends string>({
  id,
  labelledBy,
  label,
  options,
  value,
  onChange,
  className = 'shop-input flex cursor-pointer items-center justify-between gap-3 text-left',
  children,
  compact = false,
  invalid,
  describedBy,
}: SelectMenuProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [upwards, setUpwards] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = (index = Math.max(selected, 0)) => {
    const box = root.current?.getBoundingClientRect();
    if (box) {
      const below = window.innerHeight - box.bottom;
      setUpwards(below < MENU_ROOM && box.top > below);
    }
    setActive(index);
    setOpen(true);
  };
  const choose = (index: number) => {
    setOpen(false);
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
  };

  /** Jumps to the next option that starts with what was typed in the last half second. */
  const typeAhead = (key: string, time: number) => {
    const text = (
      time - typed.current.at < 500 ? typed.current.text + key : key
    ).toLocaleLowerCase();
    typed.current = { text, at: time };
    const from = open ? active : Math.max(selected, 0);
    const first = text.length === 1 ? 1 : 0;
    for (let step = first; step < options.length + first; step++) {
      const index = (from + step) % options.length;
      if (options[index].label.toLocaleLowerCase().startsWith(text)) {
        if (open) setActive(index);
        else show(index);
        return;
      }
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const last = options.length - 1;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') show();
      else if (key === 'Home') show(0);
      else if (key === 'End') show(last);
      else if (key.length === 1 && key !== ' ') typeAhead(key, event.timeStamp);
      else return;
    } else if (key === 'ArrowDown') setActive(Math.min(active + 1, last));
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(last);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'Escape') setOpen(false);
    else if (key === 'Tab') {
      // Keep what is highlighted and let the focus move on.
      choose(active);
      return;
    } else if (key.length === 1) typeAhead(key, event.timeStamp);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div ref={root} className="relative min-w-0">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onClick={(event) => {
          // Safari does not focus a clicked button, and the arrow keys need it.
          event.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={className}
      >
        {children ?? (
          <>
            <span className="truncate">{options[selected]?.label}</span>
            <ChevronDown
              className={`size-4 flex-none transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
              strokeWidth={1.6}
              aria-hidden
            />
          </>
        )}
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        aria-labelledby={labelledBy}
        data-open={open}
        // Keep the focus on the button while the pointer picks an option.
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        className={`shop-pop shop-pop-box absolute z-30 max-h-62 ${
          upwards ? 'bottom-full mb-1' : 'top-full mt-1'
        } ${compact ? 'right-0 w-max min-w-full max-w-[calc(100vw-32px)]' : 'inset-x-0'}`}
      >
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === selected}
            data-active={open && index === active}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(index)}
            className={`shop-pop-row ${index === selected ? 'font-semibold' : ''}`}
          >
            <span className="min-w-0 wrap-anywhere">{option.label}</span>
            <Check
              className={`size-[18px] flex-none ${index === selected ? '' : 'invisible'}`}
              strokeWidth={1.8}
              aria-hidden
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
