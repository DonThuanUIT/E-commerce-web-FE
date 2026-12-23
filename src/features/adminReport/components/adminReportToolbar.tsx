import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { AlertCircle, Calendar } from 'lucide-react';
import {
  DATE_PRESET_OPTIONS,
  REPORT_TYPE_OPTIONS,
  type SalesDatePreset,
  type SalesReportType,
} from '../types/adminReportType';

interface AdminReportToolbarProps {
  fromDate: string;
  toDate: string;
  preset: SalesDatePreset;
  reportType: SalesReportType;
  dateError: string | null;
  onPresetSelect: (preset: Exclude<SalesDatePreset, 'CUSTOM'>) => void;
  onDateRangeChange: (nextFromDate: string, nextToDate: string) => void;
  onReportTypeChange: (reportType: SalesReportType) => void;
}

export const AdminReportToolbar: React.FC<AdminReportToolbarProps> = ({
  fromDate,
  toDate,
  preset,
  reportType,
  dateError,
  onPresetSelect,
  onDateRangeChange,
  onReportTypeChange,
}) => {
  return (
    <div className="space-y-3 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-space-md shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Preset date buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label-sm tracking-wider text-secondary uppercase">
            {msg('Period:')}
          </span>
          <div className="flex items-center overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container p-0.5">
            {DATE_PRESET_OPTIONS.map((item) => {
              const active = preset === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onPresetSelect(item.key)}
                  className={`cursor-pointer rounded px-2.5 py-1 font-label-sm uppercase transition-colors ${
                    active
                      ? 'bg-primary text-on-primary shadow-2xs'
                      : 'text-secondary hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom from/to date pickers */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-2.5 py-1.5">
          <Calendar className="h-3.5 w-3.5 text-secondary" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onDateRangeChange(e.target.value, toDate)}
            aria-label={msg('From')}
            className="bg-transparent font-body-sm text-xs text-on-surface focus:outline-none"
          />
          <span className="text-secondary">→</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onDateRangeChange(fromDate, e.target.value)}
            aria-label={msg('To')}
            className="bg-transparent font-body-sm text-xs text-on-surface focus:outline-none"
          />
        </div>
      </div>

      {/* Report type selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label-sm tracking-wider text-secondary uppercase">
            {msg('Report:')}
          </span>
          <div
            role="tablist"
            aria-label={msg('Select report')}
            className="flex flex-wrap items-center gap-1.5"
          >
            {REPORT_TYPE_OPTIONS.map((option) => {
              const active = reportType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onReportTypeChange(option.value)}
                  className={`cursor-pointer rounded-md border px-3 py-1 font-label-sm uppercase transition-colors ${
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-[#e5e7eb] bg-surface-container text-secondary hover:border-[#c6c6cb] hover:text-on-surface'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="font-body-sm text-xs text-secondary">
          {
            REPORT_TYPE_OPTIONS.find((item) => item.value === reportType)
              ?.description
          }
        </p>
      </div>

      {dateError && (
        <div className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container/30 px-3 py-2 text-xs text-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}
    </div>
  );
};
