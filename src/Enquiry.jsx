import {useState,useRef,useEffect} from 'react';
import {ArrowRight,ArrowUpRight,Check,Mail,Phone,MapPin} from 'lucide-react';
import {company} from './data.js';
import {validateEnquiry,createEmail} from './enquiry.js';

const siteKey=(import.meta.env.VITE_TURNSTILE_SITE_KEY||'').trim(); // PUBLIC key only, not the secret.

function Turnstile({onToken,resetRef}){
  const box=useRef(null);
  useEffect(()=>{
    if(!siteKey) return;
    let removed=false,widget=null;
    const render=()=>{
      if(removed || !box.current || !window.turnstile) return;
      widget=window.turnstile.render(box.current,{
        sitekey:siteKey,action:'enquiry',theme:'light',size:window.innerWidth<500?'compact':'flexible',
        callback:(value)=>onToken(value),
        'expired-callback':()=>onToken(''),
        'error-callback':()=>onToken('')
      });
      resetRef.current=()=>{if(widget!==null && window.turnstile){window.turnstile.reset(widget);onToken('')}};
    };
    const existing=document.querySelector('script[data-yashica-turnstile]');
    if(window.turnstile){render();return()=>{removed=true;resetRef.current=null;if(widget!==null)window.turnstile?.remove(widget)}}
    const script=existing || document.createElement('script');
    if(!existing){
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;script.defer=true;script.dataset.yashicaTurnstile='true';
    }
    script.addEventListener('load',render);
    if(!existing) document.head.appendChild(script);
    return()=>{removed=true;script.removeEventListener('load',render);resetRef.current=null;
      if(widget!==null)window.turnstile?.remove(widget)};
  },[onToken,resetRef]);
  return siteKey?<div className="turnstile-container" ref={box} aria-label="Spam protection verification"/>:
    <p className="form-setup-note">Online form submission will be enabled after the site owner configures bot protection. You can still prepare an email below.</p>;
}

export default function Enquiry({requested,onPrivacy}){
  const form=useRef(null),resetCaptcha=useRef(null);
  const [errors,setErrors]=useState({}),[token,setToken]=useState(''),[busy,setBusy]=useState(false),
    [sent,setSent]=useState(null),[notice,setNotice]=useState(''),[draft,setDraft]=useState(null),[copy,setCopy]=useState('');
  useEffect(()=>{if(requested && form.current){
    form.current.elements.message.value=`I would like a quote for ${requested.name.toLowerCase()}.\n${requested.configuration||'Size: '}\nQuantity: \nDelivery location: `;
    setDraft(null);setSent(null);form.current.elements.message.focus({preventScroll:true});
  }},[requested]);
  function getData(){const f=new FormData(form.current);return {
    name:f.get('name'),email:f.get('email'),company:f.get('company'),message:f.get('message'),
    adult:f.get('adult')==='on',consent:f.get('consent')==='on'
  }}
  function check(data){const issues=validateEnquiry(data);setErrors(issues);if(Object.keys(issues).length){
    form.current.elements[Object.keys(issues)[0]].focus();return false;
  }return true;}
  async function submit(e){
    e.preventDefault();if(busy)return;
    const data=getData();setSent(null);setDraft(null);setNotice('');
    if(!check(data))return;
    if(!siteKey){setNotice('The online form is not configured yet. Use the email option below.');return;}
    if(!token){setNotice('Please complete the verification above.');return;}
    setBusy(true);
    try{
      const response=await fetch('/api/enquiry',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,token,website:form.current.elements.website.value}),
        credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok){
        if(result.errors)setErrors(result.errors);
        setNotice(result.message || 'The enquiry could not be saved. Please try again or use email.');
        return;
      }
      setSent(result.reference || 'received');
      form.current.reset();setErrors({});
    } catch {setNotice('We could not confirm that your enquiry was saved. Check before submitting again, or contact us by email.');}
    finally {setBusy(false);resetCaptcha.current?.();setToken('');}
  }
  function prepareEmail(){const data=getData();setSent(null);setNotice('');if(!check(data))return;setDraft(createEmail(data));}
  const error=n=>errors[n]&&<span className="error" id={n+'-error'}>{errors[n]}</span>;
  return <section className="enquire wrap" id="enquire">
    <div className="contact-copy"><h2>A good cup<br/>starts with<br/><em>a conversation.</em></h2>
      <p>Tell us what you need. Our team can help with sizes, printing, quantities and a quote.</p>
      <a href={'tel:'+company.phone}><Phone size={18}/> +91 98440 23317</a>
      <a href={'tel:'+company.office}><Phone size={18}/> +91 88675 99367</a>
      <a href={'mailto:'+company.email}><Mail size={18}/> {company.email}</a>
      <a href={company.map} target="_blank" rel="noopener noreferrer"><MapPin size={18}/><span>{company.address}<br/><u>Get directions ↗</u></span></a>
    </div>
    <form ref={form} onSubmit={submit} onChange={()=>{setDraft(null);setCopy('')}} noValidate>
      <span className="eyebrow">ENQUIRIES · 18+</span><h3>What’s on your mind?</h3>
      <p className="form-note">Send your requirement securely to our team. Submitted details are stored in our enquiry database.</p>
      <div className="field-row">{[['name','Your name',80,'name'],['company','Company (optional)',100,'organization']].map(([n,l,max,ac])=><label key={n}>{l}
        <input name={n} maxLength={max} autoComplete={ac} required={n==='name'} aria-invalid={!!errors[n]} aria-describedby={errors[n]?n+'-error':undefined}/>{error(n)}</label>)}</div>
      <label>Email address<input type="email" name="email" maxLength="160" required autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email?'email-error':undefined}/>{error('email')}</label>
      <label>Your requirement<textarea name="message" rows="4" maxLength="800" required placeholder="Cup type, size, quantity, delivery location…" aria-invalid={!!errors.message} aria-describedby={errors.message?'message-error':undefined}/>{error('message')}</label>
      <label className="form-honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off"/></label>
      <label className="check"><input type="checkbox" name="adult" required aria-describedby={errors.adult?'adult-error':undefined}/><span>I confirm I am 18 years or older.</span></label>{error('adult')}
      <label className="check"><input type="checkbox" name="consent" required aria-describedby={errors.consent?'consent-error':undefined}/><span>I agree to have Yashica store my details in Neon to respond to this enquiry. <button type="button" className="inline-link" onClick={onPrivacy}>Privacy notice</button></span></label>{error('consent')}
      <Turnstile onToken={setToken} resetRef={resetCaptcha}/>
      <button type="submit" className="button navy" disabled={busy||!siteKey}>{busy?'Sending enquiry…':'Send Enquiry'} <ArrowRight size={18}/></button>
      {notice&&<p className="form-error-status" role="alert">{notice}</p>}
      {sent&&<div className="email-ready" role="status"><strong><Check size={17}/> Enquiry received successfully.</strong><p>Thank you! Your details were saved. Our team can follow up using the contact information provided.</p>{sent!=='received'&&<span>Reference: {sent}</span>}</div>}
      <button type="button" className="inline-link enquiry-email-backup" onClick={prepareEmail}>Prefer email? Prepare an email draft ↗</button>
      {draft&&<div className="email-ready" role="status"><strong><Check size={17}/> Your email draft is ready.</strong>
        <p>No email has been sent yet. Open your email app and press Send.</p>
        <a className="button white" href={draft.url}>Open email app <ArrowUpRight size={17}/></a>
        <button type="button" className="inline-link" onClick={async()=>{try{await navigator.clipboard.writeText(draft.body);setCopy('Copied — paste into your email app.')}catch{setCopy('Copy is unavailable. Select the text below.')}}}>Copy enquiry text instead</button>
        <span>{copy}</span><details><summary>Preview email text</summary><pre>{draft.body}</pre></details>
        <span>Send to {company.email}</span></div>}
    </form>
  </section>;
}
