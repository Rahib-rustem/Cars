import { Checkbox } from '@cars/ui/data-table';
import { translatePermission, translatePermissionModule } from '@/shared/utils/translatePermission';
import { sortPermissionsByAction } from '@/shared/utils/systemPermissions';
import type { SystemPermission } from '@/shared/utils/systemPermissions';

interface PermissionPickerProps {
  groupedPermissions: Record<string, SystemPermission[]>;
  selectedIds: Array<number | string>;
  onToggle: (id: number | string) => void;
  onToggleModule: (module: string) => void;
  disabled?: boolean;
}

export function PermissionPicker({
  groupedPermissions,
  selectedIds,
  onToggle,
  onToggleModule,
  disabled,
}: PermissionPickerProps) {
  return (
    <div className="max-h-56 space-y-3 overflow-y-auto rounded-lg border border-gray-200 p-3">
      {Object.entries(groupedPermissions).map(([module, modulePerms]) => {
        const moduleIds = modulePerms.map((p) => p.id);
        const allSelected = moduleIds.every((id) =>
          selectedIds.some((x) => String(x) === String(id)),
        );
        const someSelected =
          !allSelected &&
          moduleIds.some((id) => selectedIds.some((x) => String(x) === String(id)));

        return (
          <div key={module} className="border-b border-gray-100 pb-3 last:border-0">
            <Checkbox
              label={translatePermissionModule(module)}
              checked={allSelected}
              indeterminate={someSelected}
              onChange={() => onToggleModule(module)}
              disabled={disabled}
            />
            <div className="ml-6 mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {sortPermissionsByAction(modulePerms).map((perm) => (
                <Checkbox
                  key={String(perm.id)}
                  label={translatePermission(perm.key)}
                  checked={selectedIds.some((x) => String(x) === String(perm.id))}
                  onChange={() => onToggle(perm.id)}
                  disabled={disabled}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
