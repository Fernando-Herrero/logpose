import { IconButton } from '@radix-ui/themes';
import type { ComponentProps } from 'react';

type DashboardNavButtonProps = ComponentProps<typeof IconButton> & {
  active: boolean;
};

/** Square navigation icon: soft orange when it is the current page, transparent otherwise. */
export function DashboardNavButton({
  active,
  className = '',
  ...props
}: DashboardNavButtonProps) {
  return (
    <IconButton
      variant={active ? 'soft' : 'ghost'}
      color={active ? 'orange' : 'gray'}
      highContrast={active}
      className={`m-0! box-border size-9 p-0 ${className}`}
      {...props}
    />
  );
}
