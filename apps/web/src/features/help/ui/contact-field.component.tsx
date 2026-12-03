import { createContactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import { Text, TextArea, TextField } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useId } from 'react';
import type * as z from 'zod/v4';

import { getFieldErrorMessage } from '@/components/form/field-error-message';

export type ContactFormValues = z.infer<typeof createContactMessageSchema>;

type ContactFieldProps = {
  name: keyof ContactFormValues;
  label: string;
  placeholder: string;
  value: string;
  issues: z.core.$ZodIssue[];
  onChange: (value: string) => void;
};

export function ContactField({
  name,
  label,
  placeholder,
  value,
  issues,
  onChange,
}: ContactFieldProps) {
  const { t } = useTranslation();
  const errorId = useId();
  const error = getFieldErrorMessage(
    issues.find(issue => issue.path[0] === name),
    t,
  );
  const inputProps = {
    required: true,
    name,
    value,
    placeholder,
    maxLength: createContactMessageSchema.shape[name].maxLength ?? undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <Text as="span" size="2" weight="bold">
          {label}
        </Text>
        {name === 'message' ? (
          <TextArea
            {...inputProps}
            rows={5}
            onChange={event => onChange(event.target.value)}
          />
        ) : (
          <TextField.Root
            {...inputProps}
            type={name === 'email' ? 'email' : 'text'}
            onChange={event => onChange(event.target.value)}
          />
        )}
      </label>
      {error ? (
        <Text as="span" id={errorId} role="alert" size="1" color="red">
          {error}
        </Text>
      ) : null}
    </div>
  );
}
