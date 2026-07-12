/* HUE & ME — interactions */
(function(){
  // Header scroll state
  const header=document.querySelector('.site-header');
  const onScroll=()=>{ if(header) header.classList.toggle('scrolled',window.scrollY>40); };
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // Mobile menu
  const burger=document.querySelector('.burger');
  const menu=document.querySelector('.mobile-menu');
  if(burger&&menu){
    burger.addEventListener('click',()=>{
      menu.classList.toggle('open');
      document.body.style.overflow=menu.classList.contains('open')?'hidden':'';
    });
    menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
      menu.classList.remove('open');document.body.style.overflow='';
    }));
  }

  // Scroll reveal
  const io=new IntersectionObserver((entries)=>{
    entries.forEach(e=>{ if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);} });
  },{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

  // FAQ accordion
  document.querySelectorAll('.faq-q').forEach(q=>{
    q.addEventListener('click',()=>q.parentElement.classList.toggle('open'));
  });

  // Highlight today's hours
  const days=['sun','mon','tue','wed','thu','fri','sat'];
  const todayEl=document.querySelector('.hours-list [data-day="'+days[new Date().getDay()]+'"]');
  if(todayEl) todayEl.classList.add('today');

  // Contact form (front-end only — links to booking/phone for real inquiries)
  const form=document.querySelector('#inquiry-form');
  if(form){
    form.addEventListener('submit',(e)=>{
      e.preventDefault();
      const note=form.querySelector('.form-status');
      if(note){note.textContent='Thanks — your message is ready. For the fastest reply, call or text (303) 718-1867.';note.style.color='var(--bronze-deep)';}
      form.reset();
    });
  }
})();
