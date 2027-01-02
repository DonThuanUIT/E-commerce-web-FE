import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Filter, X, Calendar, User } from 'lucide-react';
import type { AuditLogQuery } from '../types/auditLogType';

interface AuditLogFiltersProps {
  filters: AuditLogQuery;
  onFilterChange: (newFilters: Partial<AuditLogQuery>) => void;
  onReset: () => void;
}

export const AuditLogFilters: React.FC<AuditLogFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
}) => {
  const entityPills = [
    { label: msg('ALL ENTITIES'), value: undefined },
    { label: msg('PRODUCT'), value: 'PRODUCT' },
    { label: msg('CATEGORY'), value: 'CATEGORY' },
    { label: msg('STAFF'), value: 'STAFF' },
    { label: msg('ORDER'), value: 'ORDER' },
    { label: msg('SHIPMENT'), value: 'SHIPMENT' },
    { label: msg('RETURN_REQUEST'), value: 'RETURN_REQUEST' },
    { label: msg('SUPPORT_TICKET'), value: 'SUPPORT_TICKET' },
    { label: msg('INVENTORY'), value: 'INVENTORY' },
    { label: msg('AUTH'), value: 'AUTH' },
    { label: msg('SETTINGS'), value: 'SYSTEM_SETTINGS' },
  ];

  const actions = [
    { label: msg('All Operations'), value: '' },
    { label: msg('CREATE (Initial Provisioning)'), value: 'CREATE' },
    { label: msg('UPDATE (State Mutation)'), value: 'UPDATE' },
    { label: msg('DELETE (Record Removal)'), value: 'DELETE' },
    { label: msg('LOCK (Revoke Access)'), value: 'LOCK' },
    { label: msg('UNLOCK (Restore Access)'), value: 'UNLOCK' },
    { label: msg('ROLE_CHANGE (Role Partitioning)'), value: 'ROLE_CHANGE' },
    { label: msg('Confirm order'), value: 'ORDER_CONFIRM' },
    { label: msg('Start packing'), value: 'ORDER_START_PACKING' },
    { label: msg('Cancel order'), value: 'ORDER_CANCEL' },
    { label: msg('Order refund'), value: 'ORDER_REFUND' },
    { label: msg('Create shipment'), value: 'SHIPMENT_CREATE' },
    {
      label: msg('Update shipment tracking'),
      value: 'SHIPMENT_TRACKING_UPDATE',
    },
    { label: msg('Approve return'), value: 'RETURN_APPROVED' },
    { label: msg('Receive return'), value: 'RETURN_RECEIVED' },
    { label: msg('Complete return'), value: 'RETURN_COMPLETED' },
    { label: msg('Reject return'), value: 'RETURN_REJECTED' },
    { label: msg('Create category'), value: 'CATEGORY_CREATE' },
    { label: msg('Update category'), value: 'CATEGORY_UPDATE' },
    { label: msg('Change category status'), value: 'CATEGORY_STATUS_CHANGE' },
    { label: msg('Reorder categories'), value: 'CATEGORY_REORDER' },
    { label: msg('Delete category'), value: 'CATEGORY_DELETE' },
  ];

  const hasActiveFilters = Boolean(
    filters.entityType ||
    filters.action ||
    filters.actorId ||
    filters.fromDate ||
    filters.toDate,
  );

  return (
    <div className="rounded-lg bg-surface-container-lowest border border-[#e5e7eb] p-space-md space-y-3 shadow-sm">
      {/* Top filter row: Dropdowns & inputs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Action Select */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container border border-[#e5e7eb]">
            <Filter className="h-3.5 w-3.5 text-secondary" />
            <select
              value={filters.action || ''}
              onChange={(e) =>
                onFilterChange({
                  action: e.target.value || undefined,
                })
              }
              className="bg-transparent text-xs font-body-sm text-on-surface focus:outline-none cursor-pointer"
            >
              {actions.map((act) => (
                <option
                  key={act.value}
                  value={act.value}
                  className="bg-surface-container-lowest text-on-surface"
                >
                  {act.label}
                </option>
              ))}
            </select>
          </div>

          {/* Actor / Staff ID Search Input */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container border border-[#e5e7eb] flex-1 min-w-[200px]">
            <User className="h-3.5 w-3.5 text-secondary" />
            <input
              type="text"
              value={filters.actorId || ''}
              onChange={(e) =>
                onFilterChange({
                  actorId: e.target.value.trim() || undefined,
                })
              }
              placeholder={msg('Filter by Operator / Actor UUID...')}
              className="bg-transparent text-xs font-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none w-full"
            />
          </div>

          {/* Date range picker trigger */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container border border-[#e5e7eb]">
            <Calendar className="h-3.5 w-3.5 text-secondary" />
            <input
              type="date"
              value={filters.fromDate ? filters.fromDate.slice(0, 10) : ''}
              onChange={(e) =>
                onFilterChange({
                  fromDate: e.target.value
                    ? new Date(e.target.value).toISOString()
                    : undefined,
                })
              }
              className="bg-transparent text-xs font-body-sm text-on-surface focus:outline-none cursor-pointer"
            />
            <span className="text-secondary text-xs">→</span>
            <input
              type="date"
              value={filters.toDate ? filters.toDate.slice(0, 10) : ''}
              onChange={(e) =>
                onFilterChange({
                  toDate: e.target.value
                    ? new Date(e.target.value).toISOString()
                    : undefined,
                })
              }
              className="bg-transparent text-xs font-body-sm text-on-surface focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container text-xs font-label-sm text-secondary hover:text-on-surface transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>{msg('Clear Filters')}</span>
          </button>
        )}
      </div>

      {/* Entity Type Filter Pills matching Stitch Screen 10 */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#edeef0]">
        <span className="font-label-sm uppercase text-secondary mr-1">
          {msg('Entity Scope:')}
        </span>
        {entityPills.map((pill) => {
          const isSelected = filters.entityType === pill.value;
          return (
            <button
              key={pill.label}
              type="button"
              onClick={() => onFilterChange({ entityType: pill.value })}
              className={`px-2.5 py-1 rounded-lg font-label-sm uppercase tracking-wider transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-secondary hover:text-on-surface'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
