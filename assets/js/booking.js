/**
 * Ergo Move - Interactive Booking Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('booking-wizard')) return;
  initBookingWizard();
});

function initBookingWizard() {
  const state = {
    step: 1,
    service: {
      id: 'initial-assessment',
      name: 'Comprehensive Biomechanical Assessment',
      price: 'PKR 27,000',
      duration: '60 Min',
      desc: 'Full orthopedic joint tests, motion capture, root-cause diagnosis, and personalized recovery roadmap.'
    },
    doctor: {
      id: 'dr-elena',
      name: 'Dr. Elena Vance, DPT, OCS',
      title: 'Head of Orthopedic & Spinal Rehabilitation',
      fee: ''
    },
    userSelectedService: false,
    userSelectedDoctor: false,
    date: null,
    isoDate: null,
    time: null,
    patient: {
      name: '',
      email: '',
      phone: '',
      painArea: 'Lower Back / Spine',
      painLevel: 5,
      insurance: 'Self-Pay / Private',
      notes: ''
    },
    payment: {
      method: 'EasyPaisa',
      txnId: '',
      proofName: ''
    },
    bookingId: null
  };

  // Check URL parameters for pre-selected service or doctor
  const urlParams = new URLSearchParams(window.location.search);
  const paramService = urlParams.get('service');
  const paramDoctor = urlParams.get('doctor');

  // DOM Elements
  const stepElements = [
    document.getElementById('step-1'),
    document.getElementById('step-2'),
    document.getElementById('step-3'),
    document.getElementById('step-4'),
    document.getElementById('step-5'),
    document.getElementById('step-6')
  ];

  const stepIndicators = document.querySelectorAll('.wizard-step-indicator');
  const painSlider = document.getElementById('pain-range-slider');
  const painValueDisplay = document.getElementById('pain-value-display');
  const painSeverityText = document.getElementById('pain-severity-text');

  // Pain Slider Interaction
  if (painSlider && painValueDisplay) {
    const updatePainDisplay = (val) => {
      state.patient.painLevel = val;
      painValueDisplay.textContent = `${val}/10`;
      
      let severity = 'Mild Discomfort (Occasional stiffness)';
      let colorClass = 'text-emerald-600';
      if (val >= 4 && val <= 6) {
        severity = 'Moderate Pain (Limits daily activities/work)';
        colorClass = 'text-amber-600';
      } else if (val >= 7 && val <= 8) {
        severity = 'Severe Pain (Sharp, radiating or constant)';
        colorClass = 'text-orange-600';
      } else if (val >= 9) {
        severity = 'Acute / Severe Agony (Requires urgent priority triage)';
        colorClass = 'text-red-600';
      }
      if (painSeverityText) {
        painSeverityText.textContent = severity;
        painSeverityText.className = `text-xs font-semibold mt-1 ${colorClass}`;
      }
    };

    painSlider.addEventListener('input', (e) => updatePainDisplay(e.target.value));
    updatePainDisplay(painSlider.value || 5);
  }

  // =============================================
  // INTERACTIVE BODY PAIN MAP
  // =============================================
  const bodyMapInput     = document.getElementById('body-map-areas');
  const bodyMapTags      = document.getElementById('body-map-tags');
  const bodyMapPlaceholder = document.getElementById('body-map-placeholder');
  const selectedAreas    = new Set();

  function updateBodyMapInput() {
    if (bodyMapInput) {
      bodyMapInput.value = selectedAreas.size > 0 ? [...selectedAreas].join(', ') : 'None';
    }
    // Sync Pain Region dropdown if one area is selected
    const painAreaSelect = document.getElementById('pat-pain-area');
    if (painAreaSelect && selectedAreas.size > 0) {
      const first = [...selectedAreas][0];
      // Map body-map labels to dropdown values
      const map = {
        'Lower Back / Lumbar': 'Lower Back / Lumbar Spine',
        'Upper Back': 'Lower Back / Lumbar Spine',
        'Neck': 'Neck & Cervical Spine',
        'Shoulder': 'Shoulder / Rotator Cuff',
        'Trapezius': 'Shoulder / Rotator Cuff',
        'Knee': 'Knee / ACL / Meniscus',
        'Foot': 'Ankle & Plantar Fascia',
        'Ankle': 'Ankle & Plantar Fascia',
        'Heel': 'Ankle & Plantar Fascia',
        'Hamstring': 'Sciatica / Gluteal Nerve',
        'Glutes': 'Sciatica / Gluteal Nerve',
        'Calf': 'Ankle & Plantar Fascia',
        'Shin': 'Ankle & Plantar Fascia'
      };
      for (const [key, val] of Object.entries(map)) {
        if (first.includes(key)) {
          for (const opt of painAreaSelect.options) {
            if (opt.value === val) { painAreaSelect.value = val; break; }
          }
          break;
        }
      }
    }
  }

  function renderBodyTags() {
    if (!bodyMapTags) return;
    bodyMapTags.innerHTML = '';
    if (selectedAreas.size === 0) {
      const ph = document.createElement('span');
      ph.className = 'text-[10px] text-slate-400 italic';
      ph.id = 'body-map-placeholder';
      ph.textContent = 'No area selected — tap on the body diagram above';
      bodyMapTags.appendChild(ph);
      return;
    }
    selectedAreas.forEach(area => {
      const tag = document.createElement('span');
      tag.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[10px] font-bold border border-red-200';
      tag.innerHTML = `<svg class="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10"/></svg>${area}<button type="button" class="ml-1 text-red-400 hover:text-red-700 font-bold text-xs leading-none" data-remove="${area}">×</button>`;
      tag.querySelector('[data-remove]').addEventListener('click', () => {
        selectedAreas.delete(area);
        // Unmark SVG shape
        document.querySelectorAll(`.body-spot[data-label="${area}"]`).forEach(el => {
          el.classList.remove('pain-active');
          el.setAttribute('fill', 'transparent');
          el.removeAttribute('filter');
          // Restore sibling body shape
          const parent = el.closest('svg');
          const shapes = parent ? parent.querySelectorAll(':not(.body-spot)') : [];
          // Already handled via CSS
        });
        renderBodyTags();
        updateBodyMapInput();
      });
      bodyMapTags.appendChild(tag);
    });
  }

  document.querySelectorAll('.body-spot').forEach(spot => {
    spot.style.cursor = 'pointer';
    spot.addEventListener('click', (e) => {
      e.stopPropagation();
      const label = spot.dataset.label;
      if (!label) return;

      // Find the matching body shape (the non-hotspot sibling with same shape/position)
      // We mark the hotspot itself with a semi-transparent red fill + glow
      if (selectedAreas.has(label)) {
        // Toggle OFF
        selectedAreas.delete(label);
        spot.setAttribute('fill', 'transparent');
        spot.removeAttribute('filter');
        spot.style.filter = '';
      } else {
        // Toggle ON
        selectedAreas.add(label);
        spot.setAttribute('fill', 'rgba(239,68,68,0.35)');
        spot.style.filter = 'drop-shadow(0 0 5px rgba(239,68,68,0.7))';
      }

      renderBodyTags();
      updateBodyMapInput();
    });

    // Hover effect
    spot.addEventListener('mouseenter', () => {
      if (!selectedAreas.has(spot.dataset.label)) {
        spot.setAttribute('fill', 'rgba(239,68,68,0.12)');
      }
      // Show tooltip
      let tip = document.getElementById('body-map-tip');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'body-map-tip';
        tip.className = 'fixed z-50 px-2 py-1 bg-slate-900 text-white text-[10px] rounded-lg pointer-events-none shadow-lg';
        document.body.appendChild(tip);
      }
      tip.textContent = spot.dataset.label;
      tip.style.display = 'block';
    });
    spot.addEventListener('mousemove', (e) => {
      const tip = document.getElementById('body-map-tip');
      if (tip) { tip.style.left = (e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 8) + 'px'; }
    });
    spot.addEventListener('mouseleave', () => {
      if (!selectedAreas.has(spot.dataset.label)) {
        spot.setAttribute('fill', 'transparent');
      }
      const tip = document.getElementById('body-map-tip');
      if (tip) tip.style.display = 'none';
    });
  });
  // =============================================

  // Dynamic Services Rendering & Binding (Connected to Dashboard / Cloud DB)
  const SERVICE_META_LOOKUP = [
    {
      id: 'initial-assessment',
      keywords: ['assessment', 'biomechanical', 'initial', 'diagnosis'],
      badge: 'Recommended for New Patients',
      badgeClass: 'bg-teal-100 text-teal-800',
      desc: 'Full orthopedic joint tests, motion capture, root-cause diagnosis, and personalized recovery roadmap.'
    },
    {
      id: 'postop',
      keywords: ['post-surgical', 'post-op', 'postop', 'surgical'],
      badge: 'Post-Surgery',
      badgeClass: 'bg-rose-100 text-rose-800',
      desc: 'Safe structured phase-based recovery following total knee/hip arthroplasty, labral repairs, and fusions.'
    },
    {
      id: 'orthopedic',
      keywords: ['orthopedic', 'manual therapy', 'joint'],
      badge: 'Orthopedic Clinic',
      badgeClass: 'bg-cyan-100 text-cyan-800',
      desc: 'Evidence-based joint mobilization, soft tissue release, and functional strength restoration.'
    },
    {
      id: 'spine',
      keywords: ['spinal', 'lumbar', 'sciatica', 'decompression', 'cervical'],
      badge: 'Spine Clinic',
      badgeClass: 'bg-violet-100 text-violet-800',
      desc: 'For herniated lumbar discs, acute sciatica nerve pain, spinal stenosis, and postural facet irritation.'
    },
    {
      id: 'sports',
      keywords: ['sports', 'conditioning', 'athletic', 'acl', 'shoulder', 'knee'],
      badge: 'Athletes',
      badgeClass: 'bg-orange-100 text-orange-800',
      desc: 'ACL rehabilitation, rotator cuff tendinitis, hamstring tears, ankle sprains, and sport-specific plyometrics.'
    },
    {
      id: 'needling',
      keywords: ['needling', 'myofascial', 'ims'],
      badge: 'Trigger Point Therapy',
      badgeClass: 'bg-emerald-100 text-emerald-800',
      desc: 'Targeted intramuscular dry needling and myofascial release for stubborn knots and muscle tension.'
    },
    {
      id: 'ultrasound',
      keywords: ['ultrasound', 'electrotherapy', 'shockwave', 'laser', 'modality', 'modalities'],
      badge: 'High-Tech Modality',
      badgeClass: 'bg-sky-100 text-sky-800',
      desc: 'Therapeutic ultrasound, TENS, and electrotherapy modalities to accelerate tissue healing and reduce pain.'
    },
    {
      id: 'pediatric',
      keywords: ['pediatric', 'posture', 'neuro'],
      badge: 'Pediatric & Posture',
      badgeClass: 'bg-purple-100 text-purple-800',
      desc: 'Gentle developmental mobility, posture correction, and ergonomic alignment tailored to every age.'
    }
  ];

  function escapeAttr(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function slugifyService(name) {
    return String(name || 'service')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'service';
  }

  function enrichServiceItem(srv, idx) {
    const nameLower = String(srv.name || '').toLowerCase();
    const meta = SERVICE_META_LOOKUP.find(m =>
      (srv.id && srv.id === m.id) ||
      m.keywords.some(kw => nameLower.includes(kw))
    );
    const id = srv.id || (meta ? meta.id : slugifyService(srv.name) + '-' + idx);
    return {
      id: id,
      name: srv.name || 'Physiotherapy Session',
      price: srv.price || 'PKR 27,000',
      duration: srv.duration || '45 Min',
      badge: srv.badge || (meta ? meta.badge : 'Clinical Service'),
      badgeClass: srv.badgeClass || (meta ? meta.badgeClass : 'bg-slate-100 text-slate-700'),
      desc: srv.desc || (meta ? meta.desc : 'Personalized evidence-based physiotherapy session tailored to your recovery goals.')
    };
  }

  function serviceMatchesParam(enrichedSrv, param) {
    if (!param) return false;
    const p = param.toLowerCase().trim();
    if (enrichedSrv.id.toLowerCase() === p) return true;
    const nameLower = enrichedSrv.name.toLowerCase();
    if (nameLower.includes(p)) return true;
    const aliasMap = {
      'shockwave': ['ultrasound', 'electrotherapy', 'shockwave'],
      'laser': ['ultrasound', 'electrotherapy', 'laser'],
      'cervical': ['spinal', 'lumbar', 'neck'],
      'shoulder': ['orthopedic', 'sports', 'manual'],
      'knee': ['sports', 'orthopedic'],
      'ankle': ['sports', 'ultrasound'],
      'hip': ['orthopedic', 'post-surgical'],
      'neuro': ['pediatric', 'posture', 'neuro'],
      'followup': ['orthopedic', 'manual therapy']
    };
    const aliases = aliasMap[p] || [];
    return aliases.some(a => nameLower.includes(a));
  }

  function renderServiceCards() {
    const grid = document.getElementById('bookingServicesGrid');
    if (!grid) return;

    let srvList = [];
    try {
      if (window.ErgoDB && typeof window.ErgoDB.getServices === 'function') {
        srvList = window.ErgoDB.getServices();
      } else {
        srvList = JSON.parse(localStorage.getItem('em_services') || '[]');
      }
    } catch (e) {}

    if (!Array.isArray(srvList) || srvList.length === 0) {
      srvList = [
        { id: 'initial-assessment', name: 'Comprehensive Biomechanical Assessment', price: 'PKR 27,000', duration: '60 Min' },
        { id: 'orthopedic', name: 'Orthopedic Rehabilitation & Manual Therapy', price: 'PKR 27,000', duration: '50 Min' },
        { id: 'spine', name: 'Spinal Decompression & Lumbar Therapy', price: 'PKR 22,000', duration: '45 Min' },
        { id: 'sports', name: 'Sports Injury Recovery & Conditioning', price: 'PKR 18,000', duration: '40 Min' },
        { id: 'postop', name: 'Post-Surgical Orthopedic Care', price: 'PKR 32,000', duration: '55 Min' },
        { id: 'needling', name: 'Dry Needling & Myofascial Release', price: 'PKR 15,000', duration: '30 Min' },
        { id: 'ultrasound', name: 'Ultrasound & Electrotherapy Modalities', price: 'PKR 12,000', duration: '25 Min' },
        { id: 'pediatric', name: 'Pediatric & Posture Physio', price: 'PKR 20,000', duration: '40 Min' }
      ];
    }

    const enrichedList = srvList.map((s, idx) => enrichServiceItem(s, idx));

    let selectedIdx = -1;
    if (state.userSelectedService && state.service && state.service.name) {
      selectedIdx = enrichedList.findIndex(s => s.id === state.service.id || s.name === state.service.name);
    }
    if (selectedIdx < 0 && paramService) {
      selectedIdx = enrichedList.findIndex(s => serviceMatchesParam(s, paramService));
    }
    if (selectedIdx < 0) selectedIdx = 0;

    const chosen = enrichedList[selectedIdx];
    if (chosen) {
      state.service = {
        id: chosen.id,
        name: chosen.name,
        price: chosen.price,
        duration: chosen.duration,
        desc: chosen.desc
      };
      updateSummarySidebar(state);
      const payAmount = document.getElementById('pay-amount-display');
      if (payAmount) payAmount.textContent = chosen.price;
    }

    grid.innerHTML = enrichedList.map((srv, idx) => {
      const isSelected = idx === selectedIdx;
      return `
        <div class="service-select-card p-5 rounded-2xl border ${isSelected ? 'border-2 border-teal-600 bg-teal-50/40 ring-2 ring-teal-500/20' : 'border-slate-200 bg-white hover:border-teal-500'} cursor-pointer transition flex flex-col justify-between"
             data-service-id="${escapeAttr(srv.id)}"
             data-service-name="${escapeAttr(srv.name)}"
             data-service-price="${escapeAttr(srv.price)}"
             data-service-duration="${escapeAttr(srv.duration)}"
             data-service-desc="${escapeAttr(srv.desc)}">
          <div>
            <div class="flex items-start justify-between gap-2">
              <span class="px-2 py-0.5 rounded ${srv.badgeClass} text-[10px] font-bold uppercase">${escapeAttr(srv.badge)}</span>
              <span class="radio-dot ${isSelected ? '' : 'hidden'} w-4 h-4 rounded-full bg-teal-600 flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0">✓</span>
            </div>
            <h3 class="text-base font-bold text-slate-900 font-heading mt-2">${escapeAttr(srv.name)}</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">${escapeAttr(srv.desc)}</p>
          </div>
          <div class="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
            <span class="font-bold text-slate-700">${escapeAttr(srv.duration)}</span>
            <span class="font-extrabold text-teal-700">${escapeAttr(srv.price)}</span>
          </div>
        </div>
      `;
    }).join('');

    bindServiceCardListeners();
  }

  function bindServiceCardListeners() {
    const serviceCards = document.querySelectorAll('.service-select-card');
    serviceCards.forEach(card => {
      card.addEventListener('click', () => {
        serviceCards.forEach(c => {
          c.classList.remove('border-2', 'border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
          c.classList.add('border-slate-200', 'bg-white');
          c.querySelector('.radio-dot')?.classList.add('hidden');
        });
        card.classList.add('border-2', 'border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
        card.classList.remove('border-slate-200', 'bg-white');
        card.querySelector('.radio-dot')?.classList.remove('hidden');

        state.userSelectedService = true;
        state.service = {
          id: card.dataset.serviceId,
          name: card.dataset.serviceName,
          price: card.dataset.servicePrice,
          duration: card.dataset.serviceDuration,
          desc: card.dataset.serviceDesc
        };
        const payAmount = document.getElementById('pay-amount-display');
        if (payAmount) payAmount.textContent = state.service.price;
        updateSummarySidebar(state);
      });
    });
  }

  renderServiceCards();

  // Doctor Selection Cards Rendering & Binding
  function renderDoctorCards() {
    const grid = document.getElementById('bookingDoctorsGrid');
    if (!grid) return;

    let docList = [];
    try {
      if (window.ErgoDB && window.ErgoDB.getDoctors) {
        docList = window.ErgoDB.getDoctors();
      } else {
        docList = JSON.parse(localStorage.getItem('em_doctors') || '[]');
      }
    } catch(e) {}

    if (!docList || docList.length === 0) {
      docList = [
        { id: 'dr-elena', name: 'Dr. Elena Vance, DPT, OCS', title: 'Head of Orthopedic & Spinal Rehab', specialty: 'Spine & Orthopedics', initials: 'EV', color: '#0d9488', location: 'Central Clinic', desc: '15+ Yrs • Disc Herniations, Cervical Spine, Sciatica' },
        { id: 'marcus', name: 'Dr. Marcus Cole, DPT, SCS', title: 'Sports Medicine Lead', specialty: 'Sports & Athletics', initials: 'MC', color: '#0891b2', location: 'Sports Wing', desc: '12+ Yrs • ACL Reconstruction, Tendons, Runners' },
        { id: 'dr-priya', name: 'Dr. Priya Sharma, DPT, NCS', title: 'Neurologic Specialist', specialty: 'Neuro & Vertigo', initials: 'PS', color: '#7c3aed', location: 'Central Clinic', desc: '10+ Yrs • BPPV Vertigo, Stroke Recovery, Pelvic Health' },
        { id: 'first-available', name: 'First Available Senior Clinician', title: 'Fastest Triage Scheduling', specialty: 'Fastest Booking', initials: '⚡', color: '#1e293b', location: 'Both Branches', desc: 'Get seen at earliest date across all clinical teams.' }
      ];
    }

    let selectedIdx = -1;
    if (state.userSelectedDoctor && state.doctor && state.doctor.name) {
      selectedIdx = docList.findIndex(d => (d.id && d.id === state.doctor.id) || d.name === state.doctor.name);
    }
    if (selectedIdx < 0 && paramDoctor) {
      selectedIdx = docList.findIndex(d => d.id === paramDoctor || d.name.toLowerCase().includes(paramDoctor.toLowerCase()));
    }
    if (selectedIdx < 0) selectedIdx = 0;

    const chosenDoc = docList[selectedIdx];
    if (chosenDoc) {
      state.doctor = {
        id: chosenDoc.id || ('doc-' + selectedIdx),
        name: chosenDoc.name,
        title: chosenDoc.title || chosenDoc.specialty || 'Physical Therapist',
        fee: 'Included in Service'
      };
      updateSummarySidebar(state);
    }

    grid.innerHTML = docList.map((doc, idx) => {
      const isSelected = idx === selectedIdx;
      const isOnLeave = ['leave', 'on leave'].includes(String(doc.status || 'On Duty').toLowerCase());
      const sched = (window.ErgoDB && window.ErgoDB.getDoctorSchedule) ? window.ErgoDB.getDoctorSchedule(doc) : (doc.schedule || null);
      const offDays = sched ? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].filter(d => sched[d] && sched[d].active === false) : ['Sun'];
      const schedNote = isOnLeave
        ? '<span class="text-rose-600 font-bold">Currently On Leave</span>'
        : (offDays.length > 0 ? `Off: <span class="text-rose-600 font-bold">${offDays.join(', ')}</span>` : '<span class="text-emerald-700 font-bold">Open All Week</span>');

      return `
        <div class="doctor-select-card p-5 rounded-2xl border ${isSelected ? 'border-2 border-teal-600 bg-teal-50/40 ring-2 ring-teal-500/20' : 'border-slate-200 bg-white hover:border-teal-500'} ${isOnLeave ? 'opacity-75' : ''} cursor-pointer transition flex items-start gap-4"
             data-doctor-id="${escapeAttr(doc.id || ('doc-' + idx))}"
             data-doctor-name="${escapeAttr(doc.name)}"
             data-doctor-title="${escapeAttr(doc.title || doc.specialty || 'Physical Therapist')}"
             data-doctor-fee="Included in Service">
          <div class="w-14 h-14 rounded-2xl text-white flex items-center justify-center font-bold text-lg flex-shrink-0 shadow-md" style="background:${doc.color || '#0d9488'}">
            ${escapeAttr(doc.initials || doc.name.slice(0, 2).toUpperCase())}
          </div>
          <div class="flex-1">
            <div class="flex items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-[10px] font-bold">${escapeAttr(doc.specialty || 'Physiotherapy')}</span>
                ${isOnLeave ? '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">On Leave</span>' : ''}
              </div>
              <span class="radio-dot ${isSelected ? '' : 'hidden'} w-4 h-4 rounded-full bg-teal-600 text-white text-[9px] font-bold flex items-center justify-center flex-shrink-0">✓</span>
            </div>
            <h4 class="text-base font-bold text-slate-900 font-heading mt-1">${escapeAttr(doc.name)}</h4>
            <p class="text-xs text-slate-500">${escapeAttr(doc.desc || (doc.title || ''))}</p>
            <p class="text-[11px] text-teal-700 font-semibold mt-2 flex flex-wrap items-center justify-between gap-2">
              <span>Available: ${escapeAttr(doc.location || 'Central Clinic')}</span>
              <span class="text-slate-500 font-medium">${schedNote}</span>
            </p>
          </div>
        </div>
      `;
    }).join('');

    bindDoctorCardListeners();
  }

  function bindDoctorCardListeners() {
    const doctorCards = document.querySelectorAll('.doctor-select-card');
    doctorCards.forEach(card => {
      card.addEventListener('click', () => {
        doctorCards.forEach(c => {
          c.classList.remove('border-2', 'border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
          c.classList.add('border-slate-200', 'bg-white');
          c.querySelector('.radio-dot')?.classList.add('hidden');
        });
        card.classList.add('border-2', 'border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
        card.classList.remove('border-slate-200', 'bg-white');
        card.querySelector('.radio-dot')?.classList.remove('hidden');

        state.userSelectedDoctor = true;
        state.doctor = {
          id: card.dataset.doctorId,
          name: card.dataset.doctorName,
          title: card.dataset.doctorTitle,
          fee: card.dataset.doctorFee
        };
        updateSummarySidebar(state);
        populateCalendarDates(state);
        activateTimeSlots(state);
      });
    });
  }

  renderDoctorCards();
  populateCalendarDates(state);

  // Listen for real-time DB changes to update services, doctors, and slot availability without reload
  if (window.ErgoDB && window.ErgoDB.subscribe) {
    window.ErgoDB.subscribe((collection) => {
      if (collection === 'services' || collection === 'all') {
        renderServiceCards();
      }
      if (collection === 'doctors' || collection === 'all') {
        renderDoctorCards();
        populateCalendarDates(state);
        activateTimeSlots(state);
      }
      if ((collection === 'appointments' || collection === 'all') && state.date) {
        activateTimeSlots(state);
      }
    });
  }

  // Next / Prev Buttons
  document.querySelectorAll('[data-wizard-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      const direction = btn.dataset.wizardNav;
      if (direction === 'next') {
        if (validateStep(state.step, state)) {
          goToStep(state.step + 1);
        }
      } else if (direction === 'prev') {
        goToStep(state.step - 1);
      }
    });
  });

  document.querySelectorAll('.payment-method-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.payment-method-card').forEach(c => {
        c.classList.remove('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20', 'border-orange-400', 'bg-orange-50/40', 'ring-orange-400/20');
        c.classList.add('border-slate-200', 'bg-white');
      });

      const radio = card.querySelector('input[type="radio"]');
      if (radio) {
        radio.checked = true;
        state.payment.method = radio.value;
      }

      const isCOD = state.payment.method === 'Cash on Delivery';

      if (isCOD) {
        // Orange highlight for COD card
        card.classList.add('border-orange-400', 'bg-orange-50/40', 'ring-2', 'ring-orange-400/20');
        card.classList.remove('border-slate-200', 'bg-white');
      } else {
        card.classList.add('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
        card.classList.remove('border-slate-200', 'bg-white');
      }

      // Toggle TID field visibility
      const txnSection = document.getElementById('txn-id-section');
      const txnInput   = document.getElementById('pay-txn-id');
      const codNotice  = document.getElementById('cod-notice');
      const codAmount  = document.getElementById('cod-amount-display');

      if (isCOD) {
        // Hide TID — not needed for cash
        if (txnSection) txnSection.classList.add('hidden');
        if (txnInput)   { txnInput.required = false; txnInput.value = 'CASH-ON-DELIVERY'; }
        if (codNotice)  codNotice.classList.remove('hidden');
        if (codAmount)  {
          const amtDisplay = document.getElementById('pay-amount-display');
          codAmount.textContent = amtDisplay ? amtDisplay.textContent : 'the session fee';
        }
      } else {
        // Show TID — required for EasyPaisa / Bank
        if (txnSection) txnSection.classList.remove('hidden');
        if (txnInput)   { txnInput.required = true; if (txnInput.value === 'CASH-ON-DELIVERY') txnInput.value = ''; }
        if (codNotice)  codNotice.classList.add('hidden');
      }
    });
  });

  document.querySelectorAll('.copy-pay-detail').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const value = btn.dataset.copy || '';
      navigator.clipboard.writeText(value).then(() => {
        window.showToast('Copied', 'Payment detail copied. Send the exact fee, then enter your TID.', 'success');
      }).catch(() => {
        window.showToast('Copy failed', value, 'warning');
      });
    });
  });

  // Step 4: save patient details, then require payment
  const patientForm = document.getElementById('patient-details-form');
  if (patientForm) {
    patientForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const firstName = document.getElementById('pat-fname')?.value.trim();
      const lastName = document.getElementById('pat-lname')?.value.trim();
      const email = document.getElementById('pat-email')?.value.trim();
      const phone = document.getElementById('pat-phone')?.value.trim();
      const painArea = document.getElementById('pat-pain-area')?.value;
      const insurance = document.getElementById('pat-insurance')?.value;
      const notes = document.getElementById('pat-notes')?.value.trim();

      if (!firstName || !phone || !email) {
        window.showToast('Missing Fields', 'Please provide your full name, phone number, and email address.', 'warning');
        return;
      }

      state.patient.name = `${firstName} ${lastName}`.trim();
      state.patient.email = email;
      state.patient.phone = phone;
      state.patient.painArea = painArea || 'General Musculoskeletal';
      state.patient.insurance = insurance || 'Self-Pay';
      state.patient.notes = notes || 'None specified';

      const payAmount = document.getElementById('pay-amount-display');
      if (payAmount) payAmount.textContent = state.service.price;

      goToStep(5);
      const isCOD = state.payment.method === 'Cash on Delivery';
      window.showToast(
        isCOD ? 'Almost done!' : 'Payment required',
        isCOD ? 'Choose Cash on Delivery and confirm your booking.' : 'Send the session fee via EasyPaisa or bank transfer to continue.',
        'warning'
      );
    });
  }

  const paymentForm = document.getElementById('payment-details-form');
  if (paymentForm) {
    paymentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await completePaidBooking(state, goToStep, populateConfirmationScreen);
    });
  }

  function goToStep(newStep) {
    if (newStep < 1 || newStep > 6) return;
    if (newStep === 6 && !state.payment.txnId && state.payment.method !== 'Cash on Delivery') {
      window.showToast('Payment required', 'Complete EasyPaisa or bank transfer before your booking can be confirmed.', 'warning');
      newStep = 5;
    }
    state.step = newStep;

    stepElements.forEach((el, idx) => {
      if (el) {
        if (idx + 1 === newStep) {
          el.classList.remove('hidden');
        } else {
          el.classList.add('hidden');
        }
      }
    });

    // Update Progress bar & step circles
    stepIndicators.forEach((ind, idx) => {
      const circle = ind.querySelector('.step-circle');
      const label = ind.querySelector('.step-label');
      if (idx + 1 < newStep) {
        // Completed
        circle.className = 'step-circle w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-teal-600 text-white';
        circle.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>`;
        if (label) label.className = 'step-label text-xs font-semibold text-teal-800';
      } else if (idx + 1 === newStep) {
        // Current
        circle.className = 'step-circle w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-teal-600 text-white ring-4 ring-teal-100';
        circle.textContent = idx + 1;
        if (label) label.className = 'step-label text-xs font-bold text-teal-700';
      } else {
        // Pending
        circle.className = 'step-circle w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-slate-100 text-slate-500 border border-slate-200';
        circle.textContent = idx + 1;
        if (label) label.className = 'step-label text-xs font-medium text-slate-400';
      }
    });

    updateSummarySidebar(state);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  function validateStep(step, st) {
    if (step === 1) {
      if (!st.service.id) {
        window.showToast('Please select a service', 'Choose one clinical service or assessment type to proceed.', 'warning');
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!st.doctor.id) {
        window.showToast('Please select a specialist', 'Choose a physiotherapist or select any available clinician.', 'warning');
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!st.date || !st.time) {
        window.showToast('Date & Time Required', 'Please select both an appointment date and an available time slot.', 'warning');
        return false;
      }
      if (window.ErgoDB && typeof window.ErgoDB.isDoctorAvailableAt === 'function' &&
          !window.ErgoDB.isDoctorAvailableAt(st.doctor?.name, st.date, st.time, st.isoDate)) {
        st.time = null;
        const selTimeDisplay = document.getElementById('selected-time-display');
        if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
        activateTimeSlots(st);
        window.showToast('Doctor Unavailable', 'This specialist is not available on this day or time. Please pick another slot or doctor.', 'warning');
        return false;
      }
      if (window.ErgoDB && typeof window.ErgoDB.isSlotBooked === 'function' &&
          window.ErgoDB.isSlotBooked(st.date, st.time, st.doctor?.name, st.isoDate)) {
        st.time = null;
        const selTimeDisplay = document.getElementById('selected-time-display');
        if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
        activateTimeSlots(st);
        window.showToast('Slot Unavailable', 'This time slot is already booked. Please choose another available time.', 'warning');
        return false;
      }
      return true;
    }
    if (step === 5) {
      return isPaymentComplete(st);
    }
    return true;
  }

  function updateSummarySidebar(st) {
    const summaryService = document.getElementById('summary-service-name');
    const summaryDoctor = document.getElementById('summary-doctor-name');
    const summaryDateTime = document.getElementById('summary-datetime');
    const summaryPrice = document.getElementById('summary-price');
    const summaryDuration = document.getElementById('summary-duration');

    if (summaryService) summaryService.textContent = st.service.name || 'Not selected';
    if (summaryDoctor) summaryDoctor.textContent = st.doctor.name || 'Not selected';
    if (summaryPrice) summaryPrice.textContent = '';
    if (summaryDuration) summaryDuration.textContent = st.service.duration || '--';
    if (summaryDateTime) {
      if (st.date && st.time) {
        summaryDateTime.innerHTML = `<span class="text-teal-700 font-semibold">${st.date}</span> at <span class="text-teal-700 font-semibold">${st.time}</span>`;
      } else if (st.date) {
        summaryDateTime.textContent = `${st.date} (Select a time)`;
      } else {
        summaryDateTime.textContent = 'Date & slot not selected';
      }
    }
  }

  function populateConfirmationScreen(st) {
    const refCode = document.getElementById('confirm-ref-code');
    const serviceName = document.getElementById('confirm-service-name');
    const doctorName = document.getElementById('confirm-doctor-name');
    const dateTime = document.getElementById('confirm-datetime');
    const patientName = document.getElementById('confirm-patient-name');
    const patientContact = document.getElementById('confirm-patient-contact');
    const painArea = document.getElementById('confirm-pain-area');
    const confirmAmount = document.getElementById('confirm-amount');
    const confirmPayment = document.getElementById('confirm-payment');

    if (refCode) refCode.textContent = st.bookingId;
    if (serviceName) serviceName.textContent = st.service.name;
    if (doctorName) doctorName.textContent = st.doctor.name;
    if (dateTime) dateTime.textContent = `${st.date} @ ${st.time}`;
    if (patientName) patientName.textContent = st.patient.name;
    if (patientContact) patientContact.textContent = `${st.patient.phone} | ${st.patient.email}`;
    if (painArea) painArea.textContent = `${st.patient.painArea} (Severity ${st.patient.painLevel}/10)`;
    if (confirmPayment) {
      if (st.payment.method === 'Cash on Delivery') {
        confirmPayment.textContent = '💵 Cash on Delivery — Pay at clinic';
        confirmPayment.className = 'font-semibold text-orange-700';
      } else {
        confirmPayment.textContent = `${st.payment.method} • TID ${st.payment.txnId}`;
      }
    }
  }
}

function isPaymentComplete(st) {
  const method = document.querySelector('input[name="payment-method"]:checked')?.value || st.payment?.method;
  const txnId  = document.getElementById('pay-txn-id')?.value.trim() || st.payment?.txnId || '';
  const paid   = document.getElementById('pay-confirm')?.checked;
  const isCOD  = method === 'Cash on Delivery';

  if (!method) {
    window.showToast('Select payment method', 'Choose EasyPaisa, Bank Transfer, or Cash on Delivery.', 'warning');
    return false;
  }
  // TID is only required for online payment methods — not for Cash on Delivery
  if (!isCOD && txnId.length < 6) {
    window.showToast('Transaction ID required', 'Enter your EasyPaisa TID or bank reference after you send the money.', 'warning');
    return false;
  }
  if (!paid) {
    const msg = isCOD
      ? 'Please confirm you will bring cash to the clinic on your appointment day.'
      : 'Tick the box confirming you have already sent the fee. Booking cannot complete without payment.';
    window.showToast('Please confirm', msg, 'warning');
    return false;
  }
  return true;
}

function normalizePatientPhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = digits.slice(4);
  else if (digits.startsWith('92') && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits;
}

function saveCurrentPatientSession(patient, bookingId) {
  try {
    const normPhone = normalizePatientPhone(patient.phone);
    const normEmail = String(patient.email || '').trim().toLowerCase();
    let existing = null;
    try {
      existing = JSON.parse(localStorage.getItem('em_patient_session') || 'null');
    } catch (e) {}

    const samePatient = existing && (
      (normPhone && normalizePatientPhone(existing.phone) === normPhone) ||
      (normEmail && String(existing.email || '').trim().toLowerCase() === normEmail)
    );

    const bookingIds = samePatient && Array.isArray(existing.bookingIds)
      ? Array.from(new Set([bookingId, ...existing.bookingIds]))
      : [bookingId];

    localStorage.setItem('em_patient_session', JSON.stringify({
      name: patient.name || '',
      phone: patient.phone || '',
      email: patient.email || '',
      bookingIds: bookingIds,
      updatedAt: new Date().toISOString()
    }));
  } catch (e) {
    console.warn('Could not save patient session:', e);
  }
}

async function completePaidBooking(state, goToStep, populateConfirmationScreen) {
  const method = document.querySelector('input[name="payment-method"]:checked')?.value;
  const txnId = document.getElementById('pay-txn-id')?.value.trim();
  const paid = document.getElementById('pay-confirm')?.checked;
  const proof = document.getElementById('pay-proof')?.files?.[0];

  state.payment.method = method || '';
  state.payment.txnId = txnId || '';
  state.payment.proofName = proof ? proof.name : '';

  if (!isPaymentComplete(state)) return false;

  const submitBtn = document.getElementById('pay-submit-btn');
  const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-70', 'cursor-wait');
    submitBtn.innerHTML = '<span>Checking slot &amp; confirming...</span>';
  }

  const restoreSubmitBtn = () => {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('opacity-70', 'cursor-wait');
      submitBtn.innerHTML = origBtnHtml;
    }
  };

  // Sync latest cloud appointments to prevent race-condition double booking
  if (window.ErgoDB && typeof window.ErgoDB.syncFromCloud === 'function') {
    try {
      await Promise.race([
        window.ErgoDB.syncFromCloud(),
        new Promise(resolve => setTimeout(resolve, 2500))
      ]);
    } catch (e) {}
  }

  if (window.ErgoDB && typeof window.ErgoDB.isDoctorAvailableAt === 'function' &&
      !window.ErgoDB.isDoctorAvailableAt(state.doctor?.name, state.date, state.time, state.isoDate)) {
    restoreSubmitBtn();
    state.time = null;
    const selTimeDisplay = document.getElementById('selected-time-display');
    if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
    populateCalendarDates(state);
    activateTimeSlots(state);
    window.showToast('Doctor Unavailable', 'This specialist is not available on the selected day/time. Please choose another slot.', 'warning');
    goToStep(3);
    return false;
  }

  if (window.ErgoDB && typeof window.ErgoDB.isSlotBooked === 'function' &&
      window.ErgoDB.isSlotBooked(state.date, state.time, state.doctor?.name, state.isoDate)) {
    restoreSubmitBtn();
    state.time = null;
    const selTimeDisplay = document.getElementById('selected-time-display');
    if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
    activateTimeSlots(state);
    window.showToast('Slot Already Booked', 'Another patient just booked this date & time. Please choose another available slot.', 'warning');
    goToStep(3);
    return false;
  }

  state.bookingId = 'EM-' + Math.floor(10000 + Math.random() * 90000);

  const appointments = JSON.parse(localStorage.getItem('em_appointments') || '[]');
  const bodyAreas = document.getElementById('body-map-areas')?.value || '';
  const isCOD = state.payment.method === 'Cash on Delivery';
  const initialStatus = isCOD ? 'Pending' : 'Confirmed';
  const formattedDate = state.time ? `${state.date}, ${state.time}` : state.date;
  const sessionFee = state.service.price || 'PKR 27,000';

  const newAppointment = {
    id: state.bookingId,
    patient: state.patient.name,
    name: state.patient.name,
    phone: state.patient.phone,
    email: state.patient.email,
    service: state.service.name,
    doctor: state.doctor.name,
    date: formattedDate,
    appointmentDate: state.date,
    isoDate: state.isoDate || '',
    time: state.time,
    datetime: formattedDate,
    amount: sessionFee,
    price: sessionFee,
    payment: state.payment.method,
    paymentMethod: state.payment.method,
    transactionId: state.payment.txnId || (isCOD ? 'CASH-AT-CLINIC' : 'N/A'),
    status: initialStatus,
    painArea: state.patient.painArea || 'General Musculoskeletal',
    painLevel: state.patient.painLevel || 5,
    bodyAreas: bodyAreas,
    notes: state.patient.notes || '',
    bookedAt: new Date().toISOString()
  };

  // Cross-device Cloud DB Sync (Works across Mobile, Laptop, Tablet)
  if (window.ErgoDB && typeof window.ErgoDB.addAppointment === 'function') {
    try {
      await window.ErgoDB.addAppointment(newAppointment);
    } catch (err) {
      if (err && err.code === 'SLOT_ALREADY_BOOKED') {
        restoreSubmitBtn();
        state.time = null;
        const selTimeDisplay = document.getElementById('selected-time-display');
        if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
        activateTimeSlots(state);
        window.showToast('Slot Already Booked', 'Another patient just booked this date & time. Please choose another available slot.', 'warning');
        goToStep(3);
        return false;
      }
      console.warn('Cloud DB sync error:', err);
    }
  } else {
    appointments.unshift(newAppointment);
    localStorage.setItem('em_appointments', JSON.stringify(appointments));

    // Sync to Patients list
    try {
      const patients = JSON.parse(localStorage.getItem('em_patients') || '[]');
      const existingIndex = patients.findIndex(p => p.phone === state.patient.phone || (state.patient.email && p.email === state.patient.email));
      if (existingIndex >= 0) {
        patients[existingIndex].sessions = (patients[existingIndex].sessions || 1) + 1;
        patients[existingIndex].diagnosis = state.patient.painArea || patients[existingIndex].diagnosis;
        patients[existingIndex].doctor = state.doctor.name || patients[existingIndex].doctor;
        patients[existingIndex].lastVisit = formattedDate;
      } else {
        patients.unshift({
          id: 'PT-' + String(patients.length + 1).padStart(3, '0'),
          name: state.patient.name,
          age: 32,
          gender: 'M',
          phone: state.patient.phone,
          email: state.patient.email,
          diagnosis: state.patient.painArea || 'Musculoskeletal Condition',
          doctor: state.doctor.name,
          sessions: 1,
          status: 'Active',
          registeredAt: new Date().toISOString()
        });
      }
      localStorage.setItem('em_patients', JSON.stringify(patients));
    } catch (err) {
      console.warn('Patients sync error:', err);
    }

    // Sync to Payments list
    try {
      const payments = JSON.parse(localStorage.getItem('em_payments') || '[]');
      payments.unshift({
        id: 'TXN-' + Math.floor(1000 + Math.random() * 9000),
        bookingId: state.bookingId,
        patient: state.patient.name,
        service: state.service.name,
        amount: sessionFee,
        method: state.payment.method,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        status: isCOD ? 'Pending' : 'Paid'
      });
      localStorage.setItem('em_payments', JSON.stringify(payments));
    } catch (err) {
      console.warn('Payments sync error:', err);
    }

    // Sync to Notifications list
    try {
      const notifs = JSON.parse(localStorage.getItem('em_notifications') || '[]');
      notifs.unshift({
        id: Date.now(),
        title: 'New Booking: ' + state.bookingId,
        desc: `${state.patient.name} booked ${state.service.name} with ${state.doctor.name} (${state.payment.method})`,
        time: 'Just now',
        read: false
      });
      localStorage.setItem('em_notifications', JSON.stringify(notifs));
    } catch (err) {
      console.warn('Notifications sync error:', err);
    }
  }

  // Send confirmation email only after slot reservation succeeds
  const emailPayload = {
    _subject: `🏥 New Ergo Move Appointment — ${state.bookingId}`,
    _template: 'table',
    _captcha: 'false',
    Booking_Reference: state.bookingId,
    Patient_Name:  state.patient.name,
    Patient_Phone: state.patient.phone,
    Patient_Email: state.patient.email,
    Service:       state.service.name,
    Doctor:        state.doctor.name,
    Appointment_Date: state.date,
    Appointment_Time: state.time,
    Payment_Method: state.payment.method,
    Transaction_ID: state.payment.method === 'Cash on Delivery' ? 'N/A — Patient pays cash at clinic' : state.payment.txnId,
    Payment_Proof: state.payment.proofName || 'Not attached',
    Pain_Area:     state.patient.painArea,
    Pain_Level:    `${state.patient.painLevel} / 10`,
    Insurance:     state.patient.insurance,
    Notes:         state.patient.notes || 'None'
  };

  fetch('https://formsubmit.co/ajax/nizamudin1804@gmail.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(emailPayload)
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      console.log('%c✅ Appointment email sent to clinic!', 'color: teal; font-weight: bold');
    } else {
      console.warn('FormSubmit response:', data);
    }
  })
  .catch(err => console.error('❌ Email notification failed:', err));

  // Scope My Sessions drawer to the patient who just filled the form
  saveCurrentPatientSession(state.patient, state.bookingId);
  restoreSubmitBtn();

  populateConfirmationScreen(state);
  goToStep(6);
  window.showToast('Appointment Confirmed!', `Booking #${state.bookingId} paid via ${state.payment.method}.`, 'success');

  if (typeof window.updateAppointmentBadge === 'function') {
    window.updateAppointmentBadge();
  }
  return true;
}

function populateCalendarDates(state) {
  const container = document.getElementById('dates-container');
  if (!container) return;

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const doctorName = state.doctor ? state.doctor.name : '';

  const today = new Date();
  container.innerHTML = '';

  let firstAvailableBtn = null;
  let preservedSelectionBtn = null;

  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    const dateFormatted = `${daysOfWeek[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
    const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : daysOfWeek[d.getDay()]);

    const dayCheck = (window.ErgoDB && typeof window.ErgoDB.isDoctorWorkingOnDay === 'function')
      ? window.ErgoDB.isDoctorWorkingOnDay(doctorName, dateFormatted, isoDate)
      : { available: d.getDay() !== 0, reason: d.getDay() === 0 ? 'Closed' : 'Available' };

    const isUnavailable = !dayCheck.available;

    const dateBtn = document.createElement('button');
    dateBtn.type = 'button';
    dateBtn.dataset.isoDate = isoDate;
    dateBtn.dataset.dateFormatted = dateFormatted;
    dateBtn.className = `flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all ${
      isUnavailable
        ? 'opacity-45 bg-slate-50 border-slate-200 cursor-not-allowed'
        : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-md cursor-pointer'
    }`;

    if (isUnavailable) {
      dateBtn.disabled = true;
      const reasonColor = dayCheck.reason === 'Off Day' || dayCheck.reason === 'On Leave' ? 'text-rose-500' : 'text-slate-400';
      dateBtn.innerHTML = `
        <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">${dayName}</span>
        <span class="text-base font-extrabold text-slate-400 mt-0.5">${d.getDate()}</span>
        <span class="text-[9px] font-bold ${reasonColor} mt-1">${dayCheck.reason || 'Closed'}</span>
      `;
    } else {
      dateBtn.innerHTML = `
        <span class="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">${dayName}</span>
        <span class="text-base font-extrabold text-slate-800 mt-0.5">${d.getDate()}</span>
        <span class="text-[9px] font-medium text-teal-600 mt-1">Available</span>
      `;

      dateBtn.addEventListener('click', () => {
        const prevDate = state.date;
        container.querySelectorAll('button').forEach(b => {
          b.classList.remove('border-teal-600', 'bg-teal-50', 'ring-2', 'ring-teal-500');
          if (!b.disabled) b.classList.add('border-slate-200', 'bg-white');
        });
        dateBtn.classList.remove('border-slate-200', 'bg-white');
        dateBtn.classList.add('border-teal-600', 'bg-teal-50', 'ring-2', 'ring-teal-500');

        state.date = dateFormatted;
        state.isoDate = isoDate;
        if (prevDate && prevDate !== dateFormatted) {
          state.time = null;
          const selTimeDisplay = document.getElementById('selected-time-display');
          if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
        }

        const selDateDisplay = document.getElementById('selected-date-display');
        if (selDateDisplay) selDateDisplay.textContent = dateFormatted;

        const summaryDateTime = document.getElementById('summary-datetime');
        if (summaryDateTime) {
          summaryDateTime.textContent = state.time ? `${state.date} at ${state.time}` : `${state.date} (Select a time)`;
        }

        activateTimeSlots(state);
      });

      if (!firstAvailableBtn) firstAvailableBtn = dateBtn;
      if (state.date && state.date === dateFormatted) preservedSelectionBtn = dateBtn;
    }

    container.appendChild(dateBtn);
  }

  if (preservedSelectionBtn) {
    preservedSelectionBtn.classList.remove('border-slate-200', 'bg-white');
    preservedSelectionBtn.classList.add('border-teal-600', 'bg-teal-50', 'ring-2', 'ring-teal-500');
    activateTimeSlots(state);
  } else if (firstAvailableBtn) {
    firstAvailableBtn.click();
  } else {
    state.date = null;
    state.isoDate = null;
    state.time = null;
    const selDateDisplay = document.getElementById('selected-date-display');
    if (selDateDisplay) selDateDisplay.textContent = 'No available dates for this specialist';
    const selTimeDisplay = document.getElementById('selected-time-display');
    if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
    activateTimeSlots(state);
  }
}

function activateTimeSlots(state) {
  const slotButtons = document.querySelectorAll('.time-slot-btn');
  const doctorName = state.doctor ? state.doctor.name : '';
  const dayCheck = (window.ErgoDB && typeof window.ErgoDB.isDoctorWorkingOnDay === 'function' && state.date)
    ? window.ErgoDB.isDoctorWorkingOnDay(doctorName, state.date, state.isoDate)
    : { available: Boolean(state.date), reason: state.date ? 'Available' : 'Unavailable', start: '8:30 AM', end: '7:00 PM' };

  const bookedSet = (window.ErgoDB && typeof window.ErgoDB.getBookedSlotsForDate === 'function' && state.date)
    ? window.ErgoDB.getBookedSlotsForDate(state.date, doctorName, state.isoDate)
    : new Set();

  const hintEl = document.getElementById('slot-availability-hint');
  if (hintEl) {
    const legendHtml = `
      <span class="flex items-center gap-3">
        <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded bg-white border border-slate-300 inline-block"></span> Available</span>
        <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded bg-slate-200 border border-slate-300 inline-block"></span> Off / Booked</span>
      </span>
    `;
    if (!state.date || !dayCheck.available) {
      const msg = dayCheck.reason === 'On Leave'
        ? `<span class="text-rose-600 font-semibold">${doctorName} is currently On Leave. Please select another specialist.</span>`
        : `<span class="text-rose-600 font-semibold">${doctorName || 'Specialist'} is not available on this day (${dayCheck.reason || 'Off'}).</span>`;
      hintEl.innerHTML = `${msg}${legendHtml}`;
    } else {
      hintEl.innerHTML = `<span>Schedule for <strong>${doctorName || 'Specialist'}</strong> on ${state.date}: <strong class="text-teal-700">${dayCheck.start || '8:30 AM'} – ${dayCheck.end || '7:00 PM'}</strong></span>${legendHtml}`;
    }
  }

  let selectedWasInvalid = false;

  slotButtons.forEach(btn => {
    const slotTime = btn.dataset.timeSlot || btn.textContent.trim();
    const normSlot = (window.ErgoDB && window.ErgoDB.normalizeTimeSlot)
      ? window.ErgoDB.normalizeTimeSlot(slotTime)
      : slotTime.toUpperCase();

    const isWorkingSlot = Boolean(state.date && dayCheck.available) && (
      !(window.ErgoDB && typeof window.ErgoDB.isDoctorAvailableAt === 'function') ||
      window.ErgoDB.isDoctorAvailableAt(doctorName, state.date, slotTime, state.isoDate)
    );
    const isBooked = isWorkingSlot && bookedSet.has(normSlot);

    if (!isWorkingSlot) {
      btn.disabled = true;
      btn.onclick = null;
      btn.className = 'time-slot-btn py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-xs font-semibold opacity-50 cursor-not-allowed transition';
      btn.innerHTML = `<span class="line-through">${slotTime}</span> <span class="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Off</span>`;
      if (state.time === slotTime) selectedWasInvalid = true;
      return;
    }

    if (isBooked) {
      btn.disabled = true;
      btn.onclick = null;
      btn.className = 'time-slot-btn py-2 px-3 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-semibold opacity-60 cursor-not-allowed transition';
      btn.innerHTML = `<span class="line-through">${slotTime}</span> <span class="block text-[9px] font-bold text-rose-500 uppercase tracking-wider">Booked</span>`;

      if (state.time === slotTime) {
        selectedWasInvalid = true;
      }
      return;
    }

    btn.disabled = false;
    btn.textContent = slotTime;

    const isSelected = state.time === slotTime;
    if (isSelected) {
      btn.className = 'time-slot-btn py-2 px-3 rounded-xl border border-teal-600 bg-teal-600 text-white text-xs font-semibold shadow-md transition';
    } else {
      btn.className = 'time-slot-btn py-2 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-teal-500 transition';
    }

    btn.onclick = () => {
      if (btn.disabled) return;
      slotButtons.forEach(b => {
        if (!b.disabled) {
          b.className = 'time-slot-btn py-2 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-teal-500 transition';
        }
      });
      btn.className = 'time-slot-btn py-2 px-3 rounded-xl border border-teal-600 bg-teal-600 text-white text-xs font-semibold shadow-md transition';

      state.time = slotTime;
      const selTimeDisplay = document.getElementById('selected-time-display');
      if (selTimeDisplay) selTimeDisplay.textContent = state.time;

      // Update sidebar
      const summaryDateTime = document.getElementById('summary-datetime');
      if (summaryDateTime && state.date) {
        summaryDateTime.innerHTML = `<span class="text-teal-700 font-semibold">${state.date}</span> at <span class="text-teal-700 font-semibold">${state.time}</span>`;
      }
    };
  });

  if (selectedWasInvalid) {
    state.time = null;
    const selTimeDisplay = document.getElementById('selected-time-display');
    if (selTimeDisplay) selTimeDisplay.textContent = 'None selected';
    const summaryDateTime = document.getElementById('summary-datetime');
    if (summaryDateTime && state.date) {
      summaryDateTime.textContent = `${state.date} (Select a time)`;
    }
  }
}
