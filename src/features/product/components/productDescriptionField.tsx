import { msg } from '../../../shared/i18n/language.ts';
import { useRef } from 'react';
import boldIcon from '../assets/description-bold.svg';
import italicIcon from '../assets/description-italic.svg';
import listIcon from '../assets/description-list.svg';
import quoteIcon from '../assets/description-quote.svg';
import codeIcon from '../assets/description-code.svg';
import linkIcon from '../assets/description-link.svg';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { formatProductDescription } from '../utils/productDescription';
import type { ProductDescriptionFormat } from '../utils/productDescription';
import { ProductFormField, productInputClassName } from './productFormField';

/** Formatting controls in the same order as the Figma description toolbar. */
const descriptionActions: {
  format: ProductDescriptionFormat;
  label: string;
  icon: string;
}[] = [
  { format: 'bold', label: msg('Bold'), icon: boldIcon },
  { format: 'italic', label: msg('Italic'), icon: italicIcon },
  { format: 'list', label: msg('Bulleted list'), icon: listIcon },
  { format: 'quote', label: msg('Quote'), icon: quoteIcon },
  { format: 'code', label: msg('Inline code'), icon: codeIcon },
  { format: 'link', label: msg('Link'), icon: linkIcon },
];

/** Controlled description text and validation owned by the creation form. */
interface ProductDescriptionFieldProps {
  /** Draft and editing operation; formatting is applied only after an explicit action. */
  form: ProductCreateFormController;
}

/**
 * Presents the Figma description editor with a functional Markdown text toolbar.
 * @param {ProductDescriptionFieldProps} props - Controlled description and field error.
 * @returns {React.JSX.Element} Labeled editor, format actions and inline validation.
 */
export function ProductDescriptionField({
  form,
}: ProductDescriptionFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const error = form.errors.description;

  /**
   * Applies formatting to the current selection and returns focus to the editor.
   * @param {ProductDescriptionFormat} format - Toolbar action selected by the user.
   * @returns {void} Updates description and restores selection after React renders.
   */
  function applyFormat(format: ProductDescriptionFormat) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const edit = formatProductDescription(
      form.values.description,
      textarea.selectionStart,
      textarea.selectionEnd,
      format,
    );
    form.changeField('description', edit.value);
    requestAnimationFrame(() => {
      if (!textarea.isConnected) return;
      textarea.focus();
      textarea.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    });
  }

  return (
    <ProductFormField
      id="product-description"
      label={msg('Editorial description & technical notes')}
      error={error}
    >
      <div className="space-y-1 rounded-lg bg-surface-container-low p-1">
        <div
          role="group"
          aria-label={msg('Description formatting')}
          className="flex flex-wrap items-center gap-1 rounded-lg bg-white p-1 shadow-2xs"
        >
          {descriptionActions.map((action) => (
            <button
              key={action.format}
              type="button"
              aria-label={action.label}
              title={action.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applyFormat(action.format)}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
            >
              <img src={action.icon} alt="" />
            </button>
          ))}
          <span className="ml-auto px-1 font-body text-[10px] text-secondary">
            {msg('Markdown text')}
          </span>
        </div>
        <textarea
          ref={textareaRef}
          id="product-description"
          name="description"
          rows={6}
          value={form.values.description}
          onChange={(event) =>
            form.changeField('description', event.target.value)
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'product-description-error' : undefined}
          className={`${productInputClassName} resize-y border-0 leading-[26px] shadow-none`}
        />
      </div>
    </ProductFormField>
  );
}
