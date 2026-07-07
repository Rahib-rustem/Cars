import { t } from '@/shared/utils/t';
import type { DataTableLabels } from '@cars/ui/data-table';

/** i18n labels for DataTable — pass to every admin table instance. */
export function getTableLabels(): DataTableLabels {
  return {
    searchPlaceholder: t('table.search'),
    columns: t('table.columns'),
    showColumns: t('table.showColumns'),
    views: t('table.views'),
    savedViews: t('table.savedViews'),
    noSavedViews: t('table.noSavedViews'),
    viewName: t('table.viewName'),
    save: t('common.save'),
    reset: t('common.reset'),
    actions: t('common.actions'),
    emptyTitle: t('common.noResults'),
    selectAll: t('table.selectAll'),
    selected: t('table.selected'),
    showing: t('table.showing'),
    to: t('common.to'),
    of: t('table.of'),
    results: t('table.results'),
    rowsPerPage: t('table.rowsPerPage'),
    previous: t('common.previous'),
    next: t('common.next'),
    page: t('common.page'),
    sort: t('table.sort'),
  };
}
