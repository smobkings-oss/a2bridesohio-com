'use client';
import{useEffect,useState}from'react';import{useParams}from'next/navigation';
import TripProgress from '../../components/TripProgress';
export default function SharedTrack(){const {token}=useParams<{token:string}>(),[data,setData]=useState<any>(null),[error,setError]=useState('');
 useEffect(()=>{let alive=true;async function load(){try{const r=await fetch('/api/tracking/'+encodeURIComponent(token),{cache:'no-store'});const j=await r.json();if(!r.ok)throw new Error(j.error);if(alive){setData(j);setError('')}}catch(e){if(alive){setData(null);setError(e instanceof Error?e.message:'Unable to connect')}}}load();const t=setInterval(load,5000);return()=>{alive=false;clearInterval(t)}},[token]);
 return <main className="a2b-ride"><div className="a2b-book-shell"><p className="a2b-kicker">A2B RIDES</p><h1>Shared ride</h1>{error?<p role="status">{error}</p>:data?<TripProgress data={data}/>:<p>Connecting to ride updates…</p>}<p className="a2b-subtle">This private link expires or stops showing location when the ride ends.</p></div></main>}
