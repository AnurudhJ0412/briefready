/**
 * BriefReady — Browser-Local Authentication, Social Providers,
 * Workspace Profile & Saved Briefs
 */
(function (global) {
  'use strict';

  const USERS_KEY = 'briefready_users_v1';
  const SESSION_KEY = 'briefready_session_v1';
  const SAVED_KEY = 'briefready_saved_briefs_v1';

  const DEMO_EMAIL = 'demo@briefready.app';
  const DEMO_PASS = 'BriefReady2026!';

  const SOCIAL_PROVIDERS = {
    google: {
      id: 'google',
      label: 'Google',
      name: 'Google Workspace User',
      email: 'google.user@briefready.local',
      studio: 'Google Connected'
    },
    facebook: {
      id: 'facebook',
      label: 'Facebook',
      name: 'Facebook Studio User',
      email: 'facebook.user@briefready.local',
      studio: 'Facebook Connected'
    },
    github: {
      id: 'github',
      label: 'GitHub',
      name: 'GitHub Developer',
      email: 'github.dev@briefready.local',
      studio: 'GitHub Connected'
    }
  };

  async function hashPassword(password) {
    const raw = `briefready-salt::${String(password || '')}`;
    if (global.crypto && global.crypto.subtle && global.isSecureContext) {
      try {
        const bytes = new TextEncoder().encode(raw);
        const buf = await global.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (_) {
        // Fallback below for file://
      }
    }
    let h1 = 0x811c9dc5;
    for (let i = 0; i < raw.length; i += 1) {
      h1 ^= raw.charCodeAt(i);
      h1 = Math.imul(h1, 0x01000193);
    }
    return `fnv-${(h1 >>> 0).toString(16)}`;
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  async function ensureDemoUser() {
    const users = readJson(USERS_KEY, []);
    if (!Array.isArray(users)) return [];
    const exists = users.some((u) => u.email === DEMO_EMAIL);
    if (!exists) {
      const passHash = await hashPassword(DEMO_PASS);
      users.push({
        id: 'user-demo',
        name: 'Anurudh Jaiswal',
        studio: 'Eclipse_Coder_ Studio',
        email: DEMO_EMAIL,
        passHash,
        createdAt: '2026-12-10'
      });
      writeJson(USERS_KEY, users);
    }
    return users;
  }

  function getSession() {
    const s = readJson(SESSION_KEY, null);
    if (!s || !s.email) {
      return { mode: 'guest', userId: 'guest', name: 'Guest User', studio: '', email: '' };
    }
    return s;
  }

  function logout() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {
      // ignore
    }
    return getSession();
  }

  async function signInWithProvider(providerKey) {
    const key = String(providerKey || '').toLowerCase();
    const prov = SOCIAL_PROVIDERS[key];
    if (!prov) {
      return { error: 'Unsupported sign-in provider.' };
    }

    const users = await ensureDemoUser();
    let user = users.find((u) => u.email === prov.email);
    if (!user) {
      user = {
        id: `user-${key}`,
        name: prov.name,
        studio: prov.studio,
        email: prov.email,
        provider: prov.id,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      users.push(user);
      writeJson(USERS_KEY, users);
    }

    const session = {
      mode: 'authenticated',
      userId: user.id,
      name: user.name,
      studio: user.studio || '',
      email: user.email,
      provider: prov.id
    };
    writeJson(SESSION_KEY, session);
    return { session, providerLabel: prov.label };
  }

  async function signIn(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { error: 'Enter a valid email address.' };
    }
    if (cleanPass.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }

    const users = await ensureDemoUser();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
      return { error: 'No local account found for that email. Try Create Account, Social Sign-In, or Demo Sign-In.' };
    }
    if (!user.passHash) {
      return { error: 'This account uses social sign-in. Use its provider button or Create Account.' };
    }
    const passHash = await hashPassword(cleanPass);
    if (user.passHash !== passHash) {
      return { error: 'Incorrect password for this account.' };
    }

    const session = {
      mode: 'authenticated',
      userId: user.id,
      name: user.name,
      studio: user.studio || '',
      email: user.email
    };
    writeJson(SESSION_KEY, session);
    return { session };
  }

  async function register(details) {
    const name = String((details && details.name) || '').trim();
    const studio = String((details && details.studio) || '').trim();
    const email = String((details && details.email) || '').trim().toLowerCase();
    const password = String((details && details.password) || '');

    if (name.length < 2) {
      return { error: 'Please enter your full name (at least 2 characters).' };
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }

    const users = await ensureDemoUser();
    if (users.some((u) => u.email === email)) {
      return { error: 'An account with this email already exists. Please Sign In.' };
    }

    const passHash = await hashPassword(password);
    const newUser = {
      id: `user-${Date.now()}`,
      name,
      studio,
      email,
      passHash,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.push(newUser);
    writeJson(USERS_KEY, users);

    const session = {
      mode: 'authenticated',
      userId: newUser.id,
      name: newUser.name,
      studio: newUser.studio,
      email: newUser.email
    };
    writeJson(SESSION_KEY, session);
    return { session };
  }

  function updateProfile(updates) {
    const session = getSession();
    const nextSession = {
      ...session,
      name: String(updates.name || session.name || 'Guest User').trim(),
      studio: String(updates.studio || '').trim()
    };
    if (session.mode === 'authenticated') {
      const users = readJson(USERS_KEY, []);
      const idx = users.findIndex((u) => u.id === session.userId);
      if (idx >= 0) {
        users[idx].name = nextSession.name;
        users[idx].studio = nextSession.studio;
        writeJson(USERS_KEY, users);
      }
    }
    writeJson(SESSION_KEY, nextSession);
    return nextSession;
  }

  function listSavedBriefs(userId) {
    const all = readJson(SAVED_KEY, {});
    const owner = userId || 'guest';
    return Array.isArray(all[owner]) ? all[owner] : [];
  }

  function saveBriefSnapshot(userId, briefState, customLabel) {
    const owner = userId || 'guest';
    const all = readJson(SAVED_KEY, {});
    const list = Array.isArray(all[owner]) ? all[owner] : [];

    const title = String(customLabel || (briefState.brief && briefState.brief.projectTitle) || 'Untitled Brief').trim();
    const entry = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      domainId: briefState.domainId || 'general',
      completeness: (briefState.readiness && briefState.readiness.completeness) || 0,
      riskLevel: (briefState.readiness && briefState.readiness.riskLevel) || 'Low Risk',
      confirmedCount: (briefState.confirmed || []).length,
      missingCount: (briefState.missing || []).length,
      savedAt: new Date().toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      snapshot: JSON.parse(JSON.stringify(briefState))
    };

    list.unshift(entry);
    all[owner] = list.slice(0, 20);
    writeJson(SAVED_KEY, all);
    return entry;
  }

  function deleteSavedBrief(userId, savedId) {
    const owner = userId || 'guest';
    const all = readJson(SAVED_KEY, {});
    const list = Array.isArray(all[owner]) ? all[owner] : [];
    all[owner] = list.filter((item) => item.id !== savedId);
    writeJson(SAVED_KEY, all);
    return all[owner];
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.Auth = {
    DEMO_EMAIL,
    DEMO_PASS,
    SOCIAL_PROVIDERS,
    ensureDemoUser,
    getSession,
    signIn,
    signInWithProvider,
    register,
    logout,
    updateProfile,
    listSavedBriefs,
    saveBriefSnapshot,
    deleteSavedBrief
  };
})(window);
