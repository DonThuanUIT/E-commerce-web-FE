import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { formatVND } from '../../../shared/utils/formatters';

interface ReturnAmountProps {
  refundAmount: number;
  surchargeAmount: number;
}

/** Money settled by a return: paid to the customer, collected from them, or none. */
export const ReturnAmount: React.FC<ReturnAmountProps> = ({
  refundAmount,
  surchargeAmount,
}) => {
  if (refundAmount > 0) return <>{formatVND(refundAmount)}</>;
  if (surchargeAmount > 0)
    return (
      <>
        {msg('Surcharge')} {formatVND(surchargeAmount)}
      </>
    );
  return <>{msg('Even exchange')}</>;
};
