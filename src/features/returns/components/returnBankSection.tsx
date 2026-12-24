import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import type { ReturnFormValidationErrors } from '../utils/returnValidation';

interface ReturnBankSectionProps {
  errors: ReturnFormValidationErrors;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  onBankName: (value: string) => void;
  onBankAccountNumber: (value: string) => void;
  onBankAccountHolder: (value: string) => void;
}

export const ReturnBankSection: React.FC<ReturnBankSectionProps> = ({
  errors,
  bankName,
  bankAccountNumber,
  bankAccountHolder,
  onBankName,
  onBankAccountNumber,
  onBankAccountHolder,
}) => (
  <section className="grid gap-4 border-t border-line pt-8">
    <div>
      <h2 className="text-[22px] leading-[30px]">
        {msg('4. Refund bank details')}
      </h2>
      <p className="shop-sub pt-1">
        {msg('ATELIER will send refunds by bank transfer.')}
      </p>
    </div>

    <div>
      <label htmlFor="bank-name" className="shop-label">
        {msg('Bank *')}
      </label>
      <input
        id="bank-name"
        type="text"
        value={bankName}
        onChange={(e) => onBankName(e.target.value)}
        placeholder="Vietcombank / Techcombank / ACB..."
        aria-invalid={Boolean(errors.bankName)}
        aria-describedby={errors.bankName ? 'bank-name-error' : undefined}
        className="shop-input"
      />
      {errors.bankName && (
        <p id="bank-name-error" className="shop-error">
          {errors.bankName}
        </p>
      )}
    </div>
    <div>
      <label htmlFor="bank-account" className="shop-label">
        {msg('Account number *')}
      </label>
      <input
        id="bank-account"
        type="text"
        value={bankAccountNumber}
        onChange={(e) => onBankAccountNumber(e.target.value)}
        placeholder={msg('Enter your exact account number')}
        aria-invalid={Boolean(errors.bankAccountNumber)}
        aria-describedby={
          errors.bankAccountNumber ? 'bank-account-error' : undefined
        }
        className="shop-input"
      />
      {errors.bankAccountNumber && (
        <p id="bank-account-error" className="shop-error">
          {errors.bankAccountNumber}
        </p>
      )}
    </div>
    <div>
      <label htmlFor="bank-holder" className="shop-label">
        {msg('Account holder *')}
      </label>
      <input
        id="bank-holder"
        type="text"
        value={bankAccountHolder}
        onChange={(e) => onBankAccountHolder(e.target.value)}
        placeholder="NGUYEN VAN A"
        aria-invalid={Boolean(errors.bankAccountHolder)}
        aria-describedby={
          errors.bankAccountHolder ? 'bank-holder-error' : undefined
        }
        className="shop-input uppercase"
      />
      {errors.bankAccountHolder && (
        <p id="bank-holder-error" className="shop-error">
          {errors.bankAccountHolder}
        </p>
      )}
    </div>
  </section>
);
