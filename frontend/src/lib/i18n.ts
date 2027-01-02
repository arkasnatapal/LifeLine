import type { NavRoute, UserPreferences } from '@/types/lifeline';

export type AppLanguage = NonNullable<UserPreferences['language']>;

export const LANGUAGE_LOCALES: Record<AppLanguage, string> = {
  en: 'en-US',
  hi: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

export interface Translations {
  searchPlaceholder: string;
  quickCapture: string;
  notifications: string;
  clearAll: string;
  allCaughtUp: string;
  noNotifications: string;
  groups: Record<'core' | 'life' | 'mind', string>;
  nav: Record<NavRoute, string>;
  goodMorning: string;
  goodAfternoon: string;
  goodEvening: string;
  currentFocus: string;
  logSomething: string;
  settingsTabs: {
    general: string;
    personalization: string;
    targets: string;
    voice: string;
    security: string;
    data: string;
  };
  voiceSample: string;
}

const DICT: Record<AppLanguage, Translations> = {
  en: {
    searchPlaceholder: 'Search or jump…',
    quickCapture: 'Quick Capture',
    notifications: 'Notifications',
    clearAll: 'Clear all',
    allCaughtUp: 'All caught up',
    noNotifications: 'No notifications',
    groups: { core: 'Daily Pulse', life: 'Life Spaces', mind: 'Mind & Insights' },
    nav: {
      overview: 'Overview',
      'my-day': 'My Day',
      timeline: 'Timeline',
      academics: 'Academics',
      fitness: 'Fitness',
      nutrition: 'Nutrition',
      health: 'Health',
      journal: 'Journal',
      relationships: 'Relationships',
      goals: 'Goals',
      analytics: 'Analytics',
      intelligence: 'Intelligence',
      companion: 'AI Companion',
      settings: 'Settings',
    },
    goodMorning: 'Good morning,',
    goodAfternoon: 'Good afternoon,',
    goodEvening: 'Good evening,',
    currentFocus: 'Current focus',
    logSomething: 'Log Something',
    settingsTabs: {
      general: 'General',
      personalization: 'Personalization',
      targets: 'Targets & AI',
      voice: 'Voice',
      security: 'Privacy & Security',
      data: 'Data & Session',
    },
    voiceSample: 'Hello from LIFELINE. I am here to help you stay calm and in sync today.',
  },
  hi: {
    searchPlaceholder: 'खोजें या जाएँ…',
    quickCapture: 'त्वरित जोड़ें',
    notifications: 'सूचनाएँ',
    clearAll: 'सभी हटाएँ',
    allCaughtUp: 'सब अपडेट है',
    noNotifications: 'कोई सूचना नहीं',
    groups: { core: 'दैनिक पल्स', life: 'जीवन क्षेत्र', mind: 'मन और विश्लेषण' },
    nav: {
      overview: 'सारांश',
      'my-day': 'मेरा दिन',
      timeline: 'समयरेखा',
      academics: 'पढ़ाई',
      fitness: 'फिटनेस',
      nutrition: 'पोषण',
      health: 'स्वास्थ्य',
      journal: 'डायरी',
      relationships: 'रिश्ते',
      goals: 'लक्ष्य',
      analytics: 'विश्लेषण',
      intelligence: 'इंटेलिजेंस',
      companion: 'AI साथी',
      settings: 'सेटिंग्स',
    },
    goodMorning: 'सुप्रभात,',
    goodAfternoon: 'नमस्कार,',
    goodEvening: 'शुभ संध्या,',
    currentFocus: 'वर्तमान लक्ष्य',
    logSomething: 'कुछ दर्ज करें',
    settingsTabs: {
      general: 'सामान्य',
      personalization: 'पर्सनलाइज़ेशन',
      targets: 'लक्ष्य और AI',
      voice: 'आवाज़',
      security: 'गोपनीयता और सुरक्षा',
      data: 'डेटा और सत्र',
    },
    voiceSample: 'लाइफलाइन की ओर से नमस्ते। आज आपका दिन शांत और संतुलित रखने में मैं आपकी मदद करूँगा।',
  },
  es: {
    searchPlaceholder: 'Buscar o ir a…',
    quickCapture: 'Captura rápida',
    notifications: 'Notificaciones',
    clearAll: 'Borrar todo',
    allCaughtUp: 'Todo al día',
    noNotifications: 'Sin notificaciones',
    groups: { core: 'Pulso diario', life: 'Áreas de vida', mind: 'Mente e ideas' },
    nav: {
      overview: 'Resumen',
      'my-day': 'Mi día',
      timeline: 'Línea de tiempo',
      academics: 'Estudios',
      fitness: 'Fitness',
      nutrition: 'Nutrición',
      health: 'Salud',
      journal: 'Diario',
      relationships: 'Relaciones',
      goals: 'Metas',
      analytics: 'Analíticas',
      intelligence: 'Inteligencia',
      companion: 'Compañero IA',
      settings: 'Ajustes',
    },
    goodMorning: 'Buenos días,',
    goodAfternoon: 'Buenas tardes,',
    goodEvening: 'Buenas noches,',
    currentFocus: 'Enfoque actual',
    logSomething: 'Registrar algo',
    settingsTabs: {
      general: 'General',
      personalization: 'Personalización',
      targets: 'Metas e IA',
      voice: 'Voz',
      security: 'Privacidad y seguridad',
      data: 'Datos y sesión',
    },
    voiceSample: 'Hola desde LIFELINE. Estoy aquí para ayudarte a mantener la calma y el ritmo hoy.',
  },
  fr: {
    searchPlaceholder: 'Rechercher…',
    quickCapture: 'Ajout rapide',
    notifications: 'Notifications',
    clearAll: 'Tout effacer',
    allCaughtUp: 'Tout est à jour',
    noNotifications: 'Aucune notification',
    groups: { core: 'Rythme du jour', life: 'Espaces de vie', mind: 'Esprit & analyses' },
    nav: {
      overview: 'Aperçu',
      'my-day': 'Ma journée',
      timeline: 'Chronologie',
      academics: 'Études',
      fitness: 'Sport',
      nutrition: 'Nutrition',
      health: 'Santé',
      journal: 'Journal',
      relationships: 'Relations',
      goals: 'Objectifs',
      analytics: 'Analyses',
      intelligence: 'Intelligence',
      companion: 'Compagnon IA',
      settings: 'Paramètres',
    },
    goodMorning: 'Bonjour,',
    goodAfternoon: 'Bon après-midi,',
    goodEvening: 'Bonsoir,',
    currentFocus: 'Objectif actuel',
    logSomething: 'Ajouter une entrée',
    settingsTabs: {
      general: 'Général',
      personalization: 'Personnalisation',
      targets: 'Objectifs & IA',
      voice: 'Voix',
      security: 'Sécurité',
      data: 'Données',
    },
    voiceSample: 'Bonjour depuis LIFELINE. Je suis là pour vous aider à rester serein et organisé aujourd’hui.',
  },
  ja: {
    searchPlaceholder: '検索・移動…',
    quickCapture: 'クイック記録',
    notifications: '通知',
    clearAll: 'すべて消去',
    allCaughtUp: 'すべて確認済み',
    noNotifications: '通知はありません',
    groups: { core: 'デイリーパルス', life: 'ライフスペース', mind: 'マインド＆分析' },
    nav: {
      overview: '概要',
      'my-day': '今日の予定',
      timeline: 'タイムライン',
      academics: '学習',
      fitness: 'フィットネス',
      nutrition: '栄養',
      health: '健康',
      journal: '日記',
      relationships: '人間関係',
      goals: '目標',
      analytics: '分析',
      intelligence: 'インテリジェンス',
      companion: 'AIパートナー',
      settings: '設定',
    },
    goodMorning: 'おはようございます、',
    goodAfternoon: 'こんにちは、',
    goodEvening: 'こんばんは、',
    currentFocus: '現在のフォーカス',
    logSomething: '記録を追加',
    settingsTabs: {
      general: '一般',
      personalization: 'カスタマイズ',
      targets: '目標とAI',
      voice: '音声',
      security: 'プライバシーと安全',
      data: 'データとセッション',
    },
    voiceSample: 'ライフラインです。今日も穏やかに、リズムよく過ごせるようサポートします。',
  },
};

export function getTranslations(lang?: UserPreferences['language']): Translations {
  return DICT[lang ?? 'en'] ?? DICT.en;
}

export function getLocale(lang?: UserPreferences['language']): string {
  return LANGUAGE_LOCALES[lang ?? 'en'] ?? 'en-US';
}

export function formatInTimezone(
  date: Date,
  timezone: string | undefined,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  try {
    return date.toLocaleString(locale, { ...options, timeZone: timezone || undefined });
  } catch {
    return date.toLocaleString(locale, options);
  }
}

export function getHourInTimezone(date: Date, timezone?: string): number {
  try {
    const h = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: timezone || undefined,
    }).format(date);
    return Number(h) % 24;
  } catch {
    return date.getHours();
  }
}
