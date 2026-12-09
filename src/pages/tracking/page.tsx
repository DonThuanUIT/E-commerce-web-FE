import { useParams } from 'react-router-dom';
import { ShipmentTrackingView } from '../../features/order';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const ShipmentTrackingPage = () => {
  const { trackingCode } = useParams<{ trackingCode?: string }>();

  return (
    <StorefrontLayout>
      <ShipmentTrackingView key={trackingCode ?? ''} />
    </StorefrontLayout>
  );
};

export default ShipmentTrackingPage;
