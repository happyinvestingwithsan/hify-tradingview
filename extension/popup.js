/**
 * Default Thresholds
 * These match the logic requested for Stock P/E, ROCE, Debt, etc.
 */
const defaults = {
    pe_max: 70, roce_min: 12, debt_max: 0.25, pledge_max: 5,
    public_max: 30, high_red: 10, high_yellow: 30, 
    sma_dark: 10, ath_yellow: 20, ath_green: 30
};

const fields = Object.keys(defaults);

// Master Portal URL from config.js (Single Source of Truth)
let PORTAL_BASE = typeof HIFY_PORTAL_URL !== 'undefined' ? HIFY_PORTAL_URL : 'https://www.happy-investing.in';
if (PORTAL_BASE === 'https://happy-investing.in' || PORTAL_BASE === 'http://happy-investing.in') {
    PORTAL_BASE = 'https://www.happy-investing.in';
}

function applyPortalUrls() {
    const portalLink = document.getElementById('portal_link') || document.querySelector('.portal-link');
    if (portalLink) portalLink.href = `${PORTAL_BASE}/nexus`;
}
applyPortalUrls();

function showToast(msg) {
    const toast = document.getElementById('status_toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.display = 'block';
    toast.style.opacity = '1';
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => { toast.style.display = 'none'; }, 200);
    }, 2400);
}

function getOrCreateDeviceId(callback) {
    chrome.storage.local.get(['hify_device_id'], (data) => {
        if (data.hify_device_id) {
            callback(data.hify_device_id);
        } else {
            const newId = 'device_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
            chrome.storage.local.set({ hify_device_id: newId }, () => callback(newId));
        }
    });
}

function broadcastToActiveTabs(message) {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    try {
        chrome.tabs.query({}, (tabs) => {
            for (const tab of tabs) {
                if (tab.id) {
                    try {
                        chrome.tabs.sendMessage(tab.id, message, () => {
                            if (chrome.runtime?.lastError) {
                                // Silent ignore on restricted or internal browser tabs
                            }
                        });
                    } catch (e) {}
                }
            }
        });
    } catch (e) {}
}

async function requestTokenRefresh() {
    return new Promise((resolve) => {
        try {
            chrome.runtime.sendMessage({ action: 'GET_VALID_TOKEN', forceRefresh: true }, (response) => {
                if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                } else {
                    resolve(response || { success: false, error: 'EMPTY_RESPONSE' });
                }
            });
        } catch (e) {
            resolve({ success: false, error: e.message });
        }
    });
}

function updateDriveSyncUI(isLinked = true) {
    // Cloud Sync UI deferred to future update
}

async function checkAccountStatus(email, uid, authToken = null, isRetry = false, forceReset = false) {
    const badgeEl = document.getElementById('account_badge');
    const emailEl = document.getElementById('account_email');
    const seatEl = document.getElementById('seat_info');
    const expiryEl = document.getElementById('expiry_info');
    const ssoBtn = document.getElementById('sso_link_btn');
    const reclaimBtn = document.getElementById('reclaim_seat_btn');
    const unlinkBtn = document.getElementById('unlink_btn');
    const portalLink = document.getElementById('portal_link') || document.querySelector('.portal-link');

    if (portalLink) portalLink.href = `${PORTAL_BASE}/nexus`;

    if (!email) {
        badgeEl.className = 'badge badge-unlinked';
        badgeEl.textContent = 'Not Linked';
        emailEl.textContent = 'No HIFY account linked yet';
        seatEl.textContent = 'Sign in below to unlock watchlists';
        expiryEl.textContent = '';
        if (reclaimBtn) reclaimBtn.style.display = 'none';
        if (unlinkBtn) unlinkBtn.style.display = 'none';
        if (ssoBtn) {
            ssoBtn.style.display = 'block';
            ssoBtn.textContent = '⚡ Sign in with Google (1-Click SSO)';
            ssoBtn.style.background = '#C8A951'; 
            ssoBtn.style.color = '#18181B'; 
            ssoBtn.style.border = '1px solid #B6933A';
            ssoBtn.dataset.active = 'false';
            ssoBtn.disabled = false;
        }
        updateDriveSyncUI(false);
        return;
    }

    emailEl.textContent = email;
    badgeEl.className = 'badge badge-unlinked';
    badgeEl.textContent = 'Verifying...';
    updateDriveSyncUI(true);

    const CACHE_TTL_MS = 4 * 60 * 60 * 1000;

    chrome.storage.local.get([
        'hify_device_id',
        'hify_auth_status',
        'hify_cached_watchlists',
        'hify_watchlists_updated_at',
        'hify_watchlists_email',
        'hify_status',
        'hify_expires_at'
    ], async (storageData) => {
        let deviceId = storageData.hify_device_id;
        if (!deviceId) {
            deviceId = 'device_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
            chrome.storage.local.set({ hify_device_id: deviceId });
        }

        chrome.storage.local.set({ hify_portal_origin: PORTAL_BASE });

        // 4-Hour Cache Check: Before fetching /api/extension/hydrate, check if auth is authorized, cache is fresh (< 4h), and cached watchlists exist
        const lastHydrateTime = storageData?.hify_watchlists_updated_at || 0;
        const lastHydrateEmail = (storageData?.hify_watchlists_email || '').toLowerCase();
        const currentEmail = (email || '').toLowerCase();
        const isSameEmail = Boolean(!currentEmail || !lastHydrateEmail || currentEmail === lastHydrateEmail);
        const isAuthorized = (storageData?.hify_auth_status === 'authorized');
        const hasCachedLists = Boolean(storageData?.hify_cached_watchlists && Object.keys(storageData.hify_cached_watchlists).length > 0);
        const isFresh = (Date.now() - lastHydrateTime < CACHE_TTL_MS);

        if (!forceReset && isAuthorized && isSameEmail && hasCachedLists && isFresh) {
            console.log('[HIFY Popup] Using fresh cached watchlists (TTL 4h). Skipping network hydrate fetch.');
            if (reclaimBtn) reclaimBtn.style.display = 'none';
            if (unlinkBtn) unlinkBtn.style.display = 'block';
            badgeEl.className = 'badge badge-active';
            badgeEl.textContent = storageData.hify_status === 'trial_active' ? 'Trial Active' : 'Nexus Active';
            seatEl.textContent = 'Active Pro Session (1/1)';
            if (ssoBtn) {
                ssoBtn.textContent = 'Account Linked & Active ✓ (Open Portal ↗)';
                ssoBtn.style.background = '#10B981'; 
                ssoBtn.style.color = '#FFFFFF'; 
                ssoBtn.style.border = '1px solid #059669';
                ssoBtn.dataset.active = 'true';
                ssoBtn.style.display = 'block';
                ssoBtn.disabled = false;
            }
            if (storageData.hify_expires_at) {
                const exp = new Date(storageData.hify_expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                expiryEl.textContent = `Expires ${exp}`;
            } else {
                expiryEl.textContent = '';
            }
            return;
        }

        const hydrateEndpoint = `${PORTAL_BASE}/api/extension/hydrate`;
        let result = null;
        let httpStatus = 0;

        let effectiveAuthToken = authToken;
        if (!effectiveAuthToken) {
            const tokenRes = await requestTokenRefresh().catch(() => null);
            if (tokenRes?.success) effectiveAuthToken = tokenRes.token;
        }

        try {
            const headers = { 'Content-Type': 'application/json' };
            if (effectiveAuthToken && typeof effectiveAuthToken === 'string' && effectiveAuthToken.trim().length > 0) {
                headers['Authorization'] = `Bearer ${effectiveAuthToken.trim()}`;
            }
            const res = await fetch(hydrateEndpoint, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({ email, uid, deviceId, deviceName: 'Browser Extension', portalOrigin: PORTAL_BASE })
            });
            httpStatus = res ? res.status : 0;
            const data = await res.json().catch(() => null);
            if (res.ok && data?.success) {
                result = data;
            } else if (data?.error) {
                result = data;
            }
        } catch (err) {
            console.warn('[HIFY Popup] Hydrate fetch failed:', err);
        }

        if (httpStatus === 403 && result?.error === 'DEVICE_DISPLACED') {
            if (unlinkBtn) unlinkBtn.style.display = 'block';
            badgeEl.className = 'badge badge-displaced';
            badgeEl.textContent = 'Displaced';
            seatEl.textContent = `Active on ${result.displaced_by || 'another device'}`;
            expiryEl.textContent = '';
            if (reclaimBtn) reclaimBtn.style.display = 'block';
            if (ssoBtn) ssoBtn.style.display = 'none';
            return;
        }

        const is401Rejection = (httpStatus === 401) || (result?.error === 'INVALID_TOKEN') || (result?.error === 'AUTHENTICATION_REQUIRED');

        if (is401Rejection && !isRetry) {
            console.warn('[HIFY Popup] Token rejected (401). Requesting autonomous fresh token...');
            const refreshRes = await requestTokenRefresh();
            if (refreshRes?.success && refreshRes.token) {
                checkAccountStatus(email, uid, refreshRes.token, true, forceReset);
                return;
            }
        }

        const isAuthError = (httpStatus === 401 || httpStatus === 403 || httpStatus === 404) ||
            ['AUTHENTICATION_REQUIRED', 'TRIAL_AVAILABLE', 'SUBSCRIPTION_EXPIRED', 'NEXUS_ACCESS_REQUIRED', 'USER_NOT_FOUND'].includes(result?.error);

        if (result?.success) {
            if (reclaimBtn) reclaimBtn.style.display = 'none';
            if (unlinkBtn) unlinkBtn.style.display = 'block';
            badgeEl.className = 'badge badge-active';
            badgeEl.textContent = result.status === 'trial_active' ? 'Trial Active' : 'Nexus Active';
            seatEl.textContent = 'Active Pro Session (1/1)';
            if (ssoBtn) {
                ssoBtn.textContent = 'Account Linked & Active ✓ (Open Portal ↗)';
                ssoBtn.style.background = '#10B981'; 
                ssoBtn.style.color = '#FFFFFF'; 
                ssoBtn.style.border = '1px solid #059669';
                ssoBtn.dataset.active = 'true';
                ssoBtn.style.display = 'block';
                ssoBtn.disabled = false;
            }
            if (result.expires_at) {
                const exp = new Date(result.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                expiryEl.textContent = `Expires ${exp}`;
            }
            if (result.watchlists) {
                chrome.storage.local.set({ 
                    hify_cached_watchlists: result.watchlists, 
                    hify_auth_status: 'authorized',
                    hify_user_email: email,
                    hify_portal_origin: PORTAL_BASE,
                    hify_watchlists_updated_at: Date.now(),
                    hify_watchlists_email: email,
                    hify_expires_at: result.expires_at || null,
                    hify_status: result.status || 'active',
                    hify_last_seat_check: Date.now()
                });
                broadcastToActiveTabs({ action: 'HYDRATE_WATCHLISTS', watchlists: result.watchlists });
                broadcastToActiveTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized' });
                broadcastToActiveTabs({ action: 'UPDATE_UI' });
            }
        } else if (isAuthError) {
            if (reclaimBtn) reclaimBtn.style.display = 'none';
            if (unlinkBtn) unlinkBtn.style.display = 'block';
            badgeEl.className = 'badge badge-expired';
            badgeEl.textContent = result?.error === 'SUBSCRIPTION_EXPIRED' ? 'Expired' : (result?.error === 'TRIAL_AVAILABLE' ? 'Trial Ready' : (result?.error || 'Locked'));
            seatEl.textContent = result?.message || 'Access locked';
            expiryEl.textContent = '';
            if (ssoBtn) {
                ssoBtn.textContent = result?.error === 'TRIAL_AVAILABLE' ? 'Activate 30-Day Free Pass ↗' : 'Activate Pass on HIFY ↗';
                ssoBtn.style.background = '#C8A951'; 
                ssoBtn.style.color = '#18181B'; 
                ssoBtn.style.border = '1px solid #B6933A';
                ssoBtn.dataset.active = 'portal_link';
                ssoBtn.style.display = 'block';
                ssoBtn.disabled = false;
            }
            chrome.storage.local.set({ 
                hify_auth_status: 'locked', 
                hify_lock_reason: result?.message || 'Nexus Pro subscription required',
                hify_portal_origin: PORTAL_BASE
            });
            broadcastToActiveTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'locked' });
            broadcastToActiveTabs({ action: 'UPDATE_UI' });
        } else {
            // Offline or service failure
            if (unlinkBtn) unlinkBtn.style.display = 'block';
            badgeEl.className = 'badge badge-offline';
            badgeEl.textContent = 'Offline / Cached';
            seatEl.textContent = 'Viewing cached watchlists';
            expiryEl.textContent = '';
        }
    });
}

function initPopup() {
    // Purge any stale localhost origin from storage and set master origin
    chrome.storage.local.get(['hify_portal_origin', 'hify_user_email', 'hify_user_uid', 'hify_auth_token', 'hify_auth_status'], (data) => {
        const rawOrigin = data?.hify_portal_origin;
        if (!rawOrigin || rawOrigin.includes('localhost') || rawOrigin.includes('127.0.0.1') || rawOrigin.includes('dev.happy-investing.in') || rawOrigin.includes('qa.happy-investing.in') || rawOrigin !== PORTAL_BASE) {
            chrome.storage.local.set({ hify_portal_origin: PORTAL_BASE });
        }

        const ssoBtn = document.getElementById('sso_link_btn');
        if (ssoBtn) ssoBtn.href = `${PORTAL_BASE}/login`;
        const portalLink = document.getElementById('portal_link') || document.querySelector('.portal-link');
        if (portalLink) portalLink.href = `${PORTAL_BASE}/nexus`;

        if (data?.hify_user_email && data?.hify_auth_status !== 'unlinked') {
            checkAccountStatus(data.hify_user_email, data.hify_user_uid, data.hify_auth_token);
        } else {
            checkAccountStatus('', '', null);
        }
    });

    // Load Screener thresholds
    chrome.storage.local.get(fields, (data) => {
        fields.forEach(f => {
            const el = document.getElementById(f);
            if (el) {
                el.value = (data[f] !== undefined) ? data[f] : defaults[f];
            }
        });
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPopup);
} else {
    initPopup();
}

/**
 * 2. Unlink / Sign Out
 */
document.getElementById('unlink_btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('unlink_btn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Signing Out...';
    }

    const keysToRemove = [
        'hify_user_email',
        'hify_user_uid',
        'hify_auth_token',
        'hify_refresh_token',
        'hify_auth_token_exp',
        'hify_cached_watchlists',
        'hify_displaced_info',
        'hify_auth_error',
        'hify_watchlists_updated_at',
        'hify_watchlists_email',
        'hify_status',
        'hify_expires_at'
    ];

    try {
        // 1. Tell background service worker to clear memory tokens and cached identity
        await new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: 'SIGN_OUT' }, () => resolve());
        }).catch(() => {});

        // 2. Clear local storage and explicitly mark unlinked state
        await new Promise((resolve) => {
            chrome.storage.local.remove(keysToRemove, () => {
                chrome.storage.local.set({
                    hify_auth_status: 'unlinked',
                    hify_explicit_signout: true,
                    hify_portal_origin: PORTAL_BASE
                }, () => resolve());
            });
        });

        // 3. Notify all open tabs to lock down and purge in-memory session
        broadcastToActiveTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'unlinked' });
        broadcastToActiveTabs({ action: 'EXTENSION_EXPLICIT_SIGNOUT' });
        broadcastToActiveTabs({ action: 'UPDATE_UI' });

        // 4. Update UI immediately
        showToast('Signed out of HIFY Nexus');
        checkAccountStatus('', '');
    } catch (e) {
        console.error('[HIFY Popup] Sign out failed:', e);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Sign Out / Unlink Extension';
        }
    }
});

/**
 * 4. Reclaim Seat Trigger (Anti-Thrashing)
 */
let popupCooldownTimer = null;
let popupCooldownSeconds = 0;

document.getElementById('reclaim_seat_btn')?.addEventListener('click', () => {
    const btn = document.getElementById('reclaim_seat_btn');
    if (popupCooldownSeconds > 0) return;

    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Claiming Seat...';
    }

    chrome.runtime.sendMessage({ action: 'CLAIM_DEVICE_SEAT' }, (res) => {
        if (res && res.success) {
            chrome.storage.local.get(['hify_user_email', 'hify_user_uid'], (data) => {
                checkAccountStatus(data.hify_user_email, data.hify_user_uid, null, false, true);
            });
            return;
        }

        if (res?.error === 'DISPLACEMENT_RATE_LIMITED') {
            alert('Too many rapid device switches. Please wait 5 minutes before switching again.');
        } else {
            alert(res?.error || 'Failed to claim seat.');
        }

        // Start 60-second cooldown
        popupCooldownSeconds = 60;
        if (btn) btn.disabled = true;
        if (popupCooldownTimer) clearInterval(popupCooldownTimer);
        popupCooldownTimer = setInterval(() => {
            popupCooldownSeconds--;
            if (popupCooldownSeconds <= 0) {
                clearInterval(popupCooldownTimer);
                popupCooldownTimer = null;
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = '🔄 Reclaim Seat on This Device';
                }
            } else if (btn) {
                btn.textContent = `Reclaim Seat (${popupCooldownSeconds}s)`;
            }
        }, 1000);
    });
});

/**
 * 4b. Manual Refresh Trigger
 */
function triggerManualRefresh() {
    chrome.storage.local.get(['hify_user_email', 'hify_user_uid', 'hify_auth_token'], (data) => {
        if (data?.hify_user_email) {
            showToast('Syncing latest watchlists...');
            checkAccountStatus(data.hify_user_email, data.hify_user_uid, data.hify_auth_token, false, true);
        }
    });
}
document.getElementById('sync_btn')?.addEventListener('click', triggerManualRefresh);
document.getElementById('manual_sync_btn')?.addEventListener('click', triggerManualRefresh);
document.querySelector('.sync-btn')?.addEventListener('click', triggerManualRefresh);

document.getElementById('sso_link_btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    const btn = document.getElementById('sso_link_btn');
    if (btn?.dataset?.active === 'true' || btn?.dataset?.active === 'portal_link') {
        if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
            chrome.tabs.create({ url: `${PORTAL_BASE}/nexus` });
        } else {
            window.open(`${PORTAL_BASE}/nexus`, '_blank');
        }
        return;
    }
    if (btn) {
        btn.textContent = 'Connecting with Google...';
        btn.disabled = true;
    }
    // Clear explicit signout flag so incoming token handoff is accepted
    chrome.storage.local.remove(['hify_explicit_signout'], () => {
        chrome.runtime.sendMessage({ action: 'START_GOOGLE_SSO' });
    });
    setTimeout(() => {
        if (btn && btn.textContent.includes('Connecting')) {
            btn.textContent = '⚡ Sign in with Google (1-Click SSO)';
            btn.disabled = false;
        }
    }, 6000);
});

if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.hify_auth_status || changes.hify_user_email || changes.hify_auth_token)) {
            const newStatus = changes.hify_auth_status?.newValue;
            const oldStatus = changes.hify_auth_status?.oldValue;
            const newEmail = changes.hify_user_email?.newValue;
            const oldEmail = changes.hify_user_email?.oldValue;
            const newToken = changes.hify_auth_token?.newValue;
            const oldToken = changes.hify_auth_token?.oldValue;

            if (newStatus === oldStatus && newEmail === oldEmail && newToken === oldToken) {
                return;
            }

            chrome.storage.local.get(['hify_user_email', 'hify_user_uid', 'hify_auth_token', 'hify_auth_status'], (data) => {
                if (data.hify_auth_status === 'unlinked' || !data.hify_user_email) {
                    checkAccountStatus('', '', null);
                } else {
                    checkAccountStatus(data.hify_user_email, data.hify_user_uid, data.hify_auth_token, false, false);
                }
            });
        }
    });
}

/**
 * 5. Save & Apply Thresholds
 */
document.getElementById('apply')?.addEventListener('click', () => {
    const applyBtn = document.getElementById('apply');
    let settings = {};
    fields.forEach(f => {
        const el = document.getElementById(f);
        if (el) settings[f] = parseFloat(el.value);
    });

    if (applyBtn) {
        applyBtn.disabled = true;
        applyBtn.textContent = 'Saved ✓';
    }

    chrome.storage.local.set(settings, () => {
        broadcastToActiveTabs({ action: 'UPDATE_UI', config: settings });
        showToast('Thresholds saved ✓');
        setTimeout(() => {
            if (applyBtn) {
                applyBtn.disabled = false;
                applyBtn.textContent = 'Apply Changes';
            }
            try { window.close(); } catch (e) {}
        }, 500);
    });
});

/**
 * 6. Factory Reset
 */
document.getElementById('reset')?.addEventListener('click', () => {
    chrome.storage.local.set(defaults, () => {
        broadcastToActiveTabs({ action: 'UPDATE_UI', config: defaults });
        showToast('Reset to defaults');
        setTimeout(() => {
            location.reload();
        }, 300);
    });
});
