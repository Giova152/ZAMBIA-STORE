import type {
  Locale,
  Order,
  PurchaseMotivation,
} from "@/types/store";

export type CelebrationThemeKey = PurchaseMotivation | "default";
export type CelebrationIcon =
  | "sparkles"
  | "gift"
  | "award"
  | "gem"
  | "heart"
  | "check";

export interface CelebrationTheme {
  key: CelebrationThemeKey;
  icon: CelebrationIcon;
  gradient: string;
  glow: string;
  accent: string;
  badge: string;
  seal: string;
  iconClass: string;
  motifLabel: string;
  title: string;
  body: string;
  tipTitle: string;
  tip: string;
}

interface CelebrationCopy {
  motifLabel: string;
  title: string;
  body: string;
  tipTitle: string;
  tip: string;
}

const VISUALS: Record<
  CelebrationThemeKey,
  Pick<
    CelebrationTheme,
    "icon" | "gradient" | "glow" | "accent" | "badge" | "seal" | "iconClass"
  >
> = {
  style_quotidien: {
    icon: "sparkles",
    gradient: "from-emeraldBrand-800 via-[#102A25] to-obsidian-900",
    glow: "bg-emerald-400/20",
    accent: "from-emerald-300 via-emerald-200 to-copper-100",
    badge: "border-emerald-200/25 bg-emerald-300/10 text-emerald-100",
    seal: "from-emerald-400/25 via-emerald-200/10 to-transparent",
    iconClass: "text-emerald-100",
  },
  cadeau: {
    icon: "gift",
    gradient: "from-[#3A1E14] via-[#251A17] to-obsidian-900",
    glow: "bg-copper-500/25",
    accent: "from-copper-100 via-amber-200 to-copper-500",
    badge: "border-copper-100/25 bg-copper-500/15 text-copper-100",
    seal: "from-copper-500/30 via-amber-200/10 to-transparent",
    iconClass: "text-copper-100",
  },
  qualite_matiere: {
    icon: "award",
    gradient: "from-[#0F2A25] via-emeraldBrand-800 to-obsidian-900",
    glow: "bg-teal-400/15",
    accent: "from-teal-200 via-emerald-200 to-copper-100",
    badge: "border-teal-200/25 bg-teal-300/10 text-teal-100",
    seal: "from-teal-400/25 via-emerald-200/10 to-transparent",
    iconClass: "text-teal-100",
  },
  edition_limitee: {
    icon: "gem",
    gradient: "from-[#2A1E14] via-[#1D1814] to-obsidian-900",
    glow: "bg-amber-400/20",
    accent: "from-amber-200 via-copper-100 to-copper-500",
    badge: "border-amber-200/25 bg-amber-300/10 text-amber-100",
    seal: "from-amber-400/25 via-amber-200/10 to-transparent",
    iconClass: "text-amber-100",
  },
  decouverte_marque: {
    icon: "heart",
    gradient: "from-[#15221F] via-[#101B18] to-obsidian-900",
    glow: "bg-rose-400/15",
    accent: "from-copper-100 via-rose-200 to-emerald-200",
    badge: "border-white/15 bg-white/10 text-sand-100",
    seal: "from-rose-400/20 via-copper-500/10 to-transparent",
    iconClass: "text-rose-100",
  },
  default: {
    icon: "check",
    gradient: "from-obsidian-900 via-emeraldBrand-800 to-[#2B1A12]",
    glow: "bg-copper-500/20",
    accent: "from-copper-100 via-emerald-200 to-amber-200",
    badge: "border-white/15 bg-white/10 text-sand-100",
    seal: "from-copper-500/25 via-emerald-200/10 to-transparent",
    iconClass: "text-sand-100",
  },
};

const COPY: Record<Locale, Record<CelebrationThemeKey, CelebrationCopy>> = {
  fr: {
    style_quotidien: {
      motifLabel: "Style du quotidien",
      title: "Votre nouveau basique d'atelier est en route !",
      body: "Merci d'avoir choisi ZAMBIA STORE pour élever votre vestiaire quotidien. Une pièce pensée pour durer, saison après saison.",
      tipTitle: "Le conseil atelier",
      tip: "Associez cette pièce à un jean brut et une veste structurée : un contraste simple qui donne une allure nette en toutes circonstances.",
    },
    cadeau: {
      motifLabel: "Attention personnalisée",
      title: "Un cadeau qui fera vraiment plaisir !",
      body: "Bravo pour cette attention personnalisée. Chaque détail est préparé avec soin pour créer une belle surprise.",
      tipTitle: "Votre astuce cadeau",
      tip: "Téléchargez le reçu ci-dessous pour le conserver à part : vous garderez toute la surprise intacte au moment de l'ouverture.",
    },
    qualite_matiere: {
      motifLabel: "Exigence textile",
      title: "Félicitations pour votre exigence textile !",
      body: "Vous avez choisi un coton au grammage vérifié et une coupe maîtrisée. La différence se sentira dès le premier porté.",
      tipTitle: "Votre matière",
      tip: "Matière sélectionnée : {materials}. Pour préserver la tenue : lavage à 30°C sur l'envers et séchage à l'air libre.",
    },
    edition_limitee: {
      motifLabel: "Édition capsule",
      title: "Bienvenue dans le cercle Capsule ZAMBIA",
      body: "Votre sélection fait partie de nos créations validées en série maîtrisée. Merci de valoriser le design indépendant.",
      tipTitle: "Pièce de caractère",
      tip: "Conservez votre référence de commande : elle accompagne votre pièce et vous permet de retrouver son suivi à tout moment.",
    },
    decouverte_marque: {
      motifLabel: "Première découverte",
      title: "Bienvenue dans la communauté ZAMBIA STORE !",
      body: "Merci pour votre confiance dès cette première découverte. Nous avons hâte de voir votre pièce prendre vie dans votre vestiaire.",
      tipTitle: "Votre avantage fidélité",
      tip: "Profitez du code ZAMBIA10 sur votre prochaine commande pour compléter votre vestiaire.",
    },
    default: {
      motifLabel: "Commande confirmée",
      title: "Félicitations pour votre commande !",
      body: "Votre commande est bien confirmée. Notre atelier prépare votre pièce avec le plus grand soin.",
      tipTitle: "Prochaine étape",
      tip: "Suivez la préparation et l'expédition de votre commande à tout moment depuis votre espace de suivi.",
    },
  },
  en: {
    style_quotidien: {
      motifLabel: "Everyday style",
      title: "Your new atelier essential is on its way!",
      body: "Thank you for choosing ZAMBIA STORE to elevate your daily wardrobe. A piece designed to last, season after season.",
      tipTitle: "Atelier styling tip",
      tip: "Pair this piece with raw denim and a structured jacket: a simple contrast that delivers a sharp look in any setting.",
    },
    cadeau: {
      motifLabel: "Thoughtful gift",
      title: "A gift they will truly love!",
      body: "Well done on this thoughtful choice. Every detail is prepared with care to create a wonderful surprise.",
      tipTitle: "Gift tip",
      tip: "Download the receipt below and keep it separate: the surprise will stay completely intact when the parcel is opened.",
    },
    qualite_matiere: {
      motifLabel: "Textile standards",
      title: "Congratulations on your textile standards!",
      body: "You chose verified-weight cotton and a masterfully tailored cut. You will feel the difference from the very first wear.",
      tipTitle: "Your fabric",
      tip: "Selected material: {materials}. To preserve its shape: wash at 30°C inside out and air dry.",
    },
    edition_limitee: {
      motifLabel: "Capsule edition",
      title: "Welcome to the ZAMBIA Capsule circle",
      body: "Your selection is part of our curated creations released in limited runs. Thank you for supporting independent design.",
      tipTitle: "A distinctive piece",
      tip: "Keep your order reference: it accompanies your piece and lets you track it at any time.",
    },
    decouverte_marque: {
      motifLabel: "First discovery",
      title: "Welcome to the ZAMBIA STORE community!",
      body: "Thank you for trusting us on this first discovery. We cannot wait to see your piece come to life in your wardrobe.",
      tipTitle: "Your loyalty perk",
      tip: "Enjoy code ZAMBIA10 on your next order to complete your wardrobe.",
    },
    default: {
      motifLabel: "Order confirmed",
      title: "Congratulations on your order!",
      body: "Your order is confirmed. Our atelier is preparing your piece with the utmost care.",
      tipTitle: "Next step",
      tip: "Track the preparation and shipping of your order at any time from your tracking page.",
    },
  },
  es: {
    style_quotidien: {
      motifLabel: "Estilo diario",
      title: "¡Tu nuevo básico de atelier está en camino!",
      body: "Gracias por elegir ZAMBIA STORE para elevar tu armario diario. Una pieza pensada para durar temporada tras temporada.",
      tipTitle: "Consejo de atelier",
      tip: "Combina esta pieza con vaquero crudo y una chaqueta estructurada: un contraste sencillo que da un look impecable en cualquier ocasión.",
    },
    cadeau: {
      motifLabel: "Atención personalizada",
      title: "¡Un regalo que de verdad ilusionará!",
      body: "Enhorabuena por esta atención personalizada. Cada detalle se prepara con cuidado para crear una gran sorpresa.",
      tipTitle: "Consejo para el regalo",
      tip: "Descarga el recibo de abajo y guárdalo aparte: mantendrás toda la sorpresa intacta al abrir el paquete.",
    },
    qualite_matiere: {
      motifLabel: "Exigencia textil",
      title: "¡Enhorabuena por tu exigencia textil!",
      body: "Has elegido algodón con gramaje verificado y un corte cuidado. La diferencia se notará desde el primer uso.",
      tipTitle: "Tu material",
      tip: "Material seleccionado: {materials}. Para conservar su forma: lavar a 30°C del revés y secar al aire.",
    },
    edition_limitee: {
      motifLabel: "Edición cápsula",
      title: "Bienvenido al círculo Capsule ZAMBIA",
      body: "Tu selección forma parte de nuestras creaciones validadas en series limitadas. Gracias por apoyar el diseño independiente.",
      tipTitle: "Pieza con carácter",
      tip: "Guarda tu referencia de pedido: acompaña a tu pieza y te permite consultar su seguimiento en cualquier momento.",
    },
    decouverte_marque: {
      motifLabel: "Primer descubrimiento",
      title: "¡Bienvenido a la comunidad ZAMBIA STORE!",
      body: "Gracias por confiar en nosotros en este primer descubrimiento. Nos encantará ver tu pieza cobrar vida en tu armario.",
      tipTitle: "Tu ventaja de fidelidad",
      tip: "Disfruta del código ZAMBIA10 en tu próximo pedido para completar tu armario.",
    },
    default: {
      motifLabel: "Pedido confirmado",
      title: "¡Enhorabuena por tu pedido!",
      body: "Tu pedido está confirmado. Nuestro atelier prepara tu pieza con el máximo cuidado.",
      tipTitle: "Siguiente paso",
      tip: "Sigue la preparación y el envío de tu pedido en cualquier momento desde tu página de seguimiento.",
    },
  },
  pt: {
    style_quotidien: {
      motifLabel: "Estilo diário",
      title: "O seu novo básico de atelier está a caminho!",
      body: "Obrigado por escolher a ZAMBIA STORE para elevar o seu guarda-roupa diário. Uma peça pensada para durar, estação após estação.",
      tipTitle: "Dica de atelier",
      tip: "Combine esta peça com ganga crua e um blazer estruturado: um contraste simples que cria um visual impecável em qualquer ocasião.",
    },
    cadeau: {
      motifLabel: "Atenção personalizada",
      title: "Um presente que vai encantar de verdade!",
      body: "Parabéns por esta atenção personalizada. Cada detalhe é preparado com cuidado para criar uma bela surpresa.",
      tipTitle: "Dica de presente",
      tip: "Descarregue o recibo abaixo e guarde-o à parte: a surpresa ficará totalmente intacta no momento da abertura.",
    },
    qualite_matiere: {
      motifLabel: "Exigência têxtil",
      title: "Parabéns pela sua exigência têxtil!",
      body: "Escolheu algodão com gramagem verificada e um corte cuidadoso. A diferença sentir-se-á logo no primeiro uso.",
      tipTitle: "O seu tecido",
      tip: "Material selecionado: {materials}. Para preservar a forma: lavar a 30°C do avesso e secar ao ar.",
    },
    edition_limitee: {
      motifLabel: "Edição cápsula",
      title: "Bem-vindo ao círculo Capsule ZAMBIA",
      body: "A sua seleção faz parte das nossas criações validadas em séries limitadas. Obrigado por valorizar o design independente.",
      tipTitle: "Peça com carácter",
      tip: "Guarde a sua referência de encomenda: acompanha a sua peça e permite consultar o seguimento a qualquer momento.",
    },
    decouverte_marque: {
      motifLabel: "Primeira descoberta",
      title: "Bem-vindo à comunidade ZAMBIA STORE!",
      body: "Obrigado pela confiança nesta primeira descoberta. Mal podemos esperar por ver a sua peça ganhar vida no seu guarda-roupa.",
      tipTitle: "A sua vantagem de fidelidade",
      tip: "Aproveite o código ZAMBIA10 na próxima encomenda para completar o seu guarda-roupa.",
    },
    default: {
      motifLabel: "Encomenda confirmada",
      title: "Parabéns pela sua encomenda!",
      body: "A sua encomenda está confirmada. O nosso atelier prepara a sua peça com todo o cuidado.",
      tipTitle: "Próximo passo",
      tip: "Acompanhe a preparação e o envio da sua encomenda a qualquer momento na sua página de seguimento.",
    },
  },
};

const MATERIAL_FALLBACK: Record<Locale, string> = {
  fr: "coton sélectionné par l'atelier",
  en: "cotton selected by our atelier",
  es: "algodón seleccionado por el atelier",
  pt: "algodão selecionado pelo atelier",
};

export function getOrderMotivation(order: Order): CelebrationThemeKey {
  return order.purchaseMotivation || order.consumerAnswer?.motivation || "default";
}

export function getCelebrationTheme(
  order: Order,
  locale: Locale
): CelebrationTheme {
  const key = getOrderMotivation(order);
  const copy = COPY[locale]?.[key] || COPY.en[key] || COPY.en.default;
  const visuals = VISUALS[key] || VISUALS.default;
  const materials = Array.from(
    new Set(
      order.items
        .map((item) => item.material?.trim())
        .filter((material): material is string => Boolean(material))
    )
  ).join(", ");

  return {
    key,
    ...visuals,
    ...copy,
    tip: copy.tip.replace(
      "{materials}",
      materials || MATERIAL_FALLBACK[locale] || MATERIAL_FALLBACK.en
    ),
  };
}
