import { useEffect, useRef, useState } from "react";
import "./hotel-day.css";

const scenes = [
  {
    time: "06:00", name: "First light", image: "dawn", film: "dawn",
    line: "The rhythm", emphasis: "of a hotel.",
    copy: "Scheduling and incident reporting for the people who keep a hotel running.",
    link: "#week", action: "Explore a shift",
  },
  {
    time: "15:00", name: "Check-in", image: "lobby", film: "lobby",
    line: "A full house.", emphasis: "A fair week.",
    copy: "See how TideMark Shift balances busy arrivals, approved leave and the days your team asks for.",
    link: "#fshift", action: "Discover Shift",
  },
  {
    time: "22:00", name: "Handover", image: "hall", film: "",
    line: "The last guest", emphasis: "checks in.",
    copy: "Turn your notes into a clear incident report while the details are fresh. Review every fact before you sign off.",
    link: "#fincident", action: "Discover Incident",
  },
];

function Backdrop({scene}: {scene: typeof scenes[number]}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const data = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
    if (!reduce.matches && !data?.saveData && innerWidth >= 760) {
      video.play().catch(() => {});
    }
    const pause = () => video.pause();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause();
    });
    observer.observe(video);
    reduce.addEventListener("change", pause);
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", pause);
      pause();
    };
  }, []);
  const poster = "/" + scene.image + ".jpg";
  if (!scene.film || failed) return <img className="hdMedia" src={poster} alt="" />;
  return <>
    <video className="hdMedia" muted playsInline preload="none" poster={poster}
      ref={ref} src={"/" + scene.film + ".mp4"} aria-hidden="true"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setFailed(true)} />
    <button className="hdPlayback" type="button"
      aria-label={playing ? "Pause hotel film" : "Play hotel film"}
      onClick={() => {
        const video = ref.current!;
        if (video.paused) video.play().catch(() => setFailed(true));
        else video.pause();
      }}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"}/>
      </svg>
    </button>
  </>;
}

export default function HotelDay() {
  const [current, select] = useState(0);
  const scene = scenes[current];
  function scrub(event: React.PointerEvent<HTMLDivElement>) {
    const track = event.currentTarget;
    if (event.type === "pointerdown") track.setPointerCapture(event.pointerId);
    if (!track.hasPointerCapture(event.pointerId)) return;
    const { left, width } = track.getBoundingClientRect();
    const position = Math.floor((event.clientX - left) * scenes.length / width);
    select(Math.max(0, Math.min(position, scenes.length - 1)));
  }
  return (
    <section className="hd" aria-label="A day at the hotel" data-hour={scene.image}>
      <Backdrop key={scene.image} scene={scene}/>
      <div className="hdContent fWidth">
        <div aria-live="polite" aria-atomic="true">
          <div key={current} className="hdIntro">
            <span className="hdLabel">TideMark &nbsp; / &nbsp; Hotel operations</span>
            <h1>{scene.line} <em>{scene.emphasis}</em></h1>
            <p>{scene.copy}</p>
            <a href={scene.link}>{scene.action} <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className="hdDial" role="group" aria-label="Choose a time of day">
          <div className="hdScale" aria-hidden="true" onPointerDown={scrub} onPointerMove={scrub}>
            <span style={{left: (current * 100 + 50) / 3 + "%"}}/>
          </div>
          {scenes.map((item, i) => (
            <button type="button" key={item.time} onClick={() => select(i)}
              aria-pressed={current === i}>
              <span>{item.time}</span> {item.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
