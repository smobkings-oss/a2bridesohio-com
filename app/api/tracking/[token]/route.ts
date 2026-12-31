import{NextResponse}from'next/server';
import{db}from'../../../../lib/db';
import{activeTrackingStatuses,trackingData}from'../../../../lib/trip-tracking';
export async function GET(_req:Request,{params}:{params:Promise<{token:string}>}){
 const{token}=await params;const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(!/^[0-9a-f]{64}$/.test(token))return NextResponse.json({error:'Tracking link expired or unavailable.'},{status:404,headers});
 const{data}=await db().from('ride_requests').select('status,assigned_driver_id,pickup_lat,pickup_lng,arrival_at').eq('share_token',token).gt('share_expires_at',new Date().toISOString()).in('status',activeTrackingStatuses).maybeSingle();
 if(!data)return NextResponse.json({error:'Tracking link expired or unavailable.'},{status:404,headers});
 return NextResponse.json(await trackingData(data),{headers});
}
