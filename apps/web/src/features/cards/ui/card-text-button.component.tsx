import classNames from 'classnames';
import type { ComponentProps } from 'react';

/** Los botones con aspecto de enlace que van encima de la carta grande. */
export function CardTextButton({
  className,
  ...props
}: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={classNames(
        'text-highlight focus-visible:outline-highlight w-max cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4',
        className,
      )}
      {...props}
    />
  );
}
