
const menuToggle=document.getElementById('menuToggle');
const navLinks=document.getElementById('navLinks');
if(menuToggle&&navLinks){menuToggle.addEventListener('click',()=>{navLinks.classList.toggle('show');menuToggle.textContent=navLinks.classList.contains('show')?'✕':'☰';});document.querySelectorAll('.nav-links a').forEach(a=>a.addEventListener('click',()=>{navLinks.classList.remove('show');menuToggle.textContent='☰';}));}
// Delegated so it also works for publications loaded from the sheet.
document.addEventListener('click',e=>{const btn=e.target.closest&&e.target.closest('.year-toggle');if(!btn)return;const box=btn.closest('.publication-year');box.classList.toggle('open');btn.querySelector('span:last-child').textContent=box.classList.contains('open')?'▼':'＋';});
const search=document.getElementById('publicationSearch'),filter=document.getElementById('publicationYearFilter');
function filterPapers(){if(!search||!filter)return;const term=search.value.toLowerCase().trim(),year=filter.value;document.querySelectorAll('.publication-year').forEach(section=>{let visible=0;section.querySelectorAll('.publication-item').forEach(item=>{const ok=item.textContent.toLowerCase().includes(term);item.style.display=ok?'block':'none';if(ok)visible++;});const yearOK=year==='all'||section.dataset.year===year;section.style.display=yearOK&&visible?'block':'none';if(term&&visible)section.classList.add('open');});}
if(search&&filter){search.addEventListener('input',filterPapers);filter.addEventListener('change',filterPapers);}
// Research highlights loop continuously through the duplicated CSS track.

const form = document.getElementById('contactForm');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = (form.querySelector('input[type="text"], input:not([type])')?.value || '').trim();
    const email = (form.querySelector('input[type="email"]')?.value || '').trim();
    const enquiry = (document.getElementById('enquiryType')?.value || 'General Enquiry').trim();
    const message = (form.querySelector('textarea')?.value || '').trim();

    const recipient = 'bsvp@iitm.ac.in';
    const subject = `[SIMBIOTS Lab] ${enquiry} - from ${name}`;
    const body = `Name: ${name}\nEmail: ${email}\nEnquiry Type: ${enquiry}\n\nMessage:\n${message}`;

    const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;

    const msg = document.getElementById('formMessage');
    if (msg) {
      msg.textContent = 'Opening your email app to send the message to bsvp@iitm.ac.in...';
    }
  });
}


// Replaying scroll reveal animations across selected pages.
// Excluded pages: Contact, Publications and Courses.
// Runs after the sheet content (if any) has been drawn, so loaded items animate too.
(window.SITE_READY||Promise.resolve()).then(function initPageScrollReveal(){
  const pageName = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const excludedPages = new Set(['contact.html','publications.html','courses.html','about.html']);
  if (excludedPages.has(pageName)) return;

  // The homepage already has deliberate left/right reveal directions.
  // On the other eligible pages, animate section headings, content blocks and cards.
  if (pageName !== 'index.html') {
    document.querySelectorAll('main > section').forEach(section => {
      const container = section.querySelector('.container');
      if (!container) return;
      const heading = container.querySelector('.heading');
      // No reveal transition on top heading on people.html or gallery.html
      if (heading && !heading.hasAttribute('data-reveal') && pageName !== 'people.html' && pageName !== 'gallery.html') {
        heading.setAttribute('data-reveal','up');
      }
      const directChildren = Array.from(container.children).filter(el => el !== heading);
      directChildren.forEach((el, index) => {
        const isFirstOrLast = (index === 0 || index === directChildren.length - 1);
        if ((pageName === 'people.html' || pageName === 'gallery.html') && isFirstOrLast) {
          return; // Remove transition effect on the first and last parts of People and Gallery pages
        }
        if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', 'up');
        const cards = el.querySelectorAll('.card, .alumni-card, .content-row, .timeline-item');
        if (cards.length) {
          el.setAttribute('data-reveal-stagger','');
          cards.forEach(card => { if (!card.hasAttribute('data-reveal')) card.setAttribute('data-reveal','up'); });
        }
      });
    });
  }

  const revealItems = document.querySelectorAll('main [data-reveal]');
  if (!revealItems.length || !('IntersectionObserver' in window)) return;
  document.body.classList.add('reveal-ready');

  document.querySelectorAll('[data-reveal-stagger]').forEach(group => {
    group.querySelectorAll('[data-reveal]').forEach((item,index) => {
      item.style.transitionDelay = `${Math.min(index * 110, 440)}ms`;
    });
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      // The Laboratory Overview reveals when reached, then stays visible.
      // Other page elements keep their replay-on-scroll behaviour.
      if (entry.target.hasAttribute('data-reveal-once')) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      } else {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
        else entry.target.classList.remove('is-visible');
      }
    });
  }, {threshold:0.12, rootMargin:'0px 0px -35px 0px'});

  revealItems.forEach(item => observer.observe(item));
});
