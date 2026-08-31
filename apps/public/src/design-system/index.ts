// ── Shared primitives (re-exported from packages/ui) ──────────────────────
export { Button, type ButtonProps } from './components/Button';
export { Input, type InputProps } from './components/Input';
export { Textarea, type TextareaProps } from '@cars/ui/components';
export { Badge, type BadgeProps } from './components/Badge';
export { Card, CardHeader, CardBody, CardFooter } from './components/Card';
export { Select, type SelectProps } from './components/Select';
export { Spinner } from './components/Spinner';
export { Tabs, Alert, type AlertProps, PageLoader, FilterPills, type FilterOption, EmptyState, FloatingLabelInput, type FloatingLabelInputProps, FloatingLabelSelect, type FloatingLabelSelectProps } from '@cars/ui/components';
export {
  Skeleton,
  SkeletonText,
  SkeletonCircle,
  PageSkeleton,
  ListingRowsSkeleton,
  FilterBarSkeleton,
  DashboardSkeleton,
  FormPageSkeleton,
  AccountFormSkeleton,
  BuyerAccountSkeleton,
  InquiriesLayoutSkeleton,
  ChatPanelSkeleton,
  ChipGridSkeleton,
  SpecFieldsSkeleton,
  SalonVerificationSkeleton,
  AuthCardSkeleton,
} from '@cars/ui/components';
export { CitySelect, SearchableSelect, ChipMultiSelect, type SearchableSelectOption, type ChipMultiSelectOption } from '@cars/ui/searchable-select';
export {
  Checkbox,
  RadioGroup,
  RadioGroupItem,
  type CheckboxProps,
  type RadioGroupProps,
} from '@cars/ui/data-table';
export { cn } from './utils/cn';

// ── App-specific components (public app only) ──────────────────────────────
export { ListingImageBadges, ListingDetailBadges } from './components/ListingBadges';
export { Pagination } from './components/Pagination';
export { PhoneInput } from './components/PhoneInput';
