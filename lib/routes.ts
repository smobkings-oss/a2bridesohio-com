type VerifiedAddress={formattedAddress:string;lat:number;lng:number};
function mapsKey(){const key=process.env.GOOGLE_MAPS_API_KEY;if(!key)throw new Error('Route pricing is not configured yet.');return key;}
async function verifyAddress(input:string,label:string,key:string):Promise<VerifiedAddress>{
 const error=()=>new Error(`Enter a valid full ${label} street address with house or building number, street, city and state.`);
 const address=input.trim();if(address.length<8||address.length>300||!(/\d/.test(address)))throw error();
 const url=new URL('https://maps.googleapis.com/maps/api/geocode/json');url.searchParams.set('address',address);url.searchParams.set('key',key);
 const r=await fetch(url,{signal:AbortSignal.timeout(8000),cache:'no-store'});
 if(!r.ok)throw new Error('Address verification is temporarily unavailable. Please call A2B.');
 const j=await r.json();
 if(j.status!=='OK'&&j.status!=='ZERO_RESULTS')throw new Error('Address verification is temporarily unavailable. Please call A2B.');
 type Component={long_name:string;short_name:string;types:string[]};
 type Result={formatted_address:string;partial_match?:boolean;types:string[];address_components:Component[];geometry:{location_type:string;location:{lat:number;lng:number}}};
 const results:Result[]=Array.isArray(j.results)?j.results:[];
 const result=results.find(x=>{
  const number=x.address_components?.find(c=>c.types.includes('street_number'));const route=x.address_components?.find(c=>c.types.includes('route'));
  const houseMatched=number&&address.toLowerCase().split(/[^a-z0-9-]+/).includes(number.long_name.toLowerCase());
  return !x.partial_match&&houseMatched&&!!route&&['ROOFTOP','RANGE_INTERPOLATED','GEOMETRIC_CENTER'].includes(x.geometry?.location_type)&&x.types?.some(t=>['street_address','premise','subpremise','establishment','point_of_interest'].includes(t))&&Number.isFinite(x.geometry.location.lat)&&Number.isFinite(x.geometry.location.lng);
 });
 if(!result||!result.formatted_address){console.warn('Street validation rejected',{status:j.status,resultCount:results.length,details:results.slice(0,2).map(x=>({partial:!!x.partial_match,types:x.types,accuracy:x.geometry?.location_type,componentTypes:x.address_components?.flatMap(c=>c.types),houseMatched:!!x.address_components?.find(c=>c.types.includes('street_number')&&address.toLowerCase().split(/[^a-z0-9-]+/).includes(c.long_name.toLowerCase()))}))});throw error();}
 return{formattedAddress:result.formatted_address,lat:result.geometry.location.lat,lng:result.geometry.location.lng};
}
export async function reversePickup(lat:number,lng:number){
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)throw new Error('Invalid location.');
 const key=mapsKey(),url=new URL('https://maps.googleapis.com/maps/api/geocode/json');url.searchParams.set('latlng',`${lat},${lng}`);url.searchParams.set('result_type','street_address|premise|subpremise');url.searchParams.set('key',key);
 const r=await fetch(url,{signal:AbortSignal.timeout(8000),cache:'no-store'});if(!r.ok)throw new Error('Location lookup is unavailable.');
 const j=await r.json(),result=j.results?.find((x:{formatted_address?:string;address_components?:Array<{types:string[]}>})=>x.formatted_address&&x.address_components?.some(c=>c.types.includes('street_number'))&&x.address_components?.some(c=>c.types.includes('route')));
 if(!result)throw new Error('No street address found near your location. Enter the pickup address manually.');
 return result.formatted_address as string;
}
export async function routeMetrics(pickup:string,dropoff:string,stops:string[]=[]){
 if(!pickup||!dropoff||pickup.trim().toLowerCase()===dropoff.trim().toLowerCase())throw new Error('Enter two different full street addresses.');
 const key=mapsKey();const stopAddresses=stops.map(x=>String(x).trim()).filter(Boolean).slice(0,4);
 const [origin,destination,...intermediate]=await Promise.all([verifyAddress(pickup,'pickup',key),verifyAddress(dropoff,'destination',key),...stopAddresses.map((x,i)=>verifyAddress(x,`stop ${i+1}`,key))]);
 if(origin.formattedAddress===destination.formattedAddress||(origin.lat===destination.lat&&origin.lng===destination.lng))throw new Error('Pickup and destination must be different street addresses.');
 const waypoint=(v:VerifiedAddress)=>({location:{latLng:{latitude:v.lat,longitude:v.lng}}});
 const r=await fetch('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'content-type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'routes.distanceMeters,routes.duration,routes.legs.startLocation,routes.legs.endLocation'},body:JSON.stringify({origin:waypoint(origin),destination:waypoint(destination),intermediates:intermediate.map(waypoint),travelMode:'DRIVE',routingPreference:'TRAFFIC_AWARE'})});
 const j=await r.json(),rt=j.routes?.[0];
 if(!r.ok||!rt||!Number.isFinite(rt.distanceMeters)||rt.distanceMeters<=0)throw new Error('We could not validate that route. Use full street addresses.');
 const durationMinutes=parseFloat(String(rt.duration).replace('s',''))/60;if(!Number.isFinite(durationMinutes))throw new Error('Route duration unavailable. Please try again.');
 return{distanceMiles:rt.distanceMeters/1609.344,durationMinutes,pickupLat:origin.lat,pickupLng:origin.lng,pickupAddress:origin.formattedAddress,dropoffAddress:destination.formattedAddress,stopAddresses:intermediate.map(s=>s.formattedAddress)};
}
