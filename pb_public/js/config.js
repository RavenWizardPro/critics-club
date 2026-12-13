// ============================================================================
// THE CRITICS' CLUB — Configuration générale
// ============================================================================

const APP_CONFIG = {
    classAccessCode: 'ENGLISH2026',      // Code secret communiqué aux élèves en classe
    localTeacherPin: '1234',             // Code provisoire avant connexion Admin PocketBase
    pocketBaseUrl: 'https://critics-club-gordrie.pbcloud.app/_' ,
    storageKeys: {
        reviews: 'critics_club_reviews_v2',
        votes: 'critics_club_votes_v2',
        week: 'critics_club_current_week_v2',
        flashToast: 'critics_club_flash_toast'
    }
};

const CATEGORY_STYLES = {
    'Book': {
        badge: 'bg-amber-100 text-amber-800 border-amber-200',
        icon: 'book-open',
        defaultCover: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80'
    },
    'Movie': {
        badge: 'bg-rose-100 text-rose-800 border-rose-200',
        icon: 'film',
        defaultCover: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80'
    },
    'Series': {
        badge: 'bg-purple-100 text-purple-800 border-purple-200',
        icon: 'tv',
        defaultCover: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&w=800&q=80'
    },
    'Video Game': {
        badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        icon: 'gamepad-2',
        defaultCover: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80'
    }
};
