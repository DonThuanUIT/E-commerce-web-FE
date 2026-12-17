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
  if (surchargeAmount > 0) return <>Thu thêm {formatVND(surchargeAmount)}</>;
  return <>Đổi ngang giá</>;
};
