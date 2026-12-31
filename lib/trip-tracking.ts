import {db} from './db';
export const activeTrackingStatuses=['Assigned','En Route','Arrived','In Progress'];
export async function trackingData(ride:any){
 const active=activeTrackingStatuses.includes(ride.status);
 let location:null|{latitude:number;longitude:number;updatedAt:string}=null;
 if(active&&ride.assigned_driver_id&&['En Route','Arrived','In Progress'].includes(ride.status)){
 const {data:d}=await db().from('drivers').select('latitude,longitude,location_sharing,last_location_at').eq('id',ride.assigned_driver_id).maybeSingle();
 if(d?.location_sharing&&d.last_location_at&&Date.now()-new Date(d.last_location_at).getTime()<120000&&d.latitude!=null&&d.longitude!=null&&Number.isFinite(Number(d.latitude))&&Number.isFinite(Number(d.longitude)))location={latitude:Number(d.latitude),longitude:Number(d.longitude),updatedAt:d.last_location_at};
 }
 let distanceMiles=null;
 if(location&&ride.status==='En Route'&&ride.pickup_lat!=null&&ride.pickup_lng!=null){
 const rad=(x:number)=>x*Math.PI/180,a=rad(location.latitude),b=rad(Number(ride.pickup_lat)),delta=b-a,lng=rad(Number(ride.pickup_lng)-location.longitude),h=Math.sin(delta/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(lng/2)**2;
 distanceMiles=3958.8*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
 }
 return{status:ride.status,arrivalAt:active?ride.arrival_at:null,location,distanceMiles};
}
