import { Select as RadixSelect } from '@radix-ui/themes';
import classNames from 'classnames';
import type { ComponentProps, ReactNode } from 'react';

type SelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: ReactNode }[];
  variant?: 'surface' | 'ghost';
  className?: string;
  /** Lo que se ve cerrado, si no es la opción elegida tal cual. */
  children?: ReactNode;
} & Pick<ComponentProps<typeof RadixSelect.Trigger>, 'aria-label'>;

/** El desplegable de la web: Radix pone el teclado y el foco; aquí va solo el aspecto. */
export function Select({
  value,
  onValueChange,
  options,
  variant = 'surface',
  className,
  children,
  ...triggerProps
}: SelectProps) {
  return (
    <RadixSelect.Root value={value} onValueChange={onValueChange}>
      <RadixSelect.Trigger
        variant={variant}
        color="gray"
        className={classNames(
          variant === 'surface' &&
            'border-highlight/50 bg-deep/60 hover:border-highlight/80 data-[state=open]:border-highlight/80 border shadow-none transition-colors',
          className,
        )}
        {...triggerProps}
      >
        {children}
      </RadixSelect.Trigger>
      {/* Por encima de la cabecera fija de la portada */}
      <RadixSelect.Content
        position="popper"
        sideOffset={6}
        className="border-highlight/50 bg-page z-70 border"
      >
        {options.map(option => (
          <RadixSelect.Item
            key={option.value}
            value={option.value}
            className="data-highlighted:bg-highlight data-highlighted:text-deep data-[state=checked]:not-data-highlighted:text-highlight"
          >
            {option.label}
          </RadixSelect.Item>
        ))}
      </RadixSelect.Content>
    </RadixSelect.Root>
  );
}
