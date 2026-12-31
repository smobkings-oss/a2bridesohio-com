type VerifiedAddress={formattedAddress:string;lat:number;lng:number};
const detailed=(v:unknown)=>v==='PREMISE'||v==='SUB_PREMISE';
function mapsKey(){const key=process.env.GOOGLE_MAPS_API_KEY;if(!key)throw new Error('Route pricing is not configured yet.');return key;}
async function verifyAddress(input:string,label:string,key:string):Promise<VerifiedAddress>{
 const error=()=>new Error(`Enter a valid full ${label} street address with house or building number, street, city and state.`);
 const address=input.trim();if(address.length<8||address.length>300||!(/\d/.test(address)))throw error();
 const r=await fetch('https://addressvalidation.googleapis.com/v1:validateAddress',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'content-type':'application/json','X-Goog-Api-Key':key},body:JSON.stringify({address:{addressLines:[address]}}),cache:'no-store'});
 if(!r.ok)throw new Error('Address verification is temporarily unavailable. Please call A2B.');
 const j=await r.json(),result=j.result,v=result?.verdict,a=result?.address,g=result?.geocode?.location;
 const components=a?.addressComponents;
 if(!v?.addressComplete||!detailed(v.inputGranularity)||!detailed(v.validationGranularity)||!detailed(v.geocodeGranularity)||v.hasUnconfirmedComponents||v.hasReplacedComponents||!Array.isArray(components)||!components.some((c:{componentType:string})=>c.componentType==='street_number')||!components.some((c:{componentType:string})=>c.componentType==='route')||typeof a.formattedAddress!=='string'||!Number.isFinite(g?.latitude)||!Number.isFinite(g?.longitude))throw error();
 return{formattedAddress:a.formattedAddress,lat:g.latitude,lng:g.longitude};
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
