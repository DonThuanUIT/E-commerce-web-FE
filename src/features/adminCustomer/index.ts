export { AdminCustomerManagement } from './components/adminCustomerManagement';
export { AdminCustomerDetailView } from './components/adminCustomerDetailView';
export { adminCustomerService } from './services/adminCustomerService';
export {
  adminCustomerKeys,
  useAdminCustomerDetail,
  useAdminCustomerStats,
  useAdminCustomers,
} from './hooks/useAdminCustomers';
export type {
  AdminCustomerAddress,
  AdminCustomerDetail,
  AdminCustomerOrderSummary,
  AdminCustomerPageResponse,
  AdminCustomerProfile,
  AdminCustomerPurchaseSummary,
  AdminCustomerQueryParams,
  AdminCustomerReturnSummary,
  AdminCustomerStats,
  AdminCustomerSummary,
} from './types/adminCustomerType';
