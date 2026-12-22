import { createContactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import { Button, Card, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type SubmitEvent, useRef, useState } from 'react';
import type * as z from 'zod/v4';

import {
  getContactErrorMessage,
  useSendContactMessageMutation,
} from '@/features/help/api/use-contact';
import {
  ContactField,
  type ContactFormValues,
} from '@/features/help/ui/contact-field.component';

const EMPTY_FORM: ContactFormValues = {
  name: '',
  surname: '',
  email: '',
  subject: '',
  message: '',
};

type ContactFormProps = {
  /** Datos de la sesión con los que prerrellenar el formulario, si los hay. */
  initialValues?: Partial<ContactFormValues>;
  /** `h1` en /contact, donde el formulario es el encabezado de la página. Sin él no hay título: en ajustes lo pone la página. */
  titleAs?: 'h1';
};

/** Formulario de contacto compartido por /contact y ajustes › recursos. */
export function ContactForm({ initialValues, titleAs }: ContactFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ContactFormValues>({
    ...EMPTY_FORM,
    ...initialValues,
  });
  const [issues, setIssues] = useState<z.core.$ZodIssue[]>([]);
  const sendMessage = useSendContactMessageMutation();
  // Al enviar, y al volver, desaparece el botón pulsado: el foco pasa a la tarjeta, que se queda.
  const cardRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = createContactMessageSchema.safeParse(form);
    setIssues(result.error?.issues ?? []);

    if (result.success) {
      sendMessage.mutate(result.data, {
        onSuccess: () => {
          setForm({ ...EMPTY_FORM, ...initialValues });
          cardRef.current?.focus();
        },
      });
    }
  };

  if (sendMessage.isSuccess) {
    return (
      <Card
        ref={cardRef}
        tabIndex={-1}
        size="3"
        className="border-highlight/25 w-full max-w-md border"
      >
        <Text as="p" size="3" className="leading-relaxed">
          {t('contact.success_message')}
        </Text>
        <Button
          mt="4"
          variant="outline"
          color="gray"
          onClick={() => {
            sendMessage.reset();
            cardRef.current?.focus();
          }}
        >
          {t('contact.send_another')}
        </Button>
      </Card>
    );
  }

  const fieldProps = (name: keyof ContactFormValues) => ({
    name,
    value: form[name],
    issues,
    onChange: (value: string) => setForm(prev => ({ ...prev, [name]: value })),
  });

  return (
    <Card
      ref={cardRef}
      tabIndex={-1}
      size="3"
      className="border-foreground/10 to-page/65 from-raised/55 w-full max-w-md border bg-linear-to-br"
    >
      <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
        {titleAs ? (
          <Heading
            as={titleAs}
            size="5"
            align="center"
            className="font-one-piece text-highlight"
          >
            {t('contact.title')}
          </Heading>
        ) : null}

        <ContactField
          {...fieldProps('name')}
          label={t('auth.first_name')}
          placeholder={t('auth.first_name_placeholder')}
        />
        <ContactField
          {...fieldProps('surname')}
          label={t('auth.last_name')}
          placeholder={t('auth.last_name_placeholder')}
        />
        <ContactField
          {...fieldProps('email')}
          label={t('auth.email')}
          placeholder={t('auth.email_placeholder')}
        />
        <ContactField
          {...fieldProps('subject')}
          label={t('contact.subject')}
          placeholder={t('contact.subject_placeholder')}
        />
        <ContactField
          {...fieldProps('message')}
          label={t('contact.message')}
          placeholder={t('contact.area_message')}
        />

        {sendMessage.isError ? (
          <Text as="p" role="alert" size="2" color="red">
            {getContactErrorMessage(sendMessage.error, t)}
          </Text>
        ) : null}

        <Button
          type="submit"
          color="orange"
          size="3"
          loading={sendMessage.isPending}
        >
          {t('contact.button')}
        </Button>
      </form>
    </Card>
  );
}
