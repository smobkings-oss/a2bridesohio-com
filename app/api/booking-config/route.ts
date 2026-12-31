import {NextResponse} from 'next/server';
import {prepayEnabled} from '../../../lib/booking-config';
export async function GET(){return NextResponse.json({prepayEnabled:prepayEnabled()},{headers:{'Cache-Control':'no-store'}})}
