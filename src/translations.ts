// Translations for Nexus Games Launcher
export type Language = 'en' | 'ar';

export const translations = {
    en: {
        // Navigation
        games: 'Games',
        apps: 'Apps',
        library: 'Library',
        redeem: 'Redeem Code',
        settings: 'Settings',

        // Games Page
        allGames: 'All Games',
        search: 'Search games...',
        filterByGenre: 'Filter by Genre',
        filterByRating: 'Filter by Rating',
        filterBySize: 'Filter by Size',
        allGenres: 'All Genres',
        allRatings: 'All Ratings',
        allSizes: 'All Sizes',

        // Genres
        action: 'Action',
        adventure: 'Adventure',
        rpg: 'RPG',
        strategy: 'Strategy',
        simulation: 'Simulation',
        sports: 'Sports',
        racing: 'Racing',
        puzzle: 'Puzzle',

        // Size filters
        small: 'Small (< 5GB)',
        medium: 'Medium (5-20GB)',
        large: 'Large (> 20GB)',

        // Download
        download: 'Download',
        downloading: 'Downloading',
        pause: 'Pause',
        resume: 'Resume',
        cancel: 'Cancel',
        install: 'Install',
        play: 'Play',
        paused: 'Paused',
        queue: 'Queue',

        // Download Queue
        downloadQueue: 'Download Queue',
        queueEmpty: 'No downloads in queue',
        addToQueue: 'Add to Queue',
        removeFromQueue: 'Remove from Queue',

        // Notifications
        downloadComplete: 'Download Complete',
        downloadFailed: 'Download Failed',
        gameReady: 'is ready to play!',

        // Settings
        general: 'General',
        appearance: 'Appearance',
        downloads: 'Downloads',
        autoStart: 'Start with Windows',
        theme: 'Theme',
        darkMode: 'Dark Mode',
        lightMode: 'Light Mode',
        language: 'Language',
        downloadPath: 'Download Path',
        selectFolder: 'Select Folder',

        // Ratings
        rating: 'Rating',
        rateThisGame: 'Rate this game',
        yourRating: 'Your Rating',
        averageRating: 'Average Rating',
        reviews: 'Reviews',

        // Common
        save: 'Save',
        close: 'Close',
        apply: 'Apply',
        reset: 'Reset',
        confirm: 'Confirm',
        loading: 'Loading...',
        error: 'Error',
        success: 'Success',
    },

    ar: {
        // Navigation
        games: 'الألعاب',
        apps: 'التطبيقات',
        library: 'المكتبة',
        redeem: 'استرداد كود',
        settings: 'الإعدادات',

        // Games Page
        allGames: 'جميع الألعاب',
        search: 'ابحث عن لعبة...',
        filterByGenre: 'تصفية حسب النوع',
        filterByRating: 'تصفية حسب التقييم',
        filterBySize: 'تصفية حسب الحجم',
        allGenres: 'جميع الأنواع',
        allRatings: 'جميع التقييمات',
        allSizes: 'جميع الأحجام',

        // Genres
        action: 'أكشن',
        adventure: 'مغامرات',
        rpg: 'آر بي جي',
        strategy: 'استراتيجية',
        simulation: 'محاكاة',
        sports: 'رياضة',
        racing: 'سباقات',
        puzzle: 'ألغاز',

        // Size filters
        small: 'صغير (< 5 جيجا)',
        medium: 'متوسط (5-20 جيجا)',
        large: 'كبير (> 20 جيجا)',

        // Download
        download: 'تحميل',
        downloading: 'جاري التحميل',
        pause: 'إيقاف مؤقت',
        resume: 'استئناف',
        cancel: 'إلغاء',
        install: 'تثبيت',
        play: 'تشغيل',
        paused: 'موقوف',
        queue: 'الانتظار',

        // Download Queue
        downloadQueue: 'قائمة التحميل',
        queueEmpty: 'لا توجد تحميلات في القائمة',
        addToQueue: 'إضافة للقائمة',
        removeFromQueue: 'إزالة من القائمة',

        // Notifications
        downloadComplete: 'اكتمل التحميل',
        downloadFailed: 'فشل التحميل',
        gameReady: 'جاهزة للعب!',

        // Settings
        general: 'عام',
        appearance: 'المظهر',
        downloads: 'التحميلات',
        autoStart: 'تشغيل تلقائي مع Windows',
        theme: 'المظهر',
        darkMode: 'الوضع الداكن',
        lightMode: 'الوضع الفاتح',
        language: 'اللغة',
        downloadPath: 'مسار التحميل',
        selectFolder: 'اختر مجلد',

        // Ratings
        rating: 'التقييم',
        rateThisGame: 'قيّم هذه اللعبة',
        yourRating: 'تقييمك',
        averageRating: 'متوسط التقييم',
        reviews: 'المراجعات',

        // Common
        save: 'حفظ',
        close: 'إغلاق',
        apply: 'تطبيق',
        reset: 'إعادة تعيين',
        confirm: 'تأكيد',
        loading: 'جاري التحميل...',
        error: 'خطأ',
        success: 'نجح',
    }
};

// Translation helper
let currentLanguage: Language = 'en';

export function setLanguage(lang: Language) {
    currentLanguage = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    // Save to localStorage
    localStorage.setItem('language', lang);
}

export function getLanguage(): Language {
    const saved = localStorage.getItem('language') as Language;
    return saved || 'en';
}

export function t(key: keyof typeof translations.en): string {
    return translations[currentLanguage][key] || key;
}

// Initialize language on load
export function initLanguage() {
    const lang = getLanguage();
    setLanguage(lang);
}
