"use client";

import React from "react";
import { useStore } from "@/context/StoreContext";

export default function LegalPage() {
  const { locale, settings } = useStore();
  const isFr = locale === "fr";
  const isEs = locale === "es";
  const isPt = locale === "pt";

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-obsidian-900 sm:text-4xl">
          {isFr
            ? "Informations légales, Livraison, Retours & Confidentialité"
            : isEs
            ? "Información legal, envíos, devoluciones y privacidad"
            : isPt
            ? "Informações legais, entregas, devoluções e privacidade"
            : "Legal Notice, Shipping, Returns & Privacy"}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {isFr
            ? "Conditions générales de livraison, retours, confidentialité et mentions légales de la boutique officielle ZAMBIA STORE."
            : isEs
            ? "Condiciones generales de envío, devoluciones, privacidad y aviso legal de la tienda oficial ZAMBIA STORE."
            : isPt
            ? "Termos gerais de entrega, devoluções, privacidade e informações legais da loja oficial ZAMBIA STORE."
            : "Official shipping, returns, privacy, and legal policies of ZAMBIA STORE."}
        </p>
      </div>

      <section id="livraison" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {isFr
            ? "1. Livraison & Production"
            : isEs
            ? "1. Envío y producción"
            : isPt
            ? "1. Entrega e produção"
            : "1. Shipping & Production"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-obsidian-700">
          {isFr
            ? "La livraison standard est offerte dès 52 500 FCFA d'achat (3 200 FCFA en dessous). Chaque pièce est confectionnée à la demande dans notre atelier ; les délais d'expédition et de livraison applicables à votre destination sont confirmés par e-mail à la validation de la commande, avec un numéro de suivi lorsque le colis est expédié."
            : isEs
            ? "El envío estándar es gratuito a partir de 52 500 FCFA (3 200 FCFA por debajo). Cada pieza se confecciona bajo pedido en nuestro taller; los plazos de expedición y entrega para su destino se confirman por correo electrónico al validar el pedido, con número de seguimiento."
            : isPt
            ? "O envio padrão é gratuito a partir de 52 500 FCFA (3 200 FCFA abaixo). Cada peça é confecionada por encomenda no nosso atelier; os prazos de expedição e entrega para o seu destino são confirmados por e-mail na validação da encomenda, com número de seguimento."
            : "Standard shipping is free from 52,500 FCFA (3,200 FCFA below). Each piece is made to order in our atelier; shipping and delivery times for your destination are confirmed by email when your order is validated, together with a tracking number once dispatched."}
        </p>
      </section>

      <section id="retours" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {isFr
            ? "2. Retours & Échanges"
            : isEs
            ? "2. Devoluciones y cambios"
            : isPt
            ? "2. Devoluções e trocas"
            : "2. Returns & Exchanges"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-obsidian-700">
          {isFr
            ? "Vous disposez d'une garantie 30 jours satisfait ou remboursé pour demander un échange ou un remboursement sur les pièces non personnalisées, via notre formulaire SAV en indiquant la référence de commande. Les pièces personnalisées (flocage, écusson) sont couvertes en cas de défaut qualité. Le remboursement est déclenché sous 24h maximum sur le moyen de paiement d'origine après validation du dossier."
            : isEs
            ? "Dispone de una garantía de 30 días satisfacción o reembolso para solicitar un cambio o reembolso en las piezas no personalizadas a través de nuestro formulario de atención al cliente, indicando la referencia del pedido. Las piezas personalizadas están cubiertas en caso de defecto de calidad. El reembolso se realiza en el método de pago original tras recibir y comprobar la devolución."
            : isPt
            ? "Beneficia de uma garantia de 30 dias satisfeito ou reembolsado para pedir uma troca ou reembolso nas peças não personalizadas através do nosso formulário de apoio ao cliente, indicando a referência da encomenda. As peças personalizadas estão cobertas em caso de defeito de qualidade. O reembolso é efetuado no meio de pagamento original após receção e verificação da devolução."
            : "Non-customized garments benefit from a 30-day satisfaction or money-back guarantee: request an exchange or refund through our support form using your order reference. Customized items (prints, patches) are covered in the event of a quality defect. Refunds are issued to the original payment method once the return has been received and checked."}
        </p>
      </section>

      <section id="confidentialite" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {isFr
            ? "3. Confidentialité & Consentement"
            : isEs
            ? "3. Privacidad y consentimiento"
            : isPt
            ? "3. Privacidade e consentimento"
            : "3. Privacy & Consent"}
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-obsidian-700">
          <li>
            {isFr
              ? "Aucun numéro de carte bancaire n'est jamais collecté ni stocké par ZAMBIA STORE : les paiements sont traités par nos prestataires certifiés (Stripe, FeexPay)."
              : isEs
              ? "ZAMBIA STORE nunca recopila ni almacena números de tarjeta: los pagos son procesados por proveedores certificados (Stripe, FeexPay)."
              : isPt
              ? "A ZAMBIA STORE nunca recolhe nem armazena números de cartão: os pagamentos são processados por prestadores certificados (Stripe, FeexPay)."
              : "No payment card numbers are ever collected or stored by ZAMBIA STORE: payments are processed by certified providers (Stripe, FeexPay)."}
          </li>
          <li>
            {isFr
              ? "Les données de commande et de compte servent uniquement à traiter vos achats, livraisons, retours et à sécuriser votre espace client."
              : isEs
              ? "Los datos de pedido y cuenta se utilizan únicamente para gestionar sus compras, entregas, devoluciones y proteger su área de cliente."
              : isPt
              ? "Os dados de encomenda e conta servem apenas para tratar as suas compras, entregas, devoluções e proteger a sua área de cliente."
              : "Order and account data are used solely to process your purchases, deliveries, returns, and secure your customer account."}
          </li>
          <li>
            {isFr
              ? "L'étude de consommation lors de la commande est strictement facultative et soumise à un consentement explicite. Vous pouvez demander l'accès, la rectification, l'effacement ou la portabilité de vos données en écrivant à notre service client."
              : isEs
              ? "El estudio de consumo en el pedido es estrictamente opcional y requiere consentimiento explícito. Puede solicitar acceso, rectificación, supresión o portabilidad de sus datos escribiendo a nuestro servicio de atención al cliente."
              : isPt
              ? "O estudo de consumo na encomenda é estritamente facultativo e sujeito a consentimento explícito. Pode solicitar acesso, retificação, apagamento ou portabilidade dos seus dados através do nosso serviço de apoio ao cliente."
              : "The checkout consumer study is strictly optional and requires explicit consent. You may request access, rectification, erasure, or portability of your data by contacting our customer service."}
          </li>
          <li>
            {isFr
              ? "Seuls les cookies strictement nécessaires au fonctionnement (langue, panier, préférences d'affichage) sont utilisés."
              : isEs
              ? "Solo se utilizan las cookies estrictamente necesarias para el funcionamiento (idioma, carrito, preferencias de visualización)."
              : isPt
              ? "São utilizados apenas os cookies estritamente necessários ao funcionamento (idioma, carrinho, preferências de visualização)."
              : "Only cookies strictly necessary for operation (language, cart, display preferences) are used."}
          </li>
        </ul>
      </section>

      <section id="mentions" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {isFr
            ? "4. Mentions légales"
            : isEs
            ? "4. Aviso legal"
            : isPt
            ? "4. Informações legais"
            : "4. Legal Notice"}
        </h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-obsidian-700">
          <p>
            {isFr
              ? `Éditeur : ${settings.storeName} — Maison textile & personnalisation.`
              : isEs
              ? `Editor: ${settings.storeName} — Casa textil y personalización.`
              : isPt
              ? `Editor: ${settings.storeName} — Casa têxtil e personalização.`
              : `Publisher: ${settings.storeName} — Textile house & customization.`}
          </p>
          <p>
            {isFr
              ? "Hébergement : Vercel Inc. Les informations d'immatriculation et l'adresse du siège peuvent être obtenues auprès du service client."
              : isEs
              ? "Alojamiento: Vercel Inc. Los datos de registro y la dirección de la sede pueden solicitarse al servicio de atención al cliente."
              : isPt
              ? "Alojamento: Vercel Inc. Os dados de registo e o endereço da sede podem ser solicitados ao serviço de apoio ao cliente."
              : "Hosting: Vercel Inc. Registration details and registered office address are available from customer service."}
          </p>
          <p>
            {isFr
              ? "Service client : "
              : isEs
              ? "Atención al cliente: "
              : isPt
              ? "Apoio ao cliente: "
              : "Customer service: "}
            <span className="font-semibold">{settings.supportEmail}</span>
          </p>
        </div>
      </section>
    </div>
  );
}
