'use client';
import {FormEvent,useEffect,useState} from 'react';
import Link from 'next/link';
import {easternPlusMinutes} from '../../lib/eastern';

type Trip={pickup:string;dropoff:string;date:string;time:string;passengers:string;notes:string;when:'now'|'scheduled';paymentMethod:'card'|'cash'};
type Quote={total:number;distanceMiles:number;durationMinutes:number;pickupAddress:string;dropoffAddress:string};
type Account={id:string;name:string;role:string};
const empty:Trip={pickup:'',dropoff:'',date:'',time:'',passengers:'1',notes:'',when:'now',paymentMethod:'card'};
const draftKey='a2b:pending-ride';
const currency=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);

export default function Ride(){
 const [trip,setTrip]=useState<Trip>(empty),[account,setAccount]=useState<Account|null|undefined>(undefined);
 const [quote,setQuote]=useState<Quote|null>(null),[quoteBusy,setQuoteBusy]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [saved,setSaved]=useState<{id:string;paymentReady?:boolean;fareEstimateCents?:number}|null>(null),[details,setDetails]=useState(false);
 const [prepay,setPrepay]=useState(false),[locating,setLocating]=useState(false);
 function useGps(){if(!navigator.geolocation){setMessage('Location is not supported. Enter your street address.');return;}setLocating(true);setMessage('Looking for your pickup address…');navigator.geolocation.getCurrentPosition(async pos=>{try{const r=await fetch('/api/pickup-location',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({lat:pos.coords.latitude,lng:pos.coords.longitude})});const j=await r.json();if(!r.ok||!j.pickup)throw new Error(j.error||'Could not find an address.');change('pickup',j.pickup);setMessage('Check that the suggested pickup street address is correct before requesting a fare.');}catch(e){setMessage(e instanceof Error?e.message:'Enter your pickup address manually.')}finally{setLocating(false)}},()=>{setLocating(false);setMessage('Location permission is unavailable. Enter your full street address.')},{enableHighAccuracy:true,timeout:12000,maximumAge:0});}

 useEffect(()=>{
  const p=new URLSearchParams(location.search);if(p.get('tab')==='trips'){location.replace('/passenger');return;}
  let restored:Trip|null=null;
  try{const raw=sessionStorage.getItem(draftKey);if(raw){const obj=JSON.parse(raw);if(obj&&typeof obj.pickup==='string'&&typeof obj.dropoff==='string')restored={...empty,...obj};sessionStorage.removeItem(draftKey);}}catch{}
  const now=easternPlusMinutes(45);
  setTrip({...empty,date:now.date,time:now.time,...(restored||{}),...(p.get('mode')==='scheduled'?{when:'scheduled' as const}:{})});
  fetch('/api/account',{cache:'no-store'}).then(r=>r.json()).then(j=>setAccount(j.account||null)).catch(()=>{setAccount(null);setMessage('Account status is unavailable. Please try signing in.');});
  fetch('/api/booking-config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>setPrepay(j?.prepayEnabled===true)).catch(()=>{});
 },[]);
 function change<K extends keyof Trip>(key:K,value:Trip[K]){setTrip(t=>({...t,[key]:value}));setQuote(null);setMessage('');}
 function payload(){const timing=trip.when==='now'?easternPlusMinutes(8):{date:trip.date,time:trip.time};return {...trip,...timing,airport:false,stops:[]};}
 function signin(){try{sessionStorage.setItem(draftKey,JSON.stringify(trip))}catch{}}
 async function getQuote(e:FormEvent){e.preventDefault();if(quoteBusy||busy)return;setQuoteBusy(true);setQuote(null);setMessage('');
  try{const res=await fetch('/api/fare',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload())});const x=await res.json();if(!res.ok||!Number.isFinite(x.total)||!Number.isFinite(x.distanceMiles))throw new Error(x.error||'Unable to calculate the route.');setQuote(x);}catch(e){setMessage(e instanceof Error?e.message:'Unable to calculate fare.')}finally{setQuoteBusy(false)}}
 async function pay(id:string){setBusy(true);setMessage('Opening secure Stripe checkout…');try{const res=await fetch('/api/payments/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rideRequestId:id})});const x=await res.json();if(!res.ok||!x.url)throw new Error(x.error||'Checkout is unavailable.');window.location.assign(x.url);}catch(e){setMessage(e instanceof Error?e.message:'Checkout is unavailable.');setBusy(false)}}
 async function request(){if(!quote||busy||saved||!prepay||account?.role!=='passenger')return;setBusy(true);setMessage('');
  try{const res=await fetch('/api/ride-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...payload(),paymentMethod:'card',quotedFareCents:Math.round(quote.total*100)})});const x=await res.json();if(!res.ok)throw new Error(x.error||'Unable to request the ride.');setSaved(x);if(x.paymentReady){if(x.fareEstimateCents!==Math.round(quote.total*100)){setMessage('The latest fare changed. Review your new fare before paying.');setBusy(false);return;}await pay(x.id);return;}setMessage('Ride request saved. Follow its status in your passenger dashboard.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to request ride.')}finally{setBusy(false)}}
 return <main className="a2b-ride"><header className="a2b-ride-head"><Link href="/" className="a2b-wordmark">A2B <span>RIDES</span></Link><Link href="/passenger">My rides</Link><a href="tel:+14194555181">Call</a></header>
  <div className="a2b-book-shell"><p className="a2b-kicker">YOUR RIDE. YOUR WAY.</p><h1>Where to?</h1><p className="a2b-subtle">$15 for the first 10 miles · $1.25/mile after</p>
  {saved?<section className="a2b-book-card"><h2>{saved.paymentReady?'Finish your booking':'Ride requested'}</h2><p>{message}</p>{saved.paymentReady&&<><strong>{currency((saved.fareEstimateCents||0)/100)}</strong><button type="button" className="a2b-primary" disabled={busy} onClick={()=>pay(saved.id)}>Continue to Stripe</button></>}<Link className="a2b-secondary" href="/passenger">View my ride</Link></section>:<>
  <form className="a2b-book-card" onSubmit={getQuote}><fieldset disabled={quoteBusy||busy}><legend className="sr-only">Trip details</legend><div className="a2b-toggle"><button type="button" aria-pressed={trip.when==='now'} onClick={()=>change('when','now')}>Ride now</button><button type="button" aria-pressed={trip.when==='scheduled'} onClick={()=>change('when','scheduled')}>Schedule</button></div>
    <label>Pickup address<input required minLength={5} maxLength={300} placeholder="House number, street, city, state" value={trip.pickup} onChange={e=>change('pickup',e.target.value)}/></label>
    <button type="button" className="a2b-text-button" onClick={useGps} disabled={locating||quoteBusy||busy}>{locating?'Finding your location…':'Use my phone location'}</button>
    <label>Destination<input required minLength={5} maxLength={300} placeholder="House number, street, city, state" value={trip.dropoff} onChange={e=>change('dropoff',e.target.value)}/></label>
    {trip.when==='scheduled'&&<div className="a2b-form-grid"><label>Pickup date<input required type="date" value={trip.date} onChange={e=>change('date',e.target.value)}/></label><label>Time (Eastern)<input required type="time" value={trip.time} onChange={e=>change('time',e.target.value)}/></label></div>}
    <button type="button" className="a2b-text-button" aria-expanded={details} onClick={()=>setDetails(v=>!v)}>{details?'Hide trip details':'+ Passengers or special requests'}</button>
    {details&&<><label>Passengers<select value={trip.passengers} onChange={e=>change('passengers',e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label>Notes<textarea maxLength={900} value={trip.notes} onChange={e=>change('notes',e.target.value)} placeholder="Luggage, pickup instructions…"/></label></>}
    <button className="a2b-primary" disabled={quoteBusy||busy||locating}>{quoteBusy?'Calculating…':'Get my fare'}</button></fieldset></form>
  {quote&&<section className="a2b-book-card a2b-quote"><p className="a2b-kicker">YOUR ROUTE ESTIMATE</p><div className="a2b-quote-value">{currency(quote.total)}</div><p>{quote.distanceMiles.toFixed(1)} mi · about {Math.round(quote.durationMinutes)} min</p><p><strong>Pickup:</strong> {quote.pickupAddress}<br/><strong>Destination:</strong> {quote.dropoffAddress}</p><p className="a2b-subtle">Check both addresses before requesting your ride.</p>
    {!prepay?<><p className="a2b-subtle">Online checkout is not yet available. Email your trip details to request availability. Your ride is not confirmed until A2B replies.</p><a className="a2b-primary" href={`mailto:a2brides@a2bridesohio.com?subject=${encodeURIComponent('A2B ride request')}&body=${encodeURIComponent(`Pickup: ${quote.pickupAddress}\nDestination: ${quote.dropoffAddress}\nWhen: ${trip.when==='now'?'As soon as possible':trip.date+' '+trip.time+' Eastern'}\nPassengers: ${trip.passengers}\nEstimated fare: ${currency(quote.total)}\nNotes: ${trip.notes}\nName:\nBest contact:\nPlease confirm availability and payment arrangements.`)}`}>Email ride request</a><a className="a2b-secondary" href="tel:+14194555181">Call A2B</a></>:account===undefined?<p>Checking your account…</p>:account?.role==='passenger'?<><label>Payment method<select value={trip.paymentMethod} disabled={busy} onChange={e=>setTrip(t=>({...t,paymentMethod:e.target.value as Trip['paymentMethod']}))}><option value="card">Pay online now</option></select></label>
    <p className="a2b-subtle">{prepay?'Confirm your fare in secure Stripe checkout. Your ride is dispatched only after payment is verified.':'Online booking is temporarily unavailable. Call 419-455-5181 for ride availability.'}</p>
    <button type="button" className="a2b-primary" disabled={busy||!prepay} onClick={request}>{busy?'Please wait…':prepay?'Book & pay securely':'Online booking unavailable'}</button></>:<><p>Sign in or create a passenger account to request this ride.</p><Link className="a2b-primary" href="/account?next=/ride" onClick={signin}>Continue to sign in</Link></>}
  </section>}
  {message&&<p className="a2b-form-message" role="status">{message}</p>}</>}
  <p className="a2b-support">Need help? <a href="tel:+14194555181">419-455-5181</a> · <a href="sms:+14194555181">Text us</a></p><footer className="a2b-legal"><Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></footer></div>
 </main>
}
