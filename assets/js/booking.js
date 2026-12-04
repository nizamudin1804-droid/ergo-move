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
      name: 'Comprehensive Biomechanical Assessment & Diagnosis',
      price: '',
      duration: '60 Mins',
      desc: 'Complete physical assessment, posture analysis, orthopedic testing & personalized recovery plan.'
    },
    doctor: {
      id: 'dr-elena',
      name: 'Dr. Elena Vance, DPT, OCS',
      title: 'Head of Orthopedic & Spinal Rehabilitation',
      fee: ''
    },
    date: null,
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

  // Populate dynamic dates (next 14 days)
  populateCalendarDates(state);

  // Service Selection Cards
  const serviceCards = document.querySelectorAll('.service-select-card');
  serviceCards.forEach(card => {
    if (paramService && card.dataset.serviceId === paramService) {
      card.click();
    }
    card.addEventListener('click', () => {
      serviceCards.forEach(c => {
        c.classList.remove('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
        c.classList.add('border-slate-200');
        c.querySelector('.radio-dot')?.classList.add('hidden');
      });
      card.classList.add('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
      card.classList.remove('border-slate-200');
      card.querySelector('.radio-dot')?.classList.remove('hidden');

      state.service = {
        id: card.dataset.serviceId,
        name: card.dataset.serviceName,
        price: card.dataset.servicePrice,
        duration: card.dataset.serviceDuration,
        desc: card.dataset.serviceDesc
      };
      updateSummarySidebar(state);
    });
  });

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

    grid.innerHTML = docList.map((doc, idx) => {
      const isSelected = (paramDoctor && (doc.id === paramDoctor || doc.name.toLowerCase().includes(paramDoctor.toLowerCase()))) || (!paramDoctor && idx === 0);
      if (isSelected && idx === 0 && !state.doctor.name) {
        state.doctor = {
          id: doc.id || ('doc-' + idx),
          name: doc.name,
          title: doc.title,
          fee: 'Included in Service'
        };
      }
      return `
        <div class="doctor-select-card p-5 rounded-2xl border ${isSelected ? 'border-2 border-teal-600 bg-teal-50/40 ring-2 ring-teal-500/20' : 'border-slate-200 bg-white hover:border-teal-500'} cursor-pointer transition flex items-start gap-4"
             data-doctor-id="${doc.id || ('doc-' + idx)}"
             data-doctor-name="${doc.name}"
             data-doctor-title="${doc.title || doc.specialty || 'Physical Therapist'}"
             data-doctor-fee="Included in Service">
          <div class="w-14 h-14 rounded-2xl text-white flex items-center justify-center font-bold text-lg flex-shrink-0 shadow-md" style="background:${doc.color || '#0d9488'}">
            ${doc.initials || doc.name.slice(0, 2).toUpperCase()}
          </div>
          <div class="flex-1">
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-[10px] font-bold">${doc.specialty || 'Physiotherapy'}</span>
              <span class="radio-dot ${isSelected ? '' : 'hidden'} w-4 h-4 rounded-full bg-teal-600 text-white text-[9px] font-bold flex items-center justify-center">✓</span>
            </div>
            <h4 class="text-base font-bold text-slate-900 font-heading mt-1">${doc.name}</h4>
            <p class="text-xs text-slate-500">${doc.desc || (doc.title || '')}</p>
            <p class="text-[11px] text-teal-700 font-semibold mt-2">Available: ${doc.location || 'Central Clinic'}</p>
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
          c.classList.remove('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
          c.classList.add('border-slate-200');
          c.querySelector('.radio-dot')?.classList.add('hidden');
        });
        card.classList.add('border-teal-600', 'bg-teal-50/40', 'ring-2', 'ring-teal-500/20');
        card.classList.remove('border-slate-200');
        card.querySelector('.radio-dot')?.classList.remove('hidden');

        state.doctor = {
          id: card.dataset.doctorId,
          name: card.dataset.doctorName,
          title: card.dataset.doctorTitle,
          fee: card.dataset.doctorFee
        };
        updateSummarySidebar(state);
      });
    });
  }

  renderDoctorCards();

  // Listen for real-time DB changes to update doctors without reload
  if (window.ErgoDB && window.ErgoDB.subscribe) {
    window.ErgoDB.subscribe((collection) => {
      if (collection === 'doctors' || collection === 'all') {
        renderDoctorCards();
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
    paymentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!completePaidBooking(state, goToStep, populateConfirmationScreen)) return;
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

function completePaidBooking(state, goToStep, populateConfirmationScreen) {
  const method = document.querySelector('input[name="payment-method"]:checked')?.value;
  const txnId = document.getElementById('pay-txn-id')?.value.trim();
  const paid = document.getElementById('pay-confirm')?.checked;
  const proof = document.getElementById('pay-proof')?.files?.[0];

  state.payment.method = method || '';
  state.payment.txnId = txnId || '';
  state.payment.proofName = proof ? proof.name : '';

  if (!isPaymentComplete(state)) return false;

  state.bookingId = 'EM-' + Math.floor(10000 + Math.random() * 90000);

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
    window.ErgoDB.addAppointment(newAppointment).catch(err => console.warn('Cloud DB sync error:', err));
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

  populateConfirmationScreen(state);
  goToStep(6);
  window.showToast('Appointment Confirmed!', `Booking #${state.bookingId} paid via ${state.payment.method}.`, 'success');

  const badge = document.querySelector('.my-appointments-count');
  if (badge) {
    const count = (window.ErgoDB && window.ErgoDB.data && Array.isArray(window.ErgoDB.data.appointments))
      ? window.ErgoDB.data.appointments.length
      : appointments.length;
    badge.textContent = count;
    badge.classList.remove('hidden');
  }
  return true;
}

function populateCalendarDates(state) {
  const container = document.getElementById('dates-container');
  if (!container) return;

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const today = new Date();
  container.innerHTML = '';

  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    const isSunday = d.getDay() === 0;
    const dateFormatted = `${daysOfWeek[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
    const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : daysOfWeek[d.getDay()]);

    const dateBtn = document.createElement('button');
    dateBtn.type = 'button';
    dateBtn.className = `flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all ${
      isSunday 
        ? 'opacity-40 bg-slate-50 border-slate-200 cursor-not-allowed' 
        : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-md cursor-pointer'
    }`;
    
    if (isSunday) {
      dateBtn.disabled = true;
      dateBtn.innerHTML = `
        <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">${dayName}</span>
        <span class="text-base font-extrabold text-slate-400 mt-0.5">${d.getDate()}</span>
        <span class="text-[9px] font-medium text-slate-400 mt-1">Closed</span>
      `;
    } else {
      dateBtn.innerHTML = `
        <span class="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">${dayName}</span>
        <span class="text-base font-extrabold text-slate-800 mt-0.5">${d.getDate()}</span>
        <span class="text-[9px] font-medium text-teal-600 mt-1">Available</span>
      `;

      dateBtn.addEventListener('click', () => {
        container.querySelectorAll('button').forEach(b => {
          b.classList.remove('border-teal-600', 'bg-teal-50', 'ring-2', 'ring-teal-500');
          b.classList.add('border-slate-200', 'bg-white');
        });
        dateBtn.classList.remove('border-slate-200', 'bg-white');
        dateBtn.classList.add('border-teal-600', 'bg-teal-50', 'ring-2', 'ring-teal-500');

        state.date = dateFormatted;
        const selDateDisplay = document.getElementById('selected-date-display');
        if (selDateDisplay) selDateDisplay.textContent = dateFormatted;
        
        // Populate or activate time slots
        activateTimeSlots(state);
      });
    }

    container.appendChild(dateBtn);

    // Pre-select first weekday
    if (!state.date && !isSunday) {
      setTimeout(() => dateBtn.click(), 50);
    }
  }
}

function activateTimeSlots(state) {
  const slotButtons = document.querySelectorAll('.time-slot-btn');
  slotButtons.forEach(btn => {
    btn.disabled = false;
    btn.classList.remove('opacity-40', 'cursor-not-allowed');

    btn.onclick = () => {
      slotButtons.forEach(b => {
        b.classList.remove('bg-teal-600', 'text-white', 'border-teal-600', 'shadow-md');
        b.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
      });
      btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
      btn.classList.add('bg-teal-600', 'text-white', 'border-teal-600', 'shadow-md');

      state.time = btn.dataset.timeSlot;
      const selTimeDisplay = document.getElementById('selected-time-display');
      if (selTimeDisplay) selTimeDisplay.textContent = state.time;

      // Update sidebar
      const summaryDateTime = document.getElementById('summary-datetime');
      if (summaryDateTime && state.date) {
        summaryDateTime.innerHTML = `<span class="text-teal-700 font-semibold">${state.date}</span> at <span class="text-teal-700 font-semibold">${state.time}</span>`;
      }
    };
  });
}