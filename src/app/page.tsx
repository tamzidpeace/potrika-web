import { Masthead } from "@/components/Masthead";

export default function Home() {
  // placeholder — replaced by the full homepage assembly in its own task
  return (
    <div className="wrap">
      <Masthead />
      <main className="section rise d3">
        <div className="kicker">চলছে</div>
        <p className="standfirst">
          হোমপেজ নিকটবর্তী টাস্কে স্ন্যাপশট থেকে জড়ো হবে। এখন <code>npm run snapshot</code>
          চালিয়ে ডেটা তৈরি করা যায়।
        </p>
      </main>
    </div>
  );
}
