import Link from 'next/link';
import { a2bCover } from './components/A2BCover';

export default function Home() {
  return <main className="a2b-home">
    <section className="a2b-hero shell">
      <div className="a2b-intro">
        <p className="a2b-kicker">LOCAL &amp; LONG-DISTANCE RIDES</p>
        <h1>Your ride.<br/><span>Your way.</span></h1>
        <p>From across town to across state lines. Get a route-based fare estimate before you request a ride.</p>
        <div className="a2b-actions">
          <Link className="a2b-primary" href="/ride">Get a ride</Link>
          <Link className="a2b-secondary" href="/ride?mode=scheduled">Schedule for later</Link>
        </div>
        <div className="a2b-contact"><a href="tel:+14194555181">Call 419-455-5181</a><a href="sms:+14194555181">Text A2B</a></div>
        <div className="a2b-rate"><strong>$15</strong><span>First 10 miles<br/>$1.25 per additional mile</span></div>
      </div>
      <figure className="a2b-cover"><img src={a2bCover} alt="A2B RIDES promotional artwork featuring Ken and his black Hyundai Elantra" /></figure>
    </section>
    <section id="services" className="shell a2b-services">
      <h2>Where we ride</h2>
      <p>Toledo · Fremont · Tiffin · Findlay · Sandusky · Detroit and surrounding areas</p>
      <div className="a2b-actions"><Link href="/ride" className="a2b-primary">See your fare</Link><Link href="/passenger" className="a2b-secondary">My rides</Link><Link href="/driver" className="a2b-secondary">Driver dashboard</Link></div>
    </section>
  </main>;
}
