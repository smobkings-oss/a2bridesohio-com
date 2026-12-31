import{NextResponse}from'next/server';
import{randomBytes}from'crypto';
import{currentAccount}from'../../../../lib/account';
import{db}from'../../../../lib/db';
import{sameOrigin}from'../../../../lib/http';
import{activeTrackingStatuses,trackingData}from'../../../../lib/trip-tracking';
const reply=(data:any,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
async function own(req:Request){
 const a=await currentAccount();if(!a||a.profile.role!=='passenger')return null;
 const id=new URL(req.url).searchParams.get('ride');
 if(!id||! /^[0-9a-f-]{36}$/i.test(id))return null;
 const{data}=await db().from('ride_requests').select('id,status,assigned_driver_id,pickup_lat,pickup_lng,arrival_at,share_token,share_expires_at').eq('id',id).eq('passenger_id',a.user.id).maybeSingle();
 return data?{ride:data,passenger:a.user.id}:null;
}
export async function GET(req:Request){const a=await own(req);if(!a)return reply({error:'Ride unavailable'},404);const valid=a.ride.share_token&&a.ride.share_expires_at&&new Date(a.ride.share_expires_at).getTime()>Date.now()&&activeTrackingStatuses.includes(a.ride.status);return reply({...await trackingData(a.ride),sharing:!!valid});}
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Forbidden'},403);const a=await own(req);if(!a||!activeTrackingStatuses.includes(a.ride.status))return reply({error:'Sharing is available for active assigned rides only.'},409);
 const token=randomBytes(32).toString('hex'),expiry=new Date(Date.now()+12*3600000).toISOString();
 const{error}=await db().from('ride_requests').update({share_token:token,share_expires_at:expiry}).eq('id',a.ride.id).eq('passenger_id',a.passenger).in('status',activeTrackingStatuses);
 if(error)return reply({error:'Unable to create tracking link.'},500);
 return reply({url:new URL('/track/'+token,process.env.SITE_URL||req.url).toString(),expiresAt:expiry});}
export async function DELETE(req:Request){if(!sameOrigin(req))return reply({error:'Forbidden'},403);const a=await own(req);if(!a)return reply({error:'Ride unavailable'},404);const{error}=await db().from('ride_requests').update({share_token:null,share_expires_at:null}).eq('id',a.ride.id).eq('passenger_id',a.passenger);return error?reply({error:'Unable to stop sharing.'},500):reply({ok:true});}
