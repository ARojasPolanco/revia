import { PlaceholderPage } from '@/components/PlaceholderPage';

export default function TermsPage() {
  return (
    <PlaceholderPage
      description="Acá vamos a publicar las condiciones de uso de REBIA, incluyendo reglas de publicación, compra, entrega, pagos y disputas."
      eyebrow="Legal"
      sections={[
        'Uso de la plataforma',
        'Requisitos de las cuentas',
        'Publicaciones y moderación',
        'Compra y pagos',
        'Entrega y reclamos',
        'Cobros',
        'Conductas prohibidas',
        'Responsabilidad y jurisdicción',
      ]}
      title="Términos y condiciones"
    />
  );
}
