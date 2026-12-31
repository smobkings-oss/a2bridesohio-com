'use client';
import{useEffect,useRef,useState}from'react';
type Tracking={status:string;arrivalAt:string|null;location:{latitude:number;longitude:number;updatedAt:string}|null;distanceMiles:number|null};
export default function TripProgress({data}:{data:Tracking}){
 const [now,setNow]=useState(Date.now()),start=useRef<number|null>(null);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(data.status!=='En Route')start.current=null;else if(data.distanceMiles!=null&&(start.current===null||data.distanceMiles>start.current))start.current=data.distanceMiles},[data.status,data.distanceMiles]);
 const reached=['Arrived','In Progress','Completed'].includes(data.status),progress=reached?100:data.status==='En Route'?(data.distanceMiles!=null&&start.current?Math.max(15,Math.min(96,100*(1-data.distanceMiles/start.current))):35):10;
 const left=data.arrivalAt?Math.max(0,120-Math.floor((now-new Date(data.arrivalAt).getTime())/1000)):null;
 return <section className="a2b-book-card" aria-label="Driver progress"><strong>{data.status==='En Route'?'Driver on the way':data.status==='Arrived'?'Your driver is outside':data.status==='In Progress'?'Ride in progress':data.status}</strong><div role="progressbar" aria-label="Pickup progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} style={{position:'relative',height:20,borderRadius:12,background:'#22354d'}}><div style={{height:'100%',borderRadius:12,background:'#2586ff',width:progress+'%'}}/><span aria-hidden="true" style={{position:'absolute',top:-7,left:'calc('+Math.min(94,progress)+'% - 16px)',fontSize:24}}>🚘</span></div>
 {data.status==='En Route'&&data.distanceMiles!=null&&<p>{data.distanceMiles.toFixed(1)} miles away in a straight line</p>}
 {data.status==='Arrived'&&left!==null&&<p role="status"><strong>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</strong> pickup countdown {left===0?'ended — contact your driver.':'remaining.'}</p>}
 {data.location?<><p>Location updated {new Date(data.location.updatedAt).toLocaleTimeString()}</p><a className="a2b-secondary" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+data.location.latitude+','+data.location.longitude}>View driver on map</a></>:<p className="a2b-subtle">Waiting for recent driver location.</p>}</section>
}
