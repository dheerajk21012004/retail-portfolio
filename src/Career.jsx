import { useEffect, useRef, useState } from 'react';
import { cloth } from './lib/weaves';

const STOPS = [
  { when: '2021 to 2023', where: 'Shri Sai Handloom, India', fig: '20%', note: 'or so more sales after I changed the display. Supervisor, team of five. Two shops became three.', c: '#a44a2b' },
  { when: '2023 to 2026', where: 'Anglia Ruskin University', fig: '1st', note: 'class degree in Artificial Intelligence.', c: '#6b4a96' },
  { when: '2024 to now', where: 'Primark Cambridge', fig: '3 times', note: 'Colleague of the Quarter. I run my own section and help plan Christmas and Black Friday stock.', c: '#1f4437' },
  { when: '2024 to 2025', where: 'Together Culture', fig: '4', note: 'people in the team I led for a Cambridge charity.', c: '#2c5f5b' },
  { when: 'Feb to Jun 2026', where: 'National Oriental', fig: '2,000+', note: 'records in one database. I fixed the roughly 30% that were wrong and presented weekly trading reports.', c: '#742a3c' },
];
const Button = ({ c }) => (
  <svg className="sewing-button" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="24" r="19" fill="rgb(59 33 28 / .25)" /><circle cx="22" cy="22" r="19" fill={c} /><circle cx="22" cy="22" r="13.5" fill="none" stroke="rgb(255 255 255 / .35)" strokeWidth="2" />
    {[[17, 17], [27, 17], [17, 27], [27, 27]].map(([x, y]) => <circle key={x + y * 9} cx={x} cy={y} r="2.4" fill="rgb(30 12 12 / .65)" />)}
    <path d="M17 17 27 27M27 17 17 27" stroke="#f3ead9" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export function Career() {
  const list = useRef(null);
  const [seen, setSeen] = useState(false); // the thread is pulled through once, when it comes into view
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(list.current);
    return () => io.disconnect();
  }, []);
  return (
    <section id="career" className="career" tabIndex={-1} style={cloth('calico')}>
      <h2>Stitch by stitch</h2>
      <ol ref={list} data-seen={seen || undefined}>
        {STOPS.map((s, i) => (
          <li key={s.where} style={{ '--c': s.c, '--i': i }}>
            <Button c={s.c} />
            <p className="when">{s.when}</p>
            <h3>{s.where}</h3>
            <p><b>{s.fig}</b> {s.note}</p>
          </li>
        ))}
      </ol>
      <p className="kit">I work in <b>Excel, Power Query, Power BI, SQL and Python.</b></p>
    </section>
  );
}

export function Contact() {
  return (
    <footer id="contact" className="contact" tabIndex={-1} style={cloth('gingham')}>
      <div className="care">
        <h2>Let’s talk shop</h2>
        <p><a href="mailto:dheerajkodwani21@gmail.com">dheerajkodwani21@gmail.com</a></p>
        <p><a href="https://www.linkedin.com/in/dheeraj-kodwani-5258a0223" target="_blank" rel="noreferrer">LinkedIn</a></p>
        <p>Cambridge, happy to relocate wherever the job is.<br />Full right to work in the UK<br />on a Graduate visa.</p>
        <small>Trading data: UCI Online Retail II by Daqing Chen, CC BY 4.0. Made with React Bits, Watermelon UI, Kokonut UI and anime.js.</small>
      </div>
    </footer>
  );
}
