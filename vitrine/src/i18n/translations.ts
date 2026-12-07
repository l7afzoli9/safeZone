export type Lang = 'fr' | 'en' | 'ar';

export interface TranslationContent {
  meta: {
    title: string;
    dir: 'ltr' | 'rtl';
  };
  nav: {
    features: string;
    safety: string;
    privacy: string;
    faq: string;
    openApp: string;
    themeLight: string;
    themeDark: string;
    menuOpen: string;
    menuClose: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    lead: string;
    ctaPrimary: string;
    ctaSecondary: string;
    trust: [string, string, string];
  };
  phone: {
    greeting: string;
    heroTitle: string;
    heroSub: string;
    heroCta: string;
    holdPrompt: string;
    holding: string;
    tierGreen: string;
    tierYellow: string;
    tierRed: string;
    tierGreenMsg: string;
    tierYellowMsg: string;
    tierRedMsg: string;
    policeLabel: string;
    gendarmerieLabel: string;
    recentTitle: string;
    recentItems: Array<{
      zone: string;
      type: string;
      slot: string;
      ago: string;
    }>;
  };
  disclaimer: {
    text: string;
  };
  bento: {
    sectionTitle: string;
    sectionLead: string;
    cardA: {
      badge: string;
      title: string;
      desc: string;
      slots: [string, string, string, string];
      zones: [string, string, string];
      offlineBadge: string;
      densityLabel: string;
    };
    cardB: {
      badge: string;
      title: string;
      desc: string;
      steps: [string, string, string];
      note: string;
    };
    cardC: {
      badge: string;
      title: string;
      desc: string;
      stationName: string;
      distance: string;
      action: string;
    };
    cardD: {
      badge: string;
      title: string;
      desc: string;
      chips: [string, string];
    };
  };
  safetySpotlight: {
    headline: string;
    lead: string;
    holdInstruction: string;
    holdingLabel: string;
    tiers: {
      green: {
        label: string;
        status: string;
        summary: string;
        bullets: [string, string];
      };
      yellow: {
        label: string;
        status: string;
        summary: string;
        bullets: [string, string];
      };
      red: {
        label: string;
        status: string;
        summary: string;
        bullets: [string, string];
      };
    };
  };
  privacy: {
    title: string;
    lead: string;
    items: Array<{
      title: string;
      desc: string;
    }>;
  };
  install: {
    title: string;
    lead: string;
    iosTab: string;
    androidTab: string;
    iosSteps: Array<{
      title: string;
      desc: string;
    }>;
    androidSteps: Array<{
      title: string;
      desc: string;
    }>;
  };
  faq: {
    title: string;
    items: Array<{
      q: string;
      a: string;
    }>;
  };
  closing: {
    headline: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
  };
  footer: {
    privacyNote: string;
    attribution: string;
  };
}

export const TRANSLATIONS: Record<Lang, TranslationContent> = {
  fr: {
    meta: {
      title: "AMIN — Circulez l'esprit tranquille",
      dir: 'ltr',
    },
    nav: {
      features: 'Fonctionnalités',
      safety: 'Sécurité',
      privacy: 'Confidentialité',
      faq: 'FAQ',
      openApp: "Ouvrir l'app",
      themeLight: 'Passer au mode clair',
      themeDark: 'Passer au mode sombre',
      menuOpen: 'Ouvrir le menu',
      menuClose: 'Fermer le menu',
    },
    hero: {
      eyebrow: 'PWA GRATUITE · MAROC · SANS COMPTE',
      headline: "Circulez l'esprit tranquille.",
      lead: 'Carte communautaire des quartiers, signalements anonymes en 3 étapes et mode sécurité 3 niveaux — sans jamais collecter votre identité.',
      ctaPrimary: 'Lancer AMIN (PWA)',
      ctaSecondary: 'Voir la démo interactive',
      trust: ['100% Anonyme', 'Fonctionne hors-ligne', 'FR · EN · العربية'],
    },
    phone: {
      greeting: 'Bonsoir · Casablanca',
      heroTitle: 'Signaler un fait',
      heroSub: '3 étapes · 0 donnée personnelle',
      heroCta: 'Démarrer',
      holdPrompt: 'Maintenir 0,8 s pour activer',
      holding: 'Maintien en cours…',
      tierGreen: 'Vert',
      tierYellow: 'Jaune',
      tierRed: 'Rouge',
      tierGreenMsg: 'Tout va bien · Mode veille actif',
      tierYellowMsg: 'Mal à l’aise · Brouillon WhatsApp prêt',
      tierRedMsg: 'Danger immédiat · Appel 19 & capture locale',
      policeLabel: 'Police',
      gendarmerieLabel: 'Gendarmerie',
      recentTitle: 'Signalements récents · Casablanca',
      recentItems: [
        { zone: 'Maârif', type: 'Éclairage défaillant', slot: 'Soirée', ago: '14 min' },
        { zone: 'Sidi Belyout', type: 'Zone isolée', slot: 'Nuit', ago: '38 min' },
        { zone: 'Roches Noires', type: 'Harcèlement signalé', slot: 'Soirée', ago: '1 h' },
      ],
    },
    disclaimer: {
      text: 'Amin complète les services officiels (Police 19 · Gendarmerie Royale 177) sans jamais les remplacer.',
    },
    bento: {
      sectionTitle: 'Conçue pour les trajets du quotidien.',
      sectionLead: 'Des outils lisibles en un coup d’œil, utilisables d’une seule main et opérationnels même avec un réseau instable.',
      cardA: {
        badge: 'CARTE & ITINÉRAIRES',
        title: 'Carte de vigilance par quartier et créneau horaire',
        desc: 'Consultez la densité des signalements à Casablanca selon le moment de la journée, avec tuiles vectorielles embarquées PMTiles.',
        slots: ['Matin', 'Après-midi', 'Soirée', 'Nuit'],
        zones: ['Maârif', 'Sidi Belyout', 'Roches Noires'],
        offlineBadge: 'PMTiles hors-ligne',
        densityLabel: 'Indice de vigilance',
      },
      cardB: {
        badge: 'SIGNALEMENT ANONYME',
        title: 'Signaler en 3 étapes, sans texte libre ni GPS exact',
        desc: 'Aucune zone de texte susceptible d’exposer une identité et aucune coordonnée précise enregistrée par défaut.',
        steps: ["1. Type d'incident", '2. Quartier approximatif', '3. Créneau horaire'],
        note: 'Données agrégées par zone · 0 PII',
      },
      cardC: {
        badge: 'POINTS D’APPUI',
        title: 'Postes de police et gendarmerie à proximité',
        desc: 'Repérez le poste DGSN ou la brigade la plus proche et lancez l’itinéraire en un geste.',
        stationName: 'Arrondissement Maârif · DGSN',
        distance: 'Poste proche · 650 m',
        action: 'Itinéraire',
      },
      cardD: {
        badge: 'PWA HORS-LIGNE',
        title: 'Installation instantanée, sans boutique d’applications',
        desc: 'Ajoutez AMIN à votre écran d’accueil sur iOS ou Android. Carte de base et numéros d’urgence restent accessibles hors connexion.',
        chips: ['< 2 Mo en cache', 'Numéros 19 / 177 hors-ligne'],
      },
    },
    safetySpotlight: {
      headline: 'Un geste maintenu 0,8 s. Zéro déclenchement accidentel.',
      lead: 'Testez les trois niveaux ci-dessous en cliquant ou en maintenant le sélecteur, exactement comme dans l’application.',
      holdInstruction: 'Cliquez ou maintenez 0,8 s sur un niveau',
      holdingLabel: 'Validation 0,8 s…',
      tiers: {
        green: {
          label: 'Vert · Tout va bien',
          status: 'État nominal',
          summary: 'L’application reste discrète. Aucun message préparé, aucune capture active.',
          bullets: [
            'Accès direct aux numéros 19 et 177 en haut de l’écran.',
            'Aucune consommation de batterie en arrière-plan.',
          ],
        },
        yellow: {
          label: 'Jaune · Mal à l’aise',
          status: 'Vigilance renforcée',
          summary: 'Prépare instantanément des brouillons WhatsApp avec votre position approximative pour vos contacts de confiance.',
          bullets: [
            'Vous choisissez quand appuyer sur Envoyer dans WhatsApp.',
            'Raccourci visible vers le poste de police le plus proche.',
          ],
        },
        red: {
          label: 'Rouge · Danger immédiat',
          status: 'Alerte prioritaire',
          summary: 'Affiche un bouton géant d’appel direct au 19, prépare l’alerte WhatsApp et active la capture photo 100 % locale.',
          bullets: [
            'Appel direct 19 (Police) ou 177 (Gendarmerie) en un toucher.',
            'Captures double caméra conservées uniquement sur votre appareil.',
          ],
        },
      },
    },
    privacy: {
      title: 'La confidentialité comme architecture, pas comme promesse.',
      lead: 'Chaque choix technique d’AMIN vise à rendre impossible la collecte de votre identité.',
      items: [
        {
          title: 'Aucun compte requis',
          desc: 'Utilisez et signalez sans nom, e-mail ni numéro de téléphone.',
        },
        {
          title: 'Localisation quantifiée',
          desc: 'Les signalements sont rattachés au quartier et au créneau horaire, jamais à une adresse exacte par défaut.',
        },
        {
          title: 'Captures 100 % locales',
          desc: 'Les photos du mode Rouge restent en mémoire sur votre appareil et ne sont jamais envoyées automatiquement.',
        },
        {
          title: 'Contrôle total de vos données',
          desc: 'Export JSON et suppression complète en un clic depuis les paramètres.',
        },
      ],
    },
    install: {
      title: 'Installer sur votre téléphone',
      lead: 'Ajoutez AMIN à votre écran d’accueil en 15 secondes, sans passer par un store.',
      iosTab: 'iPhone (Safari)',
      androidTab: 'Android (Chrome)',
      iosSteps: [
        {
          title: '1. Ouvrir dans Safari',
          desc: 'Accédez à AMIN depuis Safari sur votre iPhone ou iPad.',
        },
        {
          title: '2. Toucher Partager',
          desc: 'Appuyez sur l’icône de partage en bas de l’écran.',
        },
        {
          title: '3. Sur l’écran d’accueil',
          desc: 'Sélectionnez « Sur l’écran d’accueil » puis confirmez.',
        },
      ],
      androidSteps: [
        {
          title: '1. Ouvrir dans Chrome',
          desc: 'Accédez à AMIN depuis Google Chrome sur Android.',
        },
        {
          title: '2. Menu ⋮ en haut',
          desc: 'Touchez le bouton menu ou la bannière d’installation.',
        },
        {
          title: '3. Installer l’application',
          desc: 'Confirmez « Installer » : l’icône AMIN apparaît aussitôt.',
        },
      ],
    },
    faq: {
      title: 'Questions fréquentes',
      items: [
        {
          q: 'Faut-il créer un compte ou donner son numéro pour utiliser AMIN ?',
          a: 'Non. Aucun compte, e-mail ou numéro de téléphone n’est demandé pour consulter la carte, signaler un incident ou utiliser le mode sécurité.',
        },
        {
          q: 'AMIN remplace-t-elle la Police (19) ou la Gendarmerie Royale (177) ?',
          a: 'Jamais. AMIN est un outil communautaire d’information et de préparation qui facilite l’appel direct au 19 ou au 177 en cas d’urgence.',
        },
        {
          q: 'Quelles villes sont couvertes aujourd’hui ?',
          a: 'Casablanca dispose de la carte thermique complète par quartier. Rabat et Marrakech sont disponibles en aperçu progressif.',
        },
        {
          q: 'L’application fonctionne-t-elle sans connexion internet ?',
          a: 'Oui. Une fois installée en PWA, la carte vectorielle embarquée, vos contacts d’urgence et les boutons d’appel 19/177 restent accessibles hors-ligne.',
        },
        {
          q: 'Comment fonctionnent les alertes WhatsApp en mode Jaune et Rouge ?',
          a: 'AMIN génère un brouillon WhatsApp pré-rempli avec votre position approximative pour vos contacts enregistrés localement. Aucun message n’est envoyé à votre insu.',
        },
      ],
    },
    closing: {
      headline: 'Prêt·e pour des trajets plus sereins ?',
      lead: 'Ouvrez AMIN directement dans votre navigateur ou installez la PWA en quelques secondes.',
      primaryCta: "Ouvrir l'application AMIN",
      secondaryCta: 'Installer sur mobile',
    },
    footer: {
      privacyNote: 'Zéro compte · Zéro traceur publicitaire · Données locales maîtrisées',
      attribution: 'Conçu pour les résident·es et usager·ères au Maroc · Casablanca',
    },
  },
  en: {
    meta: {
      title: 'AMIN — Move around with peace of mind',
      dir: 'ltr',
    },
    nav: {
      features: 'Features',
      safety: 'Safety',
      privacy: 'Privacy',
      faq: 'FAQ',
      openApp: 'Open app',
      themeLight: 'Switch to light mode',
      themeDark: 'Switch to dark mode',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
    },
    hero: {
      eyebrow: 'FREE PWA · MOROCCO · NO ACCOUNT',
      headline: 'Move around with peace of mind.',
      lead: 'Community neighborhood map, 3-step anonymous reports, and a 3-tier personal safety mode — without ever collecting your identity.',
      ctaPrimary: 'Launch AMIN (PWA)',
      ctaSecondary: 'Try interactive demo',
      trust: ['100% Anonymous', 'Works offline', 'FR · EN · العربية'],
    },
    phone: {
      greeting: 'Good evening · Casablanca',
      heroTitle: 'Report an incident',
      heroSub: '3 steps · 0 personal data',
      heroCta: 'Start',
      holdPrompt: 'Press & hold 0.8 s to switch',
      holding: 'Holding…',
      tierGreen: 'Green',
      tierYellow: 'Yellow',
      tierRed: 'Red',
      tierGreenMsg: 'All clear · Standby mode active',
      tierYellowMsg: 'Uncomfortable · WhatsApp draft ready',
      tierRedMsg: 'Immediate danger · Call 19 & local capture',
      policeLabel: 'Police',
      gendarmerieLabel: 'Gendarmerie',
      recentTitle: 'Recent reports · Casablanca',
      recentItems: [
        { zone: 'Maârif', type: 'Poor street lighting', slot: 'Evening', ago: '14m' },
        { zone: 'Sidi Belyout', type: 'Isolated area', slot: 'Night', ago: '38m' },
        { zone: 'Roches Noires', type: 'Harassment reported', slot: 'Evening', ago: '1h' },
      ],
    },
    disclaimer: {
      text: 'Amin complements official emergency services (Police 19 · Royal Gendarmerie 177) and never replaces them.',
    },
    bento: {
      sectionTitle: 'Built for everyday commutes.',
      sectionLead: 'Scannable at a glance, comfortable one-handed, and dependable even on an unstable mobile connection.',
      cardA: {
        badge: 'MAP & ROUTES',
        title: 'Neighborhood awareness heatmap by time of day',
        desc: 'Check incident density across Casablanca by time window, powered by embedded offline PMTiles vector maps.',
        slots: ['Morning', 'Afternoon', 'Evening', 'Night'],
        zones: ['Maârif', 'Sidi Belyout', 'Roches Noires'],
        offlineBadge: 'Offline PMTiles',
        densityLabel: 'Awareness index',
      },
      cardB: {
        badge: 'ANONYMOUS REPORTING',
        title: 'Report in 3 steps, no free-text PII or exact GPS',
        desc: 'No open text boxes that could leak identity, and no exact street coordinates stored by default.',
        steps: ['1. Incident type', '2. Approximate area', '3. Time window'],
        note: 'Aggregated by zone · 0 PII',
      },
      cardC: {
        badge: 'SAFE STATIONS',
        title: 'Nearby police and gendarmerie stations',
        desc: 'Locate the closest DGSN or Gendarmerie station and open directions in one tap.',
        stationName: 'Maârif Precinct · DGSN',
        distance: 'Nearest station · 650 m',
        action: 'Directions',
      },
      cardD: {
        badge: 'OFFLINE-FIRST PWA',
        title: 'Instant install, zero app-store bloat',
        desc: 'Add AMIN to your iOS or Android home screen in seconds. Cached base maps and emergency numbers stay available offline.',
        chips: ['< 2 MB cached', 'Offline 19 / 177 access'],
      },
    },
    safetySpotlight: {
      headline: 'Hold for 0.8 s. Zero accidental triggers.',
      lead: 'Test all three tiers below by clicking or holding the selector, just like inside the live app.',
      holdInstruction: 'Click or hold 0.8 s on a tier',
      holdingLabel: 'Confirming 0.8 s…',
      tiers: {
        green: {
          label: 'Green · All clear',
          status: 'Standby',
          summary: 'The app stays quiet. No alert drafts prepared and no camera capture running.',
          bullets: [
            'One-tap access to Police 19 and Gendarmerie 177 at the top.',
            'Zero background battery drain.',
          ],
        },
        yellow: {
          label: 'Yellow · Uncomfortable',
          status: 'Heightened awareness',
          summary: 'Instantly prepares WhatsApp check-in drafts with your approximate location for trusted contacts.',
          bullets: [
            'You stay in control of when to tap Send in WhatsApp.',
            'Direct shortcut to the nearest police station.',
          ],
        },
        red: {
          label: 'Red · Immediate danger',
          status: 'Priority response',
          summary: 'Displays a giant one-tap 19 Police call button, prepares WhatsApp alerts, and enables local-only photo capture.',
          bullets: [
            'Direct dial to 19 (Police) or 177 (Gendarmerie) in one tap.',
            'Dual-camera captures stay strictly on your device.',
          ],
        },
      },
    },
    privacy: {
      title: 'Privacy by architecture, not by promise.',
      lead: 'Every technical decision in AMIN is designed so your identity is never collected.',
      items: [
        {
          title: 'No account required',
          desc: 'Browse and report with zero name, email, or phone number.',
        },
        {
          title: 'Quantized location',
          desc: 'Reports are bucketed by neighborhood and time window, never an exact address by default.',
        },
        {
          title: '100% local captures',
          desc: 'Red-mode photos remain in your device memory and are never uploaded automatically.',
        },
        {
          title: 'Full data control',
          desc: 'One-click JSON export and complete local wipe right from settings.',
        },
      ],
    },
    install: {
      title: 'Install on your phone',
      lead: 'Add AMIN to your home screen in 15 seconds without visiting an app store.',
      iosTab: 'iPhone (Safari)',
      androidTab: 'Android (Chrome)',
      iosSteps: [
        {
          title: '1. Open in Safari',
          desc: 'Visit AMIN in Safari on your iPhone or iPad.',
        },
        {
          title: '2. Tap Share',
          desc: 'Tap the Share icon in the bottom toolbar.',
        },
        {
          title: '3. Add to Home Screen',
          desc: 'Choose “Add to Home Screen” and confirm.',
        },
      ],
      androidSteps: [
        {
          title: '1. Open in Chrome',
          desc: 'Visit AMIN in Google Chrome on Android.',
        },
        {
          title: '2. Tap ⋮ menu',
          desc: 'Open the top-right menu or tap the install prompt.',
        },
        {
          title: '3. Install app',
          desc: 'Confirm “Install” and AMIN appears on your home screen.',
        },
      ],
    },
    faq: {
      title: 'Frequently asked questions',
      items: [
        {
          q: 'Do I need an account or phone number to use AMIN?',
          a: 'No. No account, email, or phone number is ever required to view the map, submit a report, or use the safety mode.',
        },
        {
          q: 'Does AMIN replace Police (19) or Royal Gendarmerie (177)?',
          a: 'Never. AMIN is a community awareness and preparedness tool that makes calling 19 or 177 faster in an emergency.',
        },
        {
          q: 'Which cities are currently covered?',
          a: 'Casablanca has full neighborhood heatmap coverage, with Rabat and Marrakech available as progressive previews.',
        },
        {
          q: 'Does it work offline?',
          a: 'Yes. Once installed as a PWA, the embedded vector map, your emergency contacts, and 19/177 quick-dial actions remain available offline.',
        },
        {
          q: 'How do WhatsApp alerts work in Yellow and Red modes?',
          a: 'AMIN prepares a pre-filled WhatsApp message with your approximate location for your locally saved contacts. Nothing is sent automatically.',
        },
      ],
    },
    closing: {
      headline: 'Ready for calmer commutes?',
      lead: 'Open AMIN directly in your browser or install the PWA in seconds.',
      primaryCta: 'Open AMIN App',
      secondaryCta: 'Install on mobile',
    },
    footer: {
      privacyNote: 'Zero accounts · Zero ad trackers · Local-first data',
      attribution: 'Built for residents and commuters in Morocco · Casablanca',
    },
  },
  ar: {
    meta: {
      title: 'أمين — تنقّلوا براحة بال',
      dir: 'rtl',
    },
    nav: {
      features: 'المزايا',
      safety: 'الأمان',
      privacy: 'الخصوصية',
      faq: 'الأسئلة',
      openApp: 'افتح التطبيق',
      themeLight: 'التبديل إلى الوضع الفاتح',
      themeDark: 'التبديل إلى الوضع الداكن',
      menuOpen: 'فتح القائمة',
      menuClose: 'إغلاق القائمة',
    },
    hero: {
      eyebrow: 'تطبيق ويب مجاني · المغرب · بدون حساب',
      headline: 'تنقّلوا براحة بال.',
      lead: 'خريطة مجتمعية للأحياء، تبليغات مجهولة الهوية في 3 خطوات، ووضع أمان بثلاثة مستويات — دون جمع أي بيانات شخصية.',
      ctaPrimary: 'تشغيل أمين (PWA)',
      ctaSecondary: 'تجربة العرض التفاعلي',
      trust: ['مجهول الهوية 100%', 'يعمل دون إنترنت', 'FR · EN · العربية'],
    },
    phone: {
      greeting: 'مساء الخير · الدار البيضاء',
      heroTitle: 'التبليغ عن واقعة',
      heroSub: '3 خطوات · 0 بيانات شخصية',
      heroCta: 'ابدأ',
      holdPrompt: 'اضغط مطولاً 0.8 ثانية للتبديل',
      holding: 'جارٍ التأكيد…',
      tierGreen: 'أخضر',
      tierYellow: 'أصفر',
      tierRed: 'أحمر',
      tierGreenMsg: 'كل شيء بخير · وضع الاستعداد نشط',
      tierYellowMsg: 'غير مرتاح · مسودة واتساب جاهزة',
      tierRedMsg: 'خطر فوري · اتصال 19 والتقاط محلي',
      policeLabel: 'الشرطة',
      gendarmerieLabel: 'الدرك الملكي',
      recentTitle: 'أحدث التبليغات · الدار البيضاء',
      recentItems: [
        { zone: 'المعاريف', type: 'إنارة ضعيفة', slot: 'المساء', ago: '14 د' },
        { zone: 'سيدي بليوط', type: 'منطقة معزولة', slot: 'الليل', ago: '38 د' },
        { zone: 'الصخور السوداء', type: 'تحرش مُبلّغ عنه', slot: 'المساء', ago: '1 س' },
      ],
    },
    disclaimer: {
      text: 'يُكمّل تطبيق أمين خدمات الطوارئ الرسمية (الشرطة 19 · الدرك الملكي 177) دون أن يحلّ محلّها أبداً.',
    },
    bento: {
      sectionTitle: 'مصمّم لتنقّلاتكم اليومية.',
      sectionLead: 'واجهة واضحة بلمحة واحدة، مريحة بيد واحدة، وموثوقة حتى عند ضعف الاتصال.',
      cardA: {
        badge: 'الخريطة والمسارات',
        title: 'خريطة اليقظة حسب الحي والفترة الزمنية',
        desc: 'اطّلع على كثافة التبليغات في الدار البيضاء حسب أوقات اليوم، مع خرائط PMTiles مدمجة للعمل دون إنترنت.',
        slots: ['الصباح', 'بعد الظهر', 'المساء', 'الليل'],
        zones: ['المعاريف', 'سيدي بليوط', 'الصخور السوداء'],
        offlineBadge: 'PMTiles دون إنترنت',
        densityLabel: 'مؤشر اليقظة',
      },
      cardB: {
        badge: 'تبليغ مجهول',
        title: 'التبليغ في 3 خطوات دون نص حر أو موقع GPS دقيق',
        desc: 'لا توجد حقول نصية قد تكشف الهوية، ولا تُحفظ الإحداثيات الدقيقة افتراضياً.',
        steps: ['1. نوع الواقعة', '2. الحي التقريبي', '3. الفترة الزمنية'],
        note: 'بيانات مجمّعة حسب الحي · 0 بيانات شخصية',
      },
      cardC: {
        badge: 'نقاط الدعم',
        title: 'مراكز الشرطة والدرك القريبة',
        desc: 'حدّد أقرب مركز للأمن الوطني أو الدرك الملكي وابدأ المسار بلمسة واحدة.',
        stationName: 'دائرة المعاريف · الأمن الوطني',
        distance: 'أقرب مركز · 650 م',
        action: 'الاتجاهات',
      },
      cardD: {
        badge: 'PWA دون إنترنت',
        title: 'تثبيت فوري دون الحاجة لمتجر التطبيقات',
        desc: 'أضف أمين إلى الشاشة الرئيسية على iOS أو Android. تبقى الخريطة الأساسية وأرقام الطوارئ متاحة دون اتصال.',
        chips: ['أقل من 2 ميغابايت', 'أرقام 19 / 177 دون إنترنت'],
      },
    },
    safetySpotlight: {
      headline: 'ضغطة مطوّلة 0.8 ثانية. صفر تفعيل عرضي.',
      lead: 'جرّب المستويات الثلاثة أدناه بالنقر أو الضغط المطوّل، تماماً كما في التطبيق الفعلي.',
      holdInstruction: 'انقر أو اضغط مطولاً 0.8 ث على مستوى',
      holdingLabel: 'جارٍ التأكيد 0.8 ث…',
      tiers: {
        green: {
          label: 'أخضر · كل شيء بخير',
          status: 'الوضع العادي',
          summary: 'يبقى التطبيق هادئاً. لا رسائل مُعدّة ولا التقاط صور نشط.',
          bullets: [
            'وصول مباشر إلى أرقام 19 و177 أعلى الشاشة.',
            'استهلاك صفري للبطارية في الخلفية.',
          ],
        },
        yellow: {
          label: 'أصفر · غير مرتاح',
          status: 'يقظة معزّزة',
          summary: 'يُجهّز فوراً مسودات واتساب بموقعك التقريبي لجهات الاتصال الموثوقة.',
          bullets: [
            'أنت من يقرّر متى يضغط على إرسال في واتساب.',
            'اختصار مباشر إلى أقرب مركز شرطة.',
          ],
        },
        red: {
          label: 'أحمر · خطر فوري',
          status: 'استجابة قصوى',
          summary: 'يعرض زر اتصال كبير بالشرطة 19، يجهّز تنبيهات واتساب، ويفعّل التقاط صور محلي 100%.',
          bullets: [
            'اتصال مباشر بـ 19 (الشرطة) أو 177 (الدرك) بلمسة واحدة.',
            'تُحفظ الصور على جهازك فقط ولا تُرسل تلقائياً أبداً.',
          ],
        },
      },
    },
    privacy: {
      title: 'الخصوصية كبنية تقنية، لا كمجرّد وعد.',
      lead: 'كل خيار هندسي في أمين صُمّم ليجعل جمع هويتك أمراً مستحيلاً.',
      items: [
        {
          title: 'لا يتطلب أي حساب',
          desc: 'استخدم التطبيق وبلّغ دون اسم أو بريد إلكتروني أو رقم هاتف.',
        },
        {
          title: 'موقع جغرافي تقريبي',
          desc: 'تُربط التبليغات بالحي والفترة الزمنية فقط، ولا يُحفظ العنوان الدقيق افتراضياً.',
        },
        {
          title: 'التقاط محلي 100%',
          desc: 'تبقى صور الوضع الأحمر في ذاكرة جهازك ولا تُرفع تلقائياً إلى أي خادم.',
        },
        {
          title: 'تحكم كامل ببياناتك',
          desc: 'تصدير JSON وحذف شامل بنقرة واحدة من الإعدادات.',
        },
      ],
    },
    install: {
      title: 'التثبيت على هاتفك',
      lead: 'أضف أمين إلى شاشتك الرئيسية في 15 ثانية دون متجر تطبيقات.',
      iosTab: 'آيفون (Safari)',
      androidTab: 'أندرويد (Chrome)',
      iosSteps: [
        {
          title: '1. افتح في Safari',
          desc: 'ادخل إلى أمين عبر متصفح Safari على آيفون أو آيباد.',
        },
        {
          title: '2. اضغط مشاركة',
          desc: 'انقر على أيقونة المشاركة أسفل الشاشة.',
        },
        {
          title: '3. إضافة إلى الشاشة الرئيسية',
          desc: 'اختر «إضافة إلى الشاشة الرئيسية» ثم أكّد.',
        },
      ],
      androidSteps: [
        {
          title: '1. افتح في Chrome',
          desc: 'ادخل إلى أمين عبر Google Chrome على أندرويد.',
        },
        {
          title: '2. قائمة ⋮ في الأعلى',
          desc: 'اضغط على زر القائمة أو إشعار التثبيت.',
        },
        {
          title: '3. تثبيت التطبيق',
          desc: 'أكّد «تثبيت» لتظهر أيقونة أمين فوراً.',
        },
      ],
    },
    faq: {
      title: 'الأسئلة الشائعة',
      items: [
        {
          q: 'هل أحتاج إلى إنشاء حساب أو إدخال رقم هاتفي لاستخدام أمين؟',
          a: 'لا. لا يُطلب أي حساب أو بريد إلكتروني أو رقم هاتف للاطلاع على الخريطة أو التبليغ أو استخدام وضع الأمان.',
        },
        {
          q: 'هل يُغني تطبيق أمين عن الشرطة (19) أو الدرك الملكي (177)؟',
          a: 'أبداً. أمين أداة مجتمعية للوعي والاستعداد تسهل الاتصال السريع بـ 19 أو 177 عند الطوارئ.',
        },
        {
          q: 'ما المدن المغطاة حالياً؟',
          a: 'تتوفر الدار البيضاء بتغطية كاملة لخريطة الأحياء، مع معاينة تدريجية للرباط ومراكش.',
        },
        {
          q: 'هل يعمل التطبيق بدون إنترنت؟',
          a: 'نعم. بعد التثبيت كـ PWA، تبقى الخريطة المدمجة وجهات الطوارئ وأزرار الاتصال بـ 19/177 متاحة دون اتصال.',
        },
        {
          q: 'كيف تعمل تنبيهات واتساب في الوضعين الأصفر والأحمر؟',
          a: 'يُعدّ أمين رسالة واتساب جاهزة بموقعك التقريبي لجهات اتصالك المحفوظة محلياً. لا يُرسل أي شيء دون موافقتك.',
        },
      ],
    },
    closing: {
      headline: 'مستعدّ لتنقّلات أكثر طمأنينة؟',
      lead: 'افتح أمين مباشرة في متصفحك أو ثبّته على هاتفك في ثوانٍ.',
      primaryCta: 'فتح تطبيق أمين',
      secondaryCta: 'التثبيت على الهاتف',
    },
    footer: {
      privacyNote: 'صفر حسابات · صفر متتبعات إعلانية · بيانات محلية تحت سيطرتك',
      attribution: 'مصمّم للمقيمين والمرتفقين في المغرب · الدار البيضاء',
    },
  },
};
