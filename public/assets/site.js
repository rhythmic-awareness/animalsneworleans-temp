document.documentElement.classList.add('js');
const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav');
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)});
const form=document.querySelector('#contact-form');
if(form) {
  const button=form.querySelector('button[type="submit"]');
  const status=document.querySelector('#form-status');
  button.disabled=false;
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled || !form.reportValidity()) return;
    button.disabled=true;
    form.setAttribute('aria-busy','true');
    status.textContent='Sending your message…';
    const d=new FormData(form);
    try {
      const response=await fetch(form.getAttribute('action'),{
        method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({name:d.get('name'),email:d.get('email'),message:d.get('message'),website:d.get('website')||''}),
        signal:AbortSignal.timeout(12000)
      });
      const result=await response.json().catch(()=>null);
      if(response.ok && result?.ok === true) {
        status.textContent='Message sent — thank you.';
        form.reset();
      } else {
        status.textContent=result?.error || 'Your message could not be sent. Please email contact@animalsneworleans.com directly.';
      }
    } catch {
      status.textContent='We could not confirm that your message was sent. Please email contact@animalsneworleans.com directly.';
    } finally {
      button.disabled=false;
      form.removeAttribute('aria-busy');
    }
  });
}

for(const invitationTrigger of document.querySelectorAll('.screening-invitation-trigger, .gallery-still[data-invitation-dialog]')){
 const invitationDialog=document.getElementById(invitationTrigger.dataset.invitationDialog);
 if(!invitationDialog || typeof invitationDialog.showModal!=='function')continue;
 invitationTrigger.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
   event.preventDefault();
   if(!invitationDialog.open)invitationDialog.showModal();
 });
 invitationDialog.addEventListener('click',event=>{if(event.target===invitationDialog)invitationDialog.close()});
 invitationDialog.addEventListener('close',()=>invitationTrigger.focus());
}
