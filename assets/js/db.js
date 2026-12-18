/**
 * Ergo Move Cloud Database & Synchronization Layer
 * Real-time synchronization across Mobile, Laptop, and Tablet devices
 * Powered by Firebase Realtime Database REST API with localStorage fallback
 */

(function(window) {
  'use strict';

  const DEFAULT_DOCTORS = [
    {
      id: 'dr-elena',
      name: 'Dr. Elena Vance, DPT, OCS',
      title: 'Head of Orthopedic & Spinal Rehabilitation',
      specialty: 'Orthopedic & Spinal Rehabilitation',
      status: 'On Duty',
      patients: 0,
      sessions: 0,
      rating: 4.9,
      initials: 'EV',
      color: '#0d9488',
      desc: '15+ Yrs experience - Board Certified Orthopedic Specialist (OCS). Fellowship in Spinal Manual Therapy.',
      location: 'Central Clinic'
    },
    {
      id: 'marcus',
      name: 'Dr. Marcus Cole, DPT, SCS',
      title: 'Sports Medicine & Performance Specialist',
      specialty: 'Sports Injury & Musculoskeletal Rehab',
      status: 'On Duty',
      patients: 0,
      sessions: 0,
      rating: 4.8,
      initials: 'MC',
      color: '#0891b2',
      desc: '12+ Yrs experience - Sports Certified Specialist (SCS). Former sports physio for elite track & athletics.',
      location: 'Sports Wing'
    },
    {
      id: 'dr-priya',
      name: 'Dr. Priya Sharma, DPT, NCS',
      title: 'Neurological & Post-Surgical Lead',
      specialty: 'Neurological & Post-Surgical Rehabilitation',
      status: 'On Leave',
      patients: 0,
      sessions: 0,
      rating: 4.9,
      initials: 'PS',
      color: '#7c3aed',
      desc: '10+ Yrs experience - Neurologic Certified Specialist (NCS). BPPV vertigo, stroke recovery, and inner-ear balance.',
      location: 'Central Clinic'
    },
    {
      id: 'dr-james',
      name: 'Dr. James Liu, DPT',
      title: 'Pediatric & Geriatric Physical Therapy',
      specialty: 'Pediatric & Geriatric Physical Therapy',
      status: 'On Duty',
      patients: 0,
      sessions: 0,
      rating: 4.7,
      initials: 'JL',
      color: '#f97316',
      desc: '8+ Yrs experience - Posture correction, ergonomic desk rehab, and geriatric mobility preservation.',
      location: 'Central Clinic'
    }
  ];

  const DEFAULT_SERVICES = [
    {
      id: 'initial-assessment',
      name: 'Comprehensive Biomechanical Assessment',
      price: 'PKR 27,000',
      duration: '60 Min',
      badge: 'Recommended for New Patients',
      desc: 'Full orthopedic joint tests, motion capture, root-cause diagnosis, and personalized recovery roadmap.',
      sessions: 0,
      color: '#0d9488',
      icon: 'fa-stethoscope'
    },
    {
      id: 'orthopedic',
      name: 'Orthopedic Rehabilitation & Manual Therapy',
      price: 'PKR 27,000',
      duration: '50 Min',
      badge: 'Orthopedic Clinic',
      desc: 'Evidence-based joint mobilization, soft tissue release, and functional strength restoration.',
      sessions: 0,
      color: '#0891b2',
      icon: 'fa-bone'
    },
    {
      id: 'spine',
      name: 'Spinal Decompression & Lumbar Therapy',
      price: 'PKR 22,000',
      duration: '45 Min',
      badge: 'Spine Clinic',
      desc: 'For herniated lumbar discs, acute sciatica nerve pain, spinal stenosis, and postural facet irritation.',
      sessions: 0,
      color: '#7c3aed',
      icon: 'fa-user-nurse'
    },
    {
      id: 'sports',
      name: 'Sports Injury Recovery & Conditioning',
      price: 'PKR 18,000',
      duration: '40 Min',
      badge: 'Athletes',
      desc: 'ACL rehabilitation, rotator cuff tendinitis, hamstring tears, ankle sprains, and sport-specific plyometrics.',
      sessions: 0,
      color: '#f97316',
      icon: 'fa-running'
    },
    {
      id: 'postop',
      name: 'Post-Surgical Orthopedic Care',
      price: 'PKR 32,000',
      duration: '55 Min',
      badge: 'Post-Surgery',
      desc: 'Safe structured phase-based recovery following total knee/hip arthroplasty, labral repairs, and fusions.',
      sessions: 0,
      color: '#ef4444',
      icon: 'fa-procedures'
    },
    {
      id: 'needling',
      name: 'Dry Needling & Myofascial Release',
      price: 'PKR 15,000',
      duration: '30 Min',
      badge: 'Trigger Point Therapy',
      desc: 'Targeted intramuscular dry needling and myofascial release for stubborn knots and muscle tension.',
      sessions: 0,
      color: '#14b8a6',
      icon: 'fa-syringe'
    },
    {
      id: 'ultrasound',
      name: 'Ultrasound & Electrotherapy Modalities',
      price: 'PKR 12,000',
      duration: '25 Min',
      badge: 'High-Tech Modality',
      desc: 'Therapeutic ultrasound, TENS, and interferential current to accelerate tissue healing and reduce inflammation.',
      sessions: 0,
      color: '#0284c7',
      icon: 'fa-wave-square'
    },
    {
      id: 'pediatric',
      name: 'Pediatric & Posture Physio',
      price: 'PKR 20,000',
      duration: '40 Min',
      badge: 'Pediatric & Posture',
      desc: 'Gentle developmental mobility, scoliosis/posture correction, and ergonomic alignment for children and teens.',
      sessions: 0,
      color: '#a855f7',
      icon: 'fa-child'
    }
  ];

  const DEFAULT_APPOINTMENTS = [];
  const DEFAULT_PATIENTS = [];
  const DEFAULT_PAYMENTS = [];
  const DEFAULT_MESSAGES = [];

  // Live Firebase Realtime Database URL for Ergo Move Clinic
  const DEFAULT_CLOUD_DB_BASE = 'https://ergo-move-clinic-default-rtdb.firebaseio.com';

  function normalizeCloudUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw.trim().replace(/\/+$/, '').replace(/\.json$/i, '');
  }

  function normalizeList(val) {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === 'object') return Object.values(val).filter(Boolean);
    return [];
  }

  const MONTH_NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const DAY_KEYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const CLINIC_TIME_SLOTS = [
    '8:30 AM', '9:15 AM', '10:00 AM', '10:45 AM', '11:30 AM',
    '1:00 PM', '1:45 PM', '2:30 PM', '3:15 PM', '4:00 PM',
    '4:45 PM', '5:30 PM', '6:15 PM', '7:00 PM'
  ];

  function createDefaultWeeklySchedule() {
    return {
      Mon: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Tue: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Wed: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Thu: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Fri: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Sat: { active: true, start: '8:30 AM', end: '7:00 PM' },
      Sun: { active: false, start: '8:30 AM', end: '7:00 PM' }
    };
  }

  function parseTimeToMinutes(t) {
    const norm = normalizeTimeSlot(t);
    const m = norm.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (!m) return -1;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ap = m[3];
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  }

  function getDayKeyFromDate(dateStr, isoDate) {
    const iso = String(isoDate || '').trim();
    const isoMatch = iso.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoMatch) {
      const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      if (!isNaN(dt.getTime())) return DAY_KEYS[dt.getDay()];
    }
    const raw = String(dateStr || '').trim();
    const dayPrefix = raw.match(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b/i);
    if (dayPrefix) {
      const lower = dayPrefix[1].toLowerCase();
      return DAY_KEYS.find(k => k.toLowerCase() === lower) || '';
    }
    const rawIso = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (rawIso) {
      const dt = new Date(Number(rawIso[1]), Number(rawIso[2]) - 1, Number(rawIso[3]));
      if (!isNaN(dt.getTime())) return DAY_KEYS[dt.getDay()];
    }
    return '';
  }

  function normalizeDoctorSchedule(doc) {
    const def = createDefaultWeeklySchedule();
    const src = (doc && doc.schedule && typeof doc.schedule === 'object') ? doc.schedule : {};
    const out = {};
    DAY_KEYS.forEach(day => {
      const row = src[day];
      if (row && typeof row === 'object') {
        out[day] = {
          active: row.active !== false,
          start: row.start ? normalizeTimeSlot(row.start) : def[day].start,
          end: row.end ? normalizeTimeSlot(row.end) : def[day].end
        };
      } else {
        out[day] = Object.assign({}, def[day]);
      }
    });
    return out;
  }

  function normalizeDoctorBase(name) {
    return String(name || '').split(',')[0].trim().toLowerCase();
  }

  function normalizeTimeSlot(t) {
    const raw = String(t || '').trim().toUpperCase().replace(/\s+/g, ' ');
    const m = raw.match(/^0?(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (m) return `${Number(m[1])}:${m[2]} ${m[3]}`;
    return raw;
  }

  function extractDateInfo(rawDate, explicitIso) {
    let isoDate = String(explicitIso || '').trim();
    let monthDay = '';
    const str = String(rawDate || '').trim();

    const isoMatch = (isoDate || str).match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const y = isoMatch[1];
      const mIdx = Number(isoMatch[2]) - 1;
      const dNum = Number(isoMatch[3]);
      if (!isoDate) {
        isoDate = `${y}-${String(mIdx + 1).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
      }
      if (MONTH_NAMES[mIdx] && dNum) {
        monthDay = `${MONTH_NAMES[mIdx]} ${dNum}`;
      }
    }

    if (!monthDay) {
      const mdMatch = str.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/);
      if (mdMatch) {
        monthDay = `${mdMatch[1]} ${Number(mdMatch[2])}`;
      }
    }

    return { isoDate, monthDay };
  }

  function extractApptTime(appt) {
    if (!appt) return '';
    if (appt.time) return normalizeTimeSlot(appt.time);
    const combined = String(appt.datetime || appt.date || '');
    const m = combined.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
    return m ? normalizeTimeSlot(m[1]) : '';
  }

  function datesMatch(infoA, infoB) {
    if (infoA.isoDate && infoB.isoDate) {
      return infoA.isoDate === infoB.isoDate;
    }
    if (infoA.monthDay && infoB.monthDay) {
      return infoA.monthDay === infoB.monthDay;
    }
    return false;
  }

  const DB = {
    isOnline: navigator.onLine,
    cloudStatus: 'connecting', // 'connecting' | 'connected' | 'error'
    lastCloudError: '',
    lastSyncedAt: null,
    _pollingTimer: null,

    data: {
      appointments: [],
      patients: [],
      doctors: [],
      services: [],
      payments: [],
      messages: [],
      notifications: [],
      settings: {
        adminEmail: 'nizamudin1804@gmail.com',
        adminPassword: 'admin123',
        clinicName: 'Ergo Move Physiotherapy Clinic',
        clinicPhone: '+92 300 555 7497',
        clinicAddress: '450 Health Sciences Parkway, Suite 300'
      }
    },

    listeners: [],
    statusListeners: [],

    getCloudUrl: function() {
      try {
        const override = localStorage.getItem('em_cloud_db_url');
        const cleaned = normalizeCloudUrl(override);
        if (cleaned && cleaned !== 'https://ergomove-clinic-default-rtdb.firebaseio.com') {
          return cleaned;
        }
      } catch (e) {}
      return normalizeCloudUrl(DEFAULT_CLOUD_DB_BASE);
    },

    setCloudUrl: async function(newUrl) {
      const cleaned = normalizeCloudUrl(newUrl);
      if (cleaned) {
        localStorage.setItem('em_cloud_db_url', cleaned);
      } else {
        localStorage.removeItem('em_cloud_db_url');
      }
      return await this.syncFromCloud();
    },

    testCloudConnection: async function(urlToTest) {
      const base = normalizeCloudUrl(urlToTest || this.getCloudUrl());
      if (!base || !base.startsWith('http')) {
        return { ok: false, status: 0, error: 'Invalid database URL' };
      }
      try {
        const res = await fetch(`${base}/ergomove.json`, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) {
          return {
            ok: false,
            status: res.status,
            error: res.status === 404
              ? 'Database not found (404). Create Realtime Database in Firebase Console first.'
              : `HTTP Error ${res.status}`
          };
        }
        return { ok: true, status: res.status, error: '' };
      } catch (err) {
        return { ok: false, status: 0, error: err.message || 'Network/CORS error' };
      }
    },

    subscribe: function(callback) {
      if (typeof callback === 'function') {
        this.listeners.push(callback);
      }
    },

    subscribeStatus: function(callback) {
      if (typeof callback === 'function') {
        this.statusListeners.push(callback);
        try {
          callback({
            status: this.cloudStatus,
            error: this.lastCloudError,
            lastSyncedAt: this.lastSyncedAt,
            url: this.getCloudUrl()
          });
        } catch (e) {}
      }
    },

    notifyListeners: function(collectionName) {
      this.listeners.forEach(cb => {
        try { cb(collectionName, this.data); } catch (e) { console.error(e); }
      });
    },

    notifyStatus: function() {
      const payload = {
        status: this.cloudStatus,
        error: this.lastCloudError,
        lastSyncedAt: this.lastSyncedAt,
        url: this.getCloudUrl()
      };
      this.statusListeners.forEach(cb => {
        try { cb(payload); } catch (e) {}
      });
    },

    init: async function() {
      this.hydrateFromLocal();

      try {
        await this.syncFromCloud();
      } catch (err) {
        console.warn('[ErgoMove DB] Cloud sync initial load failed, using local fallback:', err.message);
      }

      this.startRealtimePolling();
      return this.data;
    },

    hydrateFromLocal: function() {
      try {
        const storedAppts = localStorage.getItem('em_appointments');
        this.data.appointments = storedAppts ? JSON.parse(storedAppts) : [...DEFAULT_APPOINTMENTS];

        const storedDocs = localStorage.getItem('em_doctors');
        this.data.doctors = storedDocs ? JSON.parse(storedDocs) : [...DEFAULT_DOCTORS];

        const storedPats = localStorage.getItem('em_patients');
        this.data.patients = storedPats ? JSON.parse(storedPats) : [...DEFAULT_PATIENTS];

        const storedServs = localStorage.getItem('em_services');
        this.data.services = storedServs ? JSON.parse(storedServs) : [...DEFAULT_SERVICES];

        const storedPays = localStorage.getItem('em_payments');
        this.data.payments = storedPays ? JSON.parse(storedPays) : [...DEFAULT_PAYMENTS];

        const storedMsgs = localStorage.getItem('em_messages');
        this.data.messages = storedMsgs ? JSON.parse(storedMsgs) : [...DEFAULT_MESSAGES];

        const storedSettings = localStorage.getItem('em_settings');
        if (storedSettings) {
          this.data.settings = Object.assign({}, this.data.settings, JSON.parse(storedSettings));
        }

        const storedNotifs = localStorage.getItem('em_notifications');
        this.data.notifications = storedNotifs ? JSON.parse(storedNotifs) : [];
      } catch (e) {
        console.error('Error hydrating from local storage:', e);
      }
    },

    saveToLocal: function(collection) {
      try {
        if (!collection || collection === 'appointments') localStorage.setItem('em_appointments', JSON.stringify(this.data.appointments));
        if (!collection || collection === 'doctors') localStorage.setItem('em_doctors', JSON.stringify(this.data.doctors));
        if (!collection || collection === 'patients') localStorage.setItem('em_patients', JSON.stringify(this.data.patients));
        if (!collection || collection === 'services') localStorage.setItem('em_services', JSON.stringify(this.data.services));
        if (!collection || collection === 'payments') localStorage.setItem('em_payments', JSON.stringify(this.data.payments));
        if (!collection || collection === 'messages') localStorage.setItem('em_messages', JSON.stringify(this.data.messages));
        if (!collection || collection === 'settings') localStorage.setItem('em_settings', JSON.stringify(this.data.settings));
        if (!collection || collection === 'notifications') localStorage.setItem('em_notifications', JSON.stringify(this.data.notifications));
      } catch (e) {
        console.warn('Local storage save error:', e);
      }
    },

    syncFromCloud: async function() {
      const cloudBase = this.getCloudUrl();
      if (!cloudBase) {
        this.cloudStatus = 'error';
        this.lastCloudError = 'No cloud database URL configured';
        this.notifyStatus();
        return false;
      }

      const url = `${cloudBase}/ergomove.json`;
      let response;
      try {
        response = await fetch(url, {
          method: 'GET',
          headers: { 'Accept': 'application/json' },
          cache: 'no-store'
        });
      } catch (netErr) {
        this.cloudStatus = 'error';
        this.lastCloudError = netErr.message || 'Network error';
        this.notifyStatus();
        throw netErr;
      }

      if (!response.ok) {
        this.cloudStatus = 'error';
        this.lastCloudError = response.status === 404
          ? 'Firebase database not found (404)'
          : `HTTP ${response.status}`;
        this.notifyStatus();
        throw new Error('Cloud DB HTTP Error: ' + response.status);
      }

      const remote = await response.json();
      this.cloudStatus = 'connected';
      this.lastCloudError = '';
      this.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();

      if (!remote) {
        await this.pushAllToCloud();
        return true;
      }

      const isInit = Boolean(remote._initialized);

      if (remote.appointments !== undefined || isInit) {
        this.data.appointments = normalizeList(remote.appointments);
        this.saveToLocal('appointments');
      }
      if (remote.doctors !== undefined) {
        const docs = normalizeList(remote.doctors);
        if (docs.length > 0) {
          this.data.doctors = docs;
          this.saveToLocal('doctors');
        }
      }
      if (remote.patients !== undefined || isInit) {
        this.data.patients = normalizeList(remote.patients);
        this.saveToLocal('patients');
      }
      if (remote.services !== undefined) {
        const srvs = normalizeList(remote.services);
        if (srvs.length > 0) {
          this.data.services = srvs;
          this.saveToLocal('services');
        }
      }
      if (remote.payments !== undefined || isInit) {
        this.data.payments = normalizeList(remote.payments);
        this.saveToLocal('payments');
      }
      if (remote.messages !== undefined || isInit) {
        this.data.messages = normalizeList(remote.messages);
        this.saveToLocal('messages');
      }
      if (remote.notifications !== undefined || isInit) {
        this.data.notifications = normalizeList(remote.notifications);
        this.saveToLocal('notifications');
      }
      if (remote.settings && typeof remote.settings === 'object') {
        this.data.settings = Object.assign({}, this.data.settings, remote.settings);
        this.saveToLocal('settings');
      }

      this.notifyListeners('all');
      return true;
    },

    saveCollection: async function(collectionName) {
      this.saveToLocal(collectionName);
      this.notifyListeners(collectionName);

      const cloudBase = this.getCloudUrl();
      if (!cloudBase) return false;

      try {
        const url = `${cloudBase}/ergomove/${collectionName}.json`;
        const val = this.data[collectionName];
        const res = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(val)
        });
        if (!res.ok) {
          this.cloudStatus = 'error';
          this.lastCloudError = `Save failed (HTTP ${res.status})`;
          this.notifyStatus();
          return false;
        }
        // Mark initialized so empty arrays sync across devices
        await fetch(`${cloudBase}/ergomove/_initialized.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(true)
        });
        this.cloudStatus = 'connected';
        this.lastCloudError = '';
        this.lastSyncedAt = new Date().toISOString();
        this.notifyStatus();
        return true;
      } catch (err) {
        this.cloudStatus = 'error';
        this.lastCloudError = err.message || 'Cloud push failed';
        this.notifyStatus();
        console.warn(`[ErgoMove DB] Could not push ${collectionName} to cloud:`, err.message);
        return false;
      }
    },

    pushAllToCloud: async function() {
      const cloudBase = this.getCloudUrl();
      if (!cloudBase) return false;

      try {
        const url = `${cloudBase}/ergomove.json`;
        const res = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            _initialized: true,
            appointments: this.data.appointments,
            doctors: this.data.doctors,
            patients: this.data.patients,
            services: this.data.services,
            payments: this.data.payments,
            messages: this.data.messages,
            notifications: this.data.notifications,
            settings: this.data.settings
          })
        });
        if (!res.ok) {
          this.cloudStatus = 'error';
          this.lastCloudError = `HTTP ${res.status}`;
          this.notifyStatus();
          return false;
        }
        this.cloudStatus = 'connected';
        this.lastCloudError = '';
        this.lastSyncedAt = new Date().toISOString();
        this.notifyStatus();
        return true;
      } catch (err) {
        this.cloudStatus = 'error';
        this.lastCloudError = err.message;
        this.notifyStatus();
        console.warn('[ErgoMove DB] Push all failed:', err.message);
        return false;
      }
    },

    startRealtimePolling: function() {
      if (this._pollingTimer) clearInterval(this._pollingTimer);
      this._pollingTimer = setInterval(async () => {
        try {
          await this.syncFromCloud();
        } catch (e) {}
      }, 4000);
    },

    addAppointment: async function(apptData) {
      if (!apptData.id) {
        apptData.id = 'EM-' + Math.floor(10000 + Math.random() * 90000);
      }

      // Pull latest cloud data before writing so other devices' appointments are not overwritten
      try {
        await Promise.race([
          this.syncFromCloud(),
          new Promise(resolve => setTimeout(resolve, 2500))
        ]);
      } catch (e) {}

      // Prevent booking on a doctor's off day / outside working hours
      const targetDate = apptData.appointmentDate || apptData.date;
      if (targetDate && apptData.time && apptData.doctor && !this.isDoctorAvailableAt(apptData.doctor, targetDate, apptData.time, apptData.isoDate)) {
        const unavailErr = new Error('The selected specialist is not available on this day or time.');
        unavailErr.code = 'DOCTOR_UNAVAILABLE';
        throw unavailErr;
      }

      // Prevent double booking of the same doctor + date + time slot
      if (targetDate && apptData.time && this.isSlotBooked(targetDate, apptData.time, apptData.doctor, apptData.isoDate)) {
        const conflictErr = new Error('This date and time slot has already been booked by another patient.');
        conflictErr.code = 'SLOT_ALREADY_BOOKED';
        throw conflictErr;
      }

      const isNewAppt = !this.data.appointments.some(a => a.id === apptData.id);
      if (isNewAppt) {
        this.data.appointments.unshift(apptData);

        // Increment booked sessions counter for matching service
        if (apptData.service && Array.isArray(this.data.services)) {
          const targetSrv = String(apptData.service).trim().toLowerCase();
          const srvIdx = this.data.services.findIndex(s => {
            const sn = String(s.name || '').trim().toLowerCase();
            return sn === targetSrv || targetSrv.includes(sn) || sn.includes(targetSrv);
          });
          if (srvIdx >= 0) {
            this.data.services[srvIdx].sessions = (Number(this.data.services[srvIdx].sessions) || 0) + 1;
          }
        }
      }

      const existingPatIndex = this.data.patients.findIndex(
        p => (apptData.phone && p.phone === apptData.phone) || (apptData.email && p.email === apptData.email)
      );
      if (existingPatIndex >= 0) {
        this.data.patients[existingPatIndex].sessions = (this.data.patients[existingPatIndex].sessions || 1) + 1;
        this.data.patients[existingPatIndex].diagnosis = apptData.painArea || this.data.patients[existingPatIndex].diagnosis;
        this.data.patients[existingPatIndex].doctor = apptData.doctor || this.data.patients[existingPatIndex].doctor;
        this.data.patients[existingPatIndex].lastVisit = apptData.datetime;
      } else {
        this.data.patients.unshift({
          id: 'PT-' + String(this.data.patients.length + 1).padStart(3, '0'),
          name: apptData.patient || apptData.name,
          age: 32,
          gender: 'Male',
          phone: apptData.phone,
          email: apptData.email,
          diagnosis: apptData.painArea || 'Musculoskeletal Condition',
          doctor: apptData.doctor,
          sessions: 1,
          status: 'Active',
          registeredAt: new Date().toISOString()
        });
      }

      const isCOD = (apptData.paymentMethod || apptData.payment) === 'Cash on Delivery';
      this.data.payments.unshift({
        id: 'TXN-' + Math.floor(1000 + Math.random() * 9000),
        bookingId: apptData.id,
        patient: apptData.patient || apptData.name,
        service: apptData.service,
        amount: apptData.amount || apptData.price || 'PKR 27,000',
        method: apptData.paymentMethod || apptData.payment,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        status: isCOD ? 'Pending' : 'Paid'
      });

      this.data.notifications.unshift({
        id: Date.now(),
        title: 'New Booking: ' + apptData.id,
        desc: `${apptData.patient || apptData.name} booked ${apptData.service} with ${apptData.doctor} (${apptData.paymentMethod || apptData.payment})`,
        time: 'Just now',
        read: false
      });

      await Promise.all([
        this.saveCollection('appointments'),
        this.saveCollection('patients'),
        this.saveCollection('payments'),
        this.saveCollection('notifications'),
        this.saveCollection('services')
      ]);

      return apptData;
    },

    addMessage: async function(msgData) {
      if (!msgData.id) {
        msgData.id = 'MSG-' + Math.floor(100 + Math.random() * 900);
      }

      try {
        await Promise.race([
          this.syncFromCloud(),
          new Promise(resolve => setTimeout(resolve, 2500))
        ]);
      } catch (e) {}

      msgData.time = msgData.time || 'Just now';
      msgData.status = msgData.status || 'Unread';
      msgData.read = false;
      this.data.messages.unshift(msgData);

      this.data.notifications.unshift({
        id: Date.now(),
        title: 'New Message from ' + (msgData.name || msgData.from || 'Patient'),
        desc: (msgData.message || msgData.msg || '').slice(0, 75),
        time: 'Just now',
        read: false
      });

      await Promise.all([
        this.saveCollection('messages'),
        this.saveCollection('notifications')
      ]);

      return msgData;
    },

    getDoctors: function() {
      return this.data.doctors && this.data.doctors.length > 0 ? this.data.doctors : DEFAULT_DOCTORS;
    },

    getServices: function() {
      return this.data.services && this.data.services.length > 0 ? this.data.services : DEFAULT_SERVICES;
    },

    getAppointments: function() {
      if (Array.isArray(this.data.appointments) && this.data.appointments.length > 0) {
        return this.data.appointments;
      }
      try {
        const local = JSON.parse(localStorage.getItem('em_appointments') || '[]');
        return Array.isArray(local) ? local : [];
      } catch (e) {
        return [];
      }
    },

    findDoctor: function(doctorNameOrId) {
      if (!doctorNameOrId) return null;
      if (typeof doctorNameOrId === 'object') return doctorNameOrId;
      const target = String(doctorNameOrId).trim().toLowerCase();
      const targetBase = normalizeDoctorBase(doctorNameOrId);
      return this.getDoctors().find(d =>
        (d.id && String(d.id).toLowerCase() === target) ||
        String(d.name || '').trim().toLowerCase() === target ||
        normalizeDoctorBase(d.name || d.fullName) === targetBase
      ) || null;
    },

    getDoctorSchedule: function(doctorNameOrObj) {
      const doc = this.findDoctor(doctorNameOrObj);
      return normalizeDoctorSchedule(doc);
    },

    isDoctorWorkingOnDay: function(doctorNameOrObj, dateStr, isoDate) {
      const doc = this.findDoctor(doctorNameOrObj);
      const dayKey = getDayKeyFromDate(dateStr, isoDate);
      const nameStr = typeof doctorNameOrObj === 'string' ? doctorNameOrObj : (doc?.name || '');

      if (normalizeDoctorBase(nameStr).includes('first available')) {
        const docs = this.getDoctors();
        const anyWorking = docs.some(d => {
          const st = String(d.status || 'On Duty').toLowerCase();
          if (st === 'leave' || st === 'on leave') return false;
          if (!dayKey) return true;
          const sched = normalizeDoctorSchedule(d);
          return sched[dayKey] && sched[dayKey].active;
        });
        return anyWorking
          ? { available: true, reason: 'Available', start: '8:30 AM', end: '7:00 PM', dayKey }
          : { available: false, reason: 'Closed', dayKey };
      }

      if (doc) {
        const st = String(doc.status || 'On Duty').toLowerCase();
        if (st === 'leave' || st === 'on leave') {
          return { available: false, reason: 'On Leave', dayKey };
        }
      }

      if (!dayKey) {
        return { available: true, reason: 'Available', start: '8:30 AM', end: '7:00 PM', dayKey: '' };
      }

      const sched = normalizeDoctorSchedule(doc);
      const dayCfg = sched[dayKey];
      if (!dayCfg || !dayCfg.active) {
        return { available: false, reason: dayKey === 'Sun' ? 'Closed' : 'Off Day', dayKey };
      }
      return { available: true, reason: 'Available', start: dayCfg.start, end: dayCfg.end, dayKey };
    },

    isDoctorAvailableAt: function(doctorNameOrObj, dateStr, timeStr, isoDate) {
      const dayStatus = this.isDoctorWorkingOnDay(doctorNameOrObj, dateStr, isoDate);
      if (!dayStatus.available) return false;
      const nameStr = typeof doctorNameOrObj === 'string' ? doctorNameOrObj : (doctorNameOrObj?.name || '');

      if (normalizeDoctorBase(nameStr).includes('first available')) {
        const dayKey = dayStatus.dayKey;
        return this.getDoctors().some(d => {
          const st = String(d.status || 'On Duty').toLowerCase();
          if (st === 'leave' || st === 'on leave') return false;
          const sched = normalizeDoctorSchedule(d);
          const cfg = dayKey ? sched[dayKey] : { active: true, start: '8:30 AM', end: '7:00 PM' };
          if (!cfg || !cfg.active) return false;
          const tMin = parseTimeToMinutes(timeStr);
          const sMin = parseTimeToMinutes(cfg.start);
          const eMin = parseTimeToMinutes(cfg.end);
          return tMin >= 0 && sMin >= 0 && eMin >= 0 ? (tMin >= sMin && tMin <= eMin) : true;
        });
      }

      const tMin = parseTimeToMinutes(timeStr);
      const sMin = parseTimeToMinutes(dayStatus.start);
      const eMin = parseTimeToMinutes(dayStatus.end);
      if (tMin >= 0 && sMin >= 0 && eMin >= 0) {
        return tMin >= sMin && tMin <= eMin;
      }
      return true;
    },

    CLINIC_TIME_SLOTS: CLINIC_TIME_SLOTS,
    DAY_KEYS: DAY_KEYS,
    createDefaultWeeklySchedule: createDefaultWeeklySchedule,

    isSlotBooked: function(dateStr, timeStr, doctorName, isoDate) {
      const targetTime = normalizeTimeSlot(timeStr);
      const targetDate = extractDateInfo(dateStr, isoDate);
      if (!targetTime || (!targetDate.isoDate && !targetDate.monthDay)) return false;

      const appts = this.getAppointments();
      const targetDocBase = normalizeDoctorBase(doctorName);
      const isFirstAvail = targetDocBase.includes('first available');

      const matchingTimeAppts = appts.filter(appt => {
        if (!appt) return false;
        if (String(appt.status || '').toLowerCase() === 'cancelled') return false;
        const apptTime = extractApptTime(appt);
        if (apptTime !== targetTime) return false;
        const apptDate = extractDateInfo(appt.appointmentDate || appt.date || appt.datetime, appt.isoDate);
        return datesMatch(targetDate, apptDate);
      });

      if (matchingTimeAppts.length === 0) return false;
      if (!targetDocBase) return true;

      if (isFirstAvail) {
        const availableDocs = this.getDoctors().filter(d => this.isDoctorAvailableAt(d, dateStr, timeStr, isoDate));
        if (availableDocs.length === 0) return true;
        const bookedDocBases = new Set(matchingTimeAppts.map(a => normalizeDoctorBase(a.doctor)));
        return availableDocs.every(d => bookedDocBases.has(normalizeDoctorBase(d.name || d.fullName)));
      }

      return matchingTimeAppts.some(a => normalizeDoctorBase(a.doctor) === targetDocBase);
    },

    getBookedSlotsForDate: function(dateStr, doctorName, isoDate) {
      const booked = new Set();
      const targetDate = extractDateInfo(dateStr, isoDate);
      if (!targetDate.isoDate && !targetDate.monthDay) return booked;

      const appts = this.getAppointments();
      appts.forEach(appt => {
        if (!appt) return;
        if (String(appt.status || '').toLowerCase() === 'cancelled') return;
        const apptDate = extractDateInfo(appt.appointmentDate || appt.date || appt.datetime, appt.isoDate);
        if (!datesMatch(targetDate, apptDate)) return;
        const t = extractApptTime(appt);
        if (t && this.isSlotBooked(dateStr, t, doctorName, isoDate)) {
          booked.add(t);
        }
      });

      return booked;
    },

    normalizeTimeSlot: normalizeTimeSlot,
    extractDateInfo: extractDateInfo,

    updateDoctor: async function(index, docData) {
      if (this.data.doctors[index]) {
        this.data.doctors[index] = Object.assign({}, this.data.doctors[index], docData);
        await this.saveCollection('doctors');
        return this.data.doctors[index];
      }
      return null;
    },

    addDoctor: async function(docData) {
      this.data.doctors.push(docData);
      await this.saveCollection('doctors');
      return docData;
    },

    getAdminSettings: function() {
      return this.data.settings;
    },

    updateAdminPassword: async function(newPassword) {
      this.data.settings.adminPassword = newPassword;
      await this.saveCollection('settings');
      return true;
    }
  };

  window.ErgoDB = DB;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => DB.init());
  } else {
    DB.init();
  }

})(window);
