import { Input, Select } from '@cars/ui/components';
import { t } from '@/shared/utils/t';
import {
  CUSTOM_REJECT_PRESET,
  DEFAULT_REJECT_PRESET,
  getRejectPresetOptions,
  resolveRejectReason,
  type RejectPresetId,
} from '../utils/rejectPresets';

interface Props {
  presetId: RejectPresetId;
  customReason: string;
  onPresetChange: (id: RejectPresetId) => void;
  onCustomChange: (value: string) => void;
  autoFocus?: boolean;
}

export function RejectReasonFields({
  presetId,
  customReason,
  onPresetChange,
  onCustomChange,
  autoFocus,
}: Props) {
  const isCustom = presetId === CUSTOM_REJECT_PRESET;
  const preview = resolveRejectReason(presetId, customReason);

  return (
    <div className="space-y-3">
      <Select
        label={t('admin.mod.reject.messageType')}
        value={presetId}
        onChange={(e) => onPresetChange(e.target.value as RejectPresetId)}
        options={getRejectPresetOptions()}
      />
      {isCustom ? (
        <Input
          label={t('admin.mod.reject.custom')}
          value={customReason}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder={t('admin.mod.reject.placeholder')}
          autoFocus={autoFocus}
        />
      ) : (
        <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
          {preview}
        </p>
      )}
    </div>
  );
}

export { DEFAULT_REJECT_PRESET, resolveRejectReason };
export type { RejectPresetId };
