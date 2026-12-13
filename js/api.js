// ============================================================================
// THE CRITICS' CLUB — Couche d'accès aux données connectée à PocketBase
// ============================================================================

const PUBLIC_REVIEW_FIELDS = 'id,status,weekLabel,penName,category,title,cover,coverUrl,rating,summary,review,votes,teacherNote,created';

const CriticsAPI = {
    getBaseUrl() {
        return APP_CONFIG.pocketBaseUrl || window.location.origin;
    },

    // --- AUTHENTIFICATION PROFESSEUR (SUPERUSER POCKETBASE) ---
    getTeacherToken() {
        return sessionStorage.getItem('critics_pb_super_token') || '';
    },

    isTeacherAuthenticated() {
        return Boolean(this.getTeacherToken());
    },

    async loginTeacher(email, password) {
        const res = await fetch(`${this.getBaseUrl()}/api/collections/_superusers/auth-with-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identity: email, password })
        });

        if (!res.ok) {
            throw new Error('Identifiants administrateur PocketBase incorrects.');
        }

        const data = await res.json();
        sessionStorage.setItem('critics_pb_super_token', data.token);
        return data;
    },

    logoutTeacher() {
        sessionStorage.removeItem('critics_pb_super_token');
    },

    // --- GESTION DE LA SEMAINE EN COURS (COLLECTION "settings") ---
    async getCurrentWeek() {
        try {
            const filter = encodeURIComponent("key='currentWeek'");
            const res = await fetch(`${this.getBaseUrl()}/api/collections/settings/records?filter=${filter}&perPage=1`);
            if (!res.ok) return 'Week 1';
            const data = await res.json();
            if (data.items && data.items.length > 0 && data.items[0].value) {
                return data.items[0].value;
            }
            return 'Week 1';
        } catch (err) {
            return 'Week 1';
        }
    },

    async setCurrentWeek(newLabel) {
        const token = this.getTeacherToken();
        if (!token) throw new Error('Non authentifié');

        const filter = encodeURIComponent("key='currentWeek'");
        const searchRes = await fetch(`${this.getBaseUrl()}/api/collections/settings/records?filter=${filter}&perPage=1`, {
            headers: { 'Authorization': token }
        });
        const searchData = searchRes.ok ? await searchRes.json() : { items: [] };

        if (searchData.items && searchData.items.length > 0) {
            const recordId = searchData.items[0].id;
            const updateRes = await fetch(`${this.getBaseUrl()}/api/collections/settings/records/${recordId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ value: newLabel })
            });
            if (!updateRes.ok) throw new Error('Impossible de mettre à jour la semaine.');
        } else {
            const createRes = await fetch(`${this.getBaseUrl()}/api/collections/settings/records`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ key: 'currentWeek', value: newLabel })
            });
            if (!createRes.ok) throw new Error('Impossible de créer le paramètre de semaine.');
        }
    },

    // --- LECTURE DES REVIEWS ---
    async getPublishedReviews() {
        const filter = encodeURIComponent("status='published'");
        const url = `${this.getBaseUrl()}/api/collections/reviews/records?filter=${filter}&sort=-created&perPage=200&fields=${PUBLIC_REVIEW_FIELDS}`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error('Erreur lors du chargement des reviews.');
        }
        const data = await res.json();
        return (data.items || []).map(item => this.normalizeRecord(item));
    },

    async getAllReviewsForTeacher() {
        const token = this.getTeacherToken();
        if (!token) throw new Error('Session professeur expirée.');

        const url = `${this.getBaseUrl()}/api/collections/reviews/records?sort=-created&perPage=500`;
        const res = await fetch(url, {
            headers: { 'Authorization': token }
        });

        if (res.status === 401 || res.status === 403) {
            this.logoutTeacher();
            throw new Error('Session expirée. Veuillez vous reconnecter.');
        }
        if (!res.ok) {
            throw new Error('Erreur de chargement des copies élèves.');
        }

        const data = await res.json();
        return (data.items || []).map(item => this.normalizeRecord(item));
    },

    async getPendingCountForTeacher() {
        const token = this.getTeacherToken();
        if (!token) return 0;

        try {
            const filter = encodeURIComponent("status='pending'");
            const url = `${this.getBaseUrl()}/api/collections/reviews/records?filter=${filter}&perPage=1&fields=id`;
            const res = await fetch(url, {
                headers: { 'Authorization': token }
            });
            if (!res.ok) return 0;
            const data = await res.json();
            return data.totalItems || 0;
        } catch (e) {
            return 0;
        }
    },

    normalizeRecord(item) {
        return {
            ...item,
            createdAt: item.created ? item.created.split(' ')[0].split('T')[0] : ''
        };
    },

    // --- ENVOI D'UNE REVIEW ÉLÈVE (AVEC UPLOAD FICHIER OPTIONNEL) ---
    async createReview(reviewData, coverBlob = null) {
        const currentWeek = await this.getCurrentWeek();
        const formData = new FormData();

        formData.append('status', 'pending');
        formData.append('weekLabel', currentWeek);
        formData.append('penName', reviewData.penName);
        formData.append('realFirstName', reviewData.realFirstName);
        formData.append('realLastName', reviewData.realLastName);
        formData.append('realClass', reviewData.realClass);
        formData.append('category', reviewData.category);
        formData.append('title', reviewData.title);
        formData.append('coverUrl', reviewData.coverUrl || '');
        formData.append('rating', String(reviewData.rating || 4));
        formData.append('summary', reviewData.summary);
        formData.append('originalSummary', reviewData.originalSummary || reviewData.summary);
        formData.append('review', reviewData.review);
        formData.append('originalReview', reviewData.originalReview || reviewData.review);
        formData.append('votes', '0');
        formData.append('teacherNote', '');

        if (coverBlob) {
            formData.append('cover', coverBlob, 'cover.jpg');
        }

        const res = await fetch(`${this.getBaseUrl()}/api/collections/reviews/records?fields=id,status`, {
            method: 'POST',
            body: formData
        });

        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            console.error('PocketBase create error:', errBody);
            throw new Error('Impossible d\'envoyer la critique au serveur.');
        }

        return await res.json();
    },

    // --- MODÉRATION & CORRECTION PROFESSEUR ---
    async updateReview(id, updatedFields) {
        const token = this.getTeacherToken();
        if (!token) throw new Error('Non authentifié');

        const res = await fetch(`${this.getBaseUrl()}/api/collections/reviews/records/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify(updatedFields)
        });

        if (!res.ok) {
            throw new Error('Erreur lors de la sauvegarde.');
        }

        const record = await res.json();
        return this.normalizeRecord(record);
    },

    async deleteReview(id) {
        const token = this.getTeacherToken();
        if (!token) throw new Error('Non authentifié');

        const res = await fetch(`${this.getBaseUrl()}/api/collections/reviews/records/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': token }
        });

        if (!res.ok) {
            throw new Error('Erreur lors de la suppression.');
        }
        return true;
    },

    // --- SYSTÈME DE VOTE HEBDOMADAIRE ---
    getUserVotes() {
        try {
            const saved = localStorage.getItem(APP_CONFIG.storageKeys.votes);
            return saved ? JSON.parse(saved) : [];
        } catch (err) {
            return [];
        }
    },

    async toggleVote(review) {
        const votes = this.getUserVotes();
        const idx = votes.indexOf(review.id);
        let voted = false;
        let newVoteCount = review.votes || 0;

        if (idx > -1) {
            votes.splice(idx, 1);
            newVoteCount = Math.max(0, newVoteCount - 1);
            voted = false;
        } else {
            votes.push(review.id);
            newVoteCount = newVoteCount + 1;
            voted = true;
        }

        const res = await fetch(`${this.getBaseUrl()}/api/collections/reviews/records/${review.id}?fields=id,votes`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ votes: newVoteCount })
        });

        if (!res.ok) {
            throw new Error('Impossible d\'enregistrer le vote.');
        }

        const updated = await res.json();
        localStorage.setItem(APP_CONFIG.storageKeys.votes, JSON.stringify(votes));
        return { voted, votes: updated.votes, title: review.title };
    },

    // --- RÉSOLUTION DE L'IMAGE DE COUVERTURE ---
    getResolvedCoverUrl(item) {
        const catStyle = CATEGORY_STYLES[item.category] || CATEGORY_STYLES['Book'];
        if (item.cover && item.cover.trim().length > 0) {
            return `${this.getBaseUrl()}/api/files/reviews/${item.id}/${encodeURIComponent(item.cover)}`;
        }
        if (item.coverUrl && item.coverUrl.trim().length > 0) {
            return item.coverUrl.trim();
        }
        return catStyle.defaultCover;
    }
};
