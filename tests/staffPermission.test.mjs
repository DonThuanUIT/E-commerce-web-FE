import { getDefaultAdminRoute } from '../src/features/staffAuth/utils/rbacNavigation.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { useStaffAuthStore } from '../src/features/staffAuth/stores/useStaffAuthStore.ts';
import { hasStaffPermission } from '../src/features/staffAuth/hooks/useStaffPermission.ts';

test('hasStaffPermission verifies permissions correctly', () => {
  // Test when unauthenticated / null staff
  assert.equal(hasStaffPermission(null, 'staff:read'), false);
  assert.equal(
    hasStaffPermission(undefined, ['staff:read', 'staff:write']),
    false,
  );

  const mockStaff = {
    id: 'b0000000-0000-0000-0000-000000000001',
    email: 'manager@atelier.local',
    fullName: 'Product Manager',
    status: 'ACTIVE',
    role: {
      id: 'role-02',
      code: 'PRODUCT_MANAGER',
      name: 'Product Manager',
    },
    permissions: ['product:read', 'product:write', 'category:read'],
  };

  // Single permission
  assert.equal(hasStaffPermission(mockStaff, 'product:read'), true);
  assert.equal(hasStaffPermission(mockStaff, 'staff:read'), false);

  // Any mode (default)
  assert.equal(
    hasStaffPermission(mockStaff, ['staff:read', 'product:read'], 'any'),
    true,
  );
  assert.equal(
    hasStaffPermission(mockStaff, ['staff:read', 'staff:write'], 'any'),
    false,
  );

  // All mode
  assert.equal(
    hasStaffPermission(mockStaff, ['product:read', 'product:write'], 'all'),
    true,
  );
  assert.equal(
    hasStaffPermission(mockStaff, ['product:read', 'staff:write'], 'all'),
    false,
  );
});

test('useStaffAuthStore hasPermission and hasAnyPermission work correctly', () => {
  useStaffAuthStore.setState({
    staff: {
      id: 'b0000000-0000-0000-0000-000000000001',
      email: 'admin@atelier.local',
      fullName: 'System Administrator',
      status: 'ACTIVE',
      role: {
        id: 'role-01',
        code: 'ADMIN',
        name: 'Administrator',
      },
      permissions: ['staff:read', 'staff:write', 'audit:read'],
    },
    isAuthenticated: true,
  });

  const store = useStaffAuthStore.getState();
  assert.equal(store.hasPermission('staff:read'), true);
  assert.equal(store.hasPermission('product:write'), false);
  assert.equal(store.hasAnyPermission(['product:write', 'audit:read']), true);
  assert.equal(
    store.hasAnyPermission(['product:write', 'category:write']),
    false,
  );

  // Reset store
  useStaffAuthStore.setState({ staff: null, isAuthenticated: false });
});

test('inventory access supports both stock readers and writers', () => {
  for (const permission of ['inventory:read', 'inventory:write']) {
    assert.equal(getDefaultAdminRoute([permission]), '/admin/inventory');
  }
  assert.notEqual(getDefaultAdminRoute([]), '/admin/inventory');
  assert.equal(
    hasStaffPermission({ permissions: ['inventory:read'] }, 'inventory:write'),
    false,
  );
});

test('WAREHOUSE_STAFF can read orders and manage shipments without order:write', () => {
  const warehouseStaff = {
    id: 'b0000000-0000-0000-0000-000000000005',
    email: 'warehouse@atelier.local',
    fullName: 'Warehouse Staff',
    status: 'ACTIVE',
    role: {
      id: 'role-05',
      code: 'WAREHOUSE_STAFF',
      name: 'Thủ kho và điều phối vận chuyển',
    },
    permissions: [
      'inventory:read',
      'inventory:write',
      'order:read',
      'return:read',
      'return:write',
      'shipment:read',
      'shipment:write',
    ],
  };

  assert.equal(
    hasStaffPermission(warehouseStaff, ['order:read', 'order:write']),
    true,
  );
  assert.equal(hasStaffPermission(warehouseStaff, 'order:write'), false);
  assert.equal(hasStaffPermission(warehouseStaff, 'shipment:write'), true);
  assert.equal(hasStaffPermission(warehouseStaff, 'staff:read'), false);
  assert.equal(
    getDefaultAdminRoute(warehouseStaff.permissions),
    '/admin/inventory',
  );
});

test('orders navigation requires order permissions and module fallbacks resolve cleanly', () => {
  assert.equal(
    hasStaffPermission({ permissions: ['shipment:read', 'shipment:write'] }, [
      'order:read',
      'order:write',
    ]),
    false,
  );
  assert.notEqual(
    getDefaultAdminRoute(['shipment:read', 'shipment:write']),
    '/admin/orders',
  );
  assert.equal(getDefaultAdminRoute(['order:write']), '/admin/orders');
  assert.equal(getDefaultAdminRoute(['return:read']), '/admin/returns');
  assert.equal(getDefaultAdminRoute(['return:write']), '/admin/returns');
  assert.equal(getDefaultAdminRoute(['support:read']), '/admin/support');
  assert.equal(getDefaultAdminRoute(['support:write']), '/admin/support');
  assert.equal(getDefaultAdminRoute(['settings:read']), '/admin/settings');
  assert.equal(getDefaultAdminRoute(['settings:write']), '/admin/settings');
});
