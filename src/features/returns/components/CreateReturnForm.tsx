import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { SelectMenu } from '../../../shared/components/SelectMenu';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { useMyOrders, useOrderDetail } from '../../order/hooks/useOrders';
import { canRequestOrderReturn } from '../../order/utils/orderValidation';
import { CreateReturnFormBody } from './createReturnFormBody';

/**
 * Customer Return / Exchange Request Creation View (US-24).
 * Works both on `/account/orders/:orderId/return` and `/account/returns/new`.
 */
export const CreateReturnForm: React.FC = () => {
  const { orderId: routeOrderId } = useParams<{ orderId?: string }>();
  const { data: myOrders = [], isLoading: loadingOrders } = useMyOrders();

  const eligibleOrders = useMemo(
    () => myOrders.filter((o) => canRequestOrderReturn(o.status.code)),
    [myOrders],
  );

  const [selectedOrderId, setSelectedOrderId] = useState(routeOrderId || '');
  const activeOrderId =
    routeOrderId || selectedOrderId || eligibleOrders[0]?.id || '';

  const {
    data: orderDetail,
    isLoading: loadingOrderDetail,
    isError: orderDetailError,
    error: orderDetailErrorObj,
  } = useOrderDetail(activeOrderId || undefined);

  return (
    <div>
      {/* Header */}
      <div className="shop-title mb-8">
        <Link
          to={
            routeOrderId
              ? `/account/orders/${routeOrderId}`
              : '/account/returns'
          }
          className="shop-link"
        >
          <ChevronLeft className="size-4" strokeWidth={1.6} aria-hidden />
          {msg('Back')}
        </Link>

        <h1 className="shop-h1">{msg('Create a return or refund request')}</h1>
        <p className="shop-sub pt-1">
          {msg('Provide product details, photos and a reason.')}
        </p>
      </div>

      {/* Order Picker (only when opened via /account/returns/new) */}
      {!routeOrderId && (
        <div className="mb-6 min-[1101px]:mr-85">
          <label
            id="return-order-label"
            htmlFor="return-order-select"
            className="shop-label"
          >
            {msg('Select an eligible order')}
          </label>

          {loadingOrders ? (
            <div className="shop-skeleton h-13" />
          ) : eligibleOrders.length === 0 ? (
            <p className="shop-note">
              {msg('You have no orders marked')}{' '}
              <span className="font-semibold">{msg('Delivered')}</span>{' '}
              {msg('within the return period.')}{' '}
              <Link
                to="/account/orders"
                className="text-link underline underline-offset-4"
              >
                {msg('Check order history')}
              </Link>
              .
            </p>
          ) : (
            <SelectMenu
              id="return-order-select"
              labelledBy="return-order-label"
              options={eligibleOrders.map((order) => ({
                value: order.id,
                label: `${order.orderCode} • ${formatDateTime(order.placedAt)} • ${formatVND(order.grandTotal)} (${statusLabel(order.status)})`,
              }))}
              value={activeOrderId}
              onChange={setSelectedOrderId}
            />
          )}
        </div>
      )}

      {/* Detail Loader */}
      {activeOrderId && loadingOrderDetail && (
        <div className="shop-skeleton h-64" />
      )}

      {activeOrderId && orderDetailError && (
        <p role="alert" className="shop-note shop-note-alert">
          {localizeApiError(
            orderDetailErrorObj,
            msg('Could not load order details.'),
          )}
        </p>
      )}

      {orderDetail && (
        <CreateReturnFormBody
          key={orderDetail.id}
          order={orderDetail}
          topLine={!routeOrderId}
        />
      )}
    </div>
  );
};
