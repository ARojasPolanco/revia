import type { ReactNode } from 'react';

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="scroll-mt-32" id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
