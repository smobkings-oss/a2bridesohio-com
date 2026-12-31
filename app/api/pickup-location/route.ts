import {NextResponse} from 'next/server';
import {reversePickup} from '../../../lib/routes';
import {sameOrigin} from '../../../lib/http';
export async function POST(request:Request){
 if(!sameOrigin(request))return NextResponse.json({error:'Forbidden'},{status:403});
 try{const {lat,lng}=await request.json();if(typeof lat!=='number'||typeof lng!=='number')throw new Error('Invalid location.');const pickup=await reversePickup(lat,lng);return NextResponse.json({pickup},{headers:{'Cache-Control':'no-store'}});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Location lookup unavailable.'},{status:422});}
}
